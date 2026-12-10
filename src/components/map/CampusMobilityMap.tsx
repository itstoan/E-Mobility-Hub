import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button, Card, Select } from '../ui';
import { getHubImageSrc } from '../../assets/hubs';
import {
  HUB_MAP_LOCATIONS,
  PRESET_START_LOCATIONS,
  VNU_HCM_CAMPUS_GRAPH,
  VNU_HCM_CENTER,
  VNU_HCM_DEFAULT_ZOOM,
  getVehicleMapPosition,
} from '../../data/mock/campusMapData';
import { findShortestPathFromPosition } from '../../utils/astar';
import type { LatLng } from '../../utils/astar';
import type {
  ChargingPort,
  MobilityHub,
  Vehicle,
  VehicleStatus,
} from '../../types/domain';

export interface CampusMobilityMapProps {
  mode: 'student' | 'operator';
  hubs: MobilityHub[];
  vehicles: Vehicle[];
  chargingPorts: ChargingPort[];
  onSelectVehicle?: (vehicleId: string) => void;
  onSelectHub?: (hubId: string) => void;
  hubRisks?: Record<string, string[]>;
}

interface StartPointState {
  label: string;
  position: LatLng;
  source: 'preset' | 'custom' | 'gps';
}

function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} km`;
  }
  return `${Math.round(meters)} m`;
}

function getVehicleColor(status: VehicleStatus): string {
  switch (status) {
    case 'available':
      return '#087F65';
    case 'in_use':
      return '#0284C7';
    case 'reserved':
      return '#D97706';
    default:
      return '#B42318';
  }
}

function getVehicleStatusLabel(status: VehicleStatus): string {
  switch (status) {
    case 'available':
      return 'Available';
    case 'in_use':
      return 'In Use';
    case 'reserved':
      return 'Reserved';
    case 'needs_charging':
      return 'Needs Charging';
    case 'charging':
      return 'Charging';
    case 'maintenance':
      return 'Maintenance';
    default:
      return 'Unavailable';
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function CampusMobilityMap({
  mode,
  hubs,
  vehicles,
  chargingPorts,
  onSelectVehicle,
  onSelectHub,
  hubRisks = {},
}: CampusMobilityMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const defaultPreset = PRESET_START_LOCATIONS[0];
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    defaultPreset.id,
  );
  const [startPoint, setStartPoint] = useState<StartPointState>({
    label: defaultPreset.label,
    position: { lat: defaultPreset.lat, lng: defaultPreset.lng },
    source: 'preset',
  });
  const [destinationHubId, setDestinationHubId] = useState<string>(
    mode === 'student' ? (hubs[0]?.id ?? '') : '',
  );
  const [pickOnMapMode, setPickOnMapMode] = useState(false);
  const [showVehicles, setShowVehicles] = useState(true);
  const [showRoadGraph, setShowRoadGraph] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);

  // Keep latest callbacks in refs so Leaflet popup handlers stay fresh without rebuilding the map
  const callbacksRef = useRef({
    onSelectVehicle,
    onSelectHub,
    setDestinationHubId,
    pickOnMapMode,
  });

  useEffect(() => {
    callbacksRef.current = {
      onSelectVehicle,
      onSelectHub,
      setDestinationHubId,
      pickOnMapMode,
    };
  }, [onSelectVehicle, onSelectHub, pickOnMapMode]);

  const nodeLabelMap = useMemo(
    () => new Map(VNU_HCM_CAMPUS_GRAPH.nodes.map((n) => [n.id, n.label])),
    [],
  );

  // Compute A* shortest path whenever startPoint or destinationHubId changes (student mode)
  const routeResult = useMemo(() => {
    if (mode !== 'student' || !destinationHubId) return null;
    const hubMeta = HUB_MAP_LOCATIONS[destinationHubId];
    if (!hubMeta) return null;

    return findShortestPathFromPosition(
      VNU_HCM_CAMPUS_GRAPH,
      startPoint.position,
      hubMeta.nodeId,
    );
  }, [mode, destinationHubId, startPoint.position]);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [VNU_HCM_CENTER.lat, VNU_HCM_CENTER.lng],
      zoom: VNU_HCM_DEFAULT_ZOOM,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (!callbacksRef.current.pickOnMapMode) return;
      const { lat, lng } = event.latlng;
      setStartPoint({
        label: `Custom Point (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        position: { lat, lng },
        source: 'custom',
      });
      setSelectedPresetId('custom');
      setPickOnMapMode(false);
      setGpsFeedback(null);
    });

    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update cursor when pick-on-map mode toggles
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;
    container.style.cursor = pickOnMapMode ? 'crosshair' : '';
  }, [pickOnMapMode]);

  // Render markers, road graph, and A* route whenever data/state changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // 1. Optional campus road network graph overlay
    if (showRoadGraph) {
      const nodeById = new Map(
        VNU_HCM_CAMPUS_GRAPH.nodes.map((n) => [n.id, n]),
      );
      for (const edge of VNU_HCM_CAMPUS_GRAPH.edges) {
        const a = nodeById.get(edge.from);
        const b = nodeById.get(edge.to);
        if (!a || !b) continue;
        L.polyline(
          [
            [a.lat, a.lng],
            [b.lat, b.lng],
          ],
          {
            color: '#64748B',
            weight: 2,
            opacity: 0.45,
            dashArray: '4 6',
          },
        ).addTo(group);
      }
    }

    // 2. A* shortest-path polyline (student mode)
    if (mode === 'student' && routeResult && routeResult.coordinates.length > 0) {
      const hasWalkIn =
        routeResult.walkInDistanceMeters > 5 &&
        routeResult.coordinates.length >= 2;

      if (hasWalkIn) {
        // Dashed walk-in connector from arbitrary start point to nearest graph node
        L.polyline(
          [
            [routeResult.coordinates[0].lat, routeResult.coordinates[0].lng],
            [routeResult.coordinates[1].lat, routeResult.coordinates[1].lng],
          ],
          {
            color: '#087F65',
            weight: 4,
            opacity: 0.85,
            dashArray: '6 8',
          },
        ).addTo(group);
      }

      const roadCoords = hasWalkIn
        ? routeResult.coordinates.slice(1)
        : routeResult.coordinates;

      if (roadCoords.length >= 2) {
        L.polyline(
          roadCoords.map((c) => [c.lat, c.lng] as [number, number]),
          {
            color: '#087F65',
            weight: 5,
            opacity: 0.92,
            lineJoin: 'round',
          },
        ).addTo(group);
      }
    }

    // 3. Hub & Charging Station markers
    for (const hub of hubs) {
      const meta = HUB_MAP_LOCATIONS[hub.id];
      if (!meta) continue;

      const hubPorts = chargingPorts.filter((p) => p.hubId === hub.id);
      const idlePorts = hubPorts.filter((p) => p.physicalState === 'idle').length;
      const hubVehicles = vehicles.filter((v) => v.currentHubId === hub.id);
      const availableVehicles = hubVehicles.filter(
        (v) => v.status === 'available',
      ).length;
      const risks = hubRisks[hub.id] ?? [];

      const isOffline = hub.connectionStatus === 'disconnected';
      const isDestination = mode === 'student' && destinationHubId === hub.id;
      const bgColor = isOffline
        ? '#B42318'
        : mode === 'operator' && risks.length > 0
          ? '#D97706'
          : '#071A1A';
      const borderColor = isDestination ? '#20E3B2' : '#FFFFFF';

      const icon = L.divIcon({
        className: 'emobility-hub-marker',
        html: `<div style="
          display:flex;align-items:center;gap:5px;
          background:${bgColor};color:#fff;
          border:2.5px solid ${borderColor};
          border-radius:9999px;padding:4px 10px;
          font-size:11px;font-weight:700;white-space:nowrap;
          box-shadow:0 3px 10px rgba(7,26,26,0.28);
        ">
          <span style="color:#20E3B2;font-size:12px;">&#9889;</span>
          <span>${escapeHtml(hub.id)}</span>
        </div>`,
        iconSize: [74, 28],
        iconAnchor: [37, 14],
      });

      const marker = L.marker([meta.lat, meta.lng], { icon }).addTo(group);

      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '210px';
      popupEl.style.fontFamily = 'Inter, system-ui, sans-serif';
      const hubImageUrl = getHubImageSrc(hub.id);
      popupEl.innerHTML = `
        <img
          src="${escapeHtml(hubImageUrl)}"
          alt="${escapeHtml(hub.name)}"
          style="width:100%;height:96px;object-fit:cover;border-radius:8px;margin-bottom:8px;border:1px solid #D5DFDB;"
        />
        <div style="font-weight:700;font-size:13px;color:#071A1A;margin-bottom:2px;">
          ${escapeHtml(hub.name)}
        </div>
        <div style="font-size:11px;color:#52615D;margin-bottom:8px;">
          ${escapeHtml(meta.landmarkName)} &middot;
          <span style="font-weight:600;color:${isOffline ? '#B42318' : '#087F65'};">
            ${isOffline ? 'Disconnected' : 'Online'}
          </span>
        </div>
        <div style="font-size:11px;color:#071A1A;line-height:1.5;margin-bottom:8px;">
          <div><strong>Vehicles:</strong> ${availableVehicles} available / ${hubVehicles.length} at hub</div>
          <div><strong>Charging ports:</strong> ${idlePorts} idle / ${hubPorts.length} total</div>
          ${
            mode === 'operator' && risks.length > 0
              ? `<div style="color:#926017;font-weight:600;margin-top:3px;">Alert: ${escapeHtml(risks.join(', '))}</div>`
              : ''
          }
        </div>
      `;

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.style.cssText =
        'width:100%;padding:6px 10px;border-radius:8px;border:none;background:#087F65;color:#fff;font-size:11px;font-weight:600;cursor:pointer;';

      if (mode === 'student') {
        actionBtn.textContent = 'Find Shortest Path Here (A*)';
        actionBtn.onclick = () => {
          callbacksRef.current.setDestinationHubId(hub.id);
          marker.closePopup();
        };
      } else {
        actionBtn.textContent = 'View Hub Details →';
        actionBtn.onclick = () => {
          callbacksRef.current.onSelectHub?.(hub.id);
        };
      }

      popupEl.appendChild(actionBtn);
      marker.bindPopup(popupEl);
    }

    // 4. Scooter / Shared Vehicle markers
    if (showVehicles) {
      const hubCounters = new Map<string, number>();

      for (const vehicle of vehicles) {
        const key = vehicle.currentHubId ?? 'IN_USE';
        const idx = hubCounters.get(key) ?? 0;
        hubCounters.set(key, idx + 1);

        const pos = getVehicleMapPosition(vehicle, idx);
        const color = getVehicleColor(vehicle.status);

        const vehicleIcon = L.divIcon({
          className: 'emobility-vehicle-marker',
          html: `<div style="
            display:flex;align-items:center;justify-content:center;
            width:26px;height:26px;border-radius:9999px;
            background:${color};color:#fff;
            border:2px solid #fff;
            font-size:10px;font-weight:700;
            box-shadow:0 2px 6px rgba(0,0,0,0.28);
          " title="${escapeHtml(vehicle.label)}">${escapeHtml(vehicle.id.replace('EV-', ''))}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });

        const marker = L.marker([pos.lat, pos.lng], { icon: vehicleIcon }).addTo(
          group,
        );

        const popupEl = document.createElement('div');
        popupEl.style.minWidth = '185px';
        popupEl.style.fontFamily = 'Inter, system-ui, sans-serif';
        popupEl.innerHTML = `
          <div style="font-weight:700;font-size:13px;color:#071A1A;margin-bottom:2px;">
            ${escapeHtml(vehicle.label)}
          </div>
          <div style="font-size:11px;color:#52615D;line-height:1.5;margin-bottom:8px;">
            <div><strong>Type:</strong> ${vehicle.type === 'e_scooter' ? 'E-Scooter' : 'E-Bike'}</div>
            <div><strong>Status:</strong> <span style="color:${color};font-weight:600;">${getVehicleStatusLabel(vehicle.status)}</span></div>
            <div><strong>Battery:</strong> ${vehicle.batteryPercent}%</div>
            <div><strong>Location:</strong> ${vehicle.currentHubId ? escapeHtml(vehicle.currentHubId) : 'On campus road (in use)'}</div>
          </div>
        `;

        if (mode === 'student' && callbacksRef.current.onSelectVehicle) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = 'View Vehicle Details →';
          btn.style.cssText =
            'width:100%;padding:6px 10px;border-radius:8px;border:1px solid #087F65;background:#E7F5EF;color:#087F65;font-size:11px;font-weight:600;cursor:pointer;';
          btn.onclick = () => {
            callbacksRef.current.onSelectVehicle?.(vehicle.id);
          };
          popupEl.appendChild(btn);
        }

        marker.bindPopup(popupEl);
      }
    }

    // 5. Starting point pin (student mode)
    if (mode === 'student') {
      const startIcon = L.divIcon({
        className: 'emobility-start-marker',
        html: `<div style="
          display:flex;align-items:center;gap:4px;
          background:#1D4ED8;color:#fff;
          border:2.5px solid #fff;
          border-radius:9999px;padding:3px 9px;
          font-size:11px;font-weight:700;white-space:nowrap;
          box-shadow:0 3px 10px rgba(29,78,216,0.35);
        ">
          <span>&#9679;</span>
          <span>Start</span>
        </div>`,
        iconSize: [64, 26],
        iconAnchor: [32, 13],
      });

      L.marker([startPoint.position.lat, startPoint.position.lng], {
        icon: startIcon,
        zIndexOffset: 500,
      })
        .bindPopup(
          `<div style="font-family:Inter,system-ui,sans-serif;font-size:12px;">
            <strong style="color:#071A1A;">Starting Point</strong><br/>
            <span style="color:#52615D;">${escapeHtml(startPoint.label)}</span>
          </div>`,
        )
        .addTo(group);
    }
  }, [
    mode,
    hubs,
    vehicles,
    chargingPorts,
    hubRisks,
    showVehicles,
    showRoadGraph,
    startPoint,
    destinationHubId,
    routeResult,
  ]);

  const handlePresetChange = (value: string) => {
    setSelectedPresetId(value);
    setGpsFeedback(null);
    const preset = PRESET_START_LOCATIONS.find((item) => item.id === value);
    if (!preset) return;

    setStartPoint({
      label: preset.label,
      position: { lat: preset.lat, lng: preset.lng },
      source: 'preset',
    });
    setPickOnMapMode(false);
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setGpsFeedback(
        'Geolocation is not supported in this browser. Using campus default.',
      );
      return;
    }

    setGpsFeedback('Locating your current position...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setStartPoint({
          label: `My GPS Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          position: { lat, lng },
          source: 'gps',
        });
        setSelectedPresetId('gps');
        setPickOnMapMode(false);
        setGpsFeedback(null);
        mapInstanceRef.current?.setView([lat, lng], 15);
      },
      () => {
        setGpsFeedback(
          'Could not access browser GPS. Select a campus location or click anywhere on the map.',
        );
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  };

  const presetOptions = useMemo(() => {
    const base = PRESET_START_LOCATIONS.map((loc) => ({
      value: loc.id,
      label: loc.label,
    }));
    if (startPoint.source === 'custom') {
      base.unshift({ value: 'custom', label: startPoint.label });
    } else if (startPoint.source === 'gps') {
      base.unshift({ value: 'gps', label: startPoint.label });
    }
    return base;
  }, [startPoint]);

  const destinationHubOptions = useMemo(
    () => [
      { value: '', label: 'Select destination Hub...' },
      ...hubs.map((h) => ({
        value: h.id,
        label: `${h.name} (${HUB_MAP_LOCATIONS[h.id]?.landmarkName ?? h.locationLabel})`,
      })),
    ],
    [hubs],
  );

  const selectedDestinationHub = hubs.find((h) => h.id === destinationHubId);

  return (
    <Card className="space-y-4 rounded-xl p-5">
      {/* Header & Layer Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="font-heading text-lg font-bold text-text-primary">
            {mode === 'student'
              ? 'VNU-HCM Campus Mobility Map'
              : 'VNU-HCM Network Hub & Fleet Map'}
          </p>
          <p className="text-xs text-text-secondary">
            {mode === 'student'
              ? 'View Mobility Hubs, charging stations, and scooters across VNU-HCM.'
              : 'Spatial overview of Mobility Hubs, charging availability, and shared vehicles across VNU-HCM (illustrative coordinates).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowVehicles((v) => !v)}
            className={[
              'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              showVehicles
                ? 'border-brand-primary bg-surface-selected text-brand-primary'
                : 'border-border-default bg-surface-page text-text-secondary hover:bg-surface-subtle',
            ].join(' ')}
          >
            {showVehicles ? 'Hide Scooters' : 'Show Scooters'}
          </button>

          <button
            type="button"
            onClick={() => setShowRoadGraph((v) => !v)}
            className={[
              'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              showRoadGraph
                ? 'border-brand-primary bg-surface-selected text-brand-primary'
                : 'border-border-default bg-surface-page text-text-secondary hover:bg-surface-subtle',
            ].join(' ')}
          >
            {showRoadGraph ? 'Hide Road Graph' : 'Show Road Graph'}
          </button>
        </div>
      </div>

      {/* A* Shortest Path Controls (Student Mode) */}
      {mode === 'student' && (
        <div className="space-y-3 rounded-xl border border-border-default bg-surface-subtle p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="astar-start-select"
                className="block text-xs font-medium text-text-secondary"
              >
                Starting Point (Current Location or Arbitrary Position)
              </label>
              <Select
                id="astar-start-select"
                value={selectedPresetId}
                options={presetOptions}
                onChange={(e) => handlePresetChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="astar-goal-select"
                className="block text-xs font-medium text-text-secondary"
              >
                Destination Hub
              </label>
              <Select
                id="astar-goal-select"
                value={destinationHubId}
                options={destinationHubOptions}
                onChange={(e) => setDestinationHubId(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={pickOnMapMode ? 'primary' : 'secondary'}
              onClick={() => setPickOnMapMode((prev) => !prev)}
              className="rounded-lg px-3 py-1.5 text-xs"
            >
              {pickOnMapMode
                ? 'Click anywhere on map...'
                : 'Pick Start Point on Map'}
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={handleUseCurrentGps}
              className="rounded-lg px-3 py-1.5 text-xs"
            >
              Use My GPS
            </Button>

            {destinationHubId && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDestinationHubId('')}
                className="rounded-lg px-3 py-1.5 text-xs"
              >
                Clear Route
              </Button>
            )}
          </div>

          {pickOnMapMode && (
            <p className="text-xs font-medium text-brand-primary">
              Click any point on the VNU-HCM map below to set an arbitrary
              starting position.
            </p>
          )}

          {gpsFeedback && (
            <p className="text-xs text-text-secondary">{gpsFeedback}</p>
          )}

          {routeResult && selectedDestinationHub && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-mint bg-surface-selected px-4 py-3">
              <div className="space-y-0.5">
                <p className="font-heading text-sm font-bold text-brand-primary">
                  Shortest Path to {selectedDestinationHub.name}
                </p>
                <p className="text-xs text-text-secondary">
                  {routeResult.nodeIds
                    .map((id) => nodeLabelMap.get(id) ?? '')
                    .filter((label, idx, arr) => label.length > 0 && label !== arr[idx - 1])
                    .join(' → ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <span className="text-text-secondary">Distance: </span>
                  <strong className="font-heading text-sm text-text-primary">
                    {formatDistance(routeResult.totalDistanceMeters)}
                  </strong>
                </div>
                <div>
                  <span className="text-text-secondary">Walk: </span>
                  <strong className="font-heading text-sm text-text-primary">
                    ~{Math.max(1, Math.round(routeResult.totalDistanceMeters / 80))}{' '}
                    min
                  </strong>
                </div>
                <div>
                  <span className="text-text-secondary">E-Scooter: </span>
                  <strong className="font-heading text-sm text-text-primary">
                    ~{Math.max(1, Math.round(routeResult.totalDistanceMeters / 300))}{' '}
                    min
                  </strong>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Leaflet Map Canvas */}
      <div
        ref={mapContainerRef}
        aria-label="VNU-HCM Campus Mobility Map"
        className="z-0 h-[420px] w-full overflow-hidden rounded-xl border border-border-default"
      />

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-[#071A1A]" />
          Mobility Hub &amp; Charging Station (Online)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-[#B42318]" />
          Disconnected Hub / Unavailable Vehicle
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-[#087F65]" />
          Available Vehicle
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-[#D97706]" />
          Reserved / At-Risk
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-[#0284C7]" />
          In-Use Vehicle
        </span>
        {mode === 'student' && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-1 w-5 rounded bg-[#087F65]" />
            Shortest Path
          </span>
        )}
      </div>
    </Card>
  );
}

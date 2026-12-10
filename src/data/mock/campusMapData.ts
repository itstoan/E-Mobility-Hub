import type { CampusGraph, LatLng } from '../../utils/astar';
import type { Id, Vehicle } from '../../types/domain';
import vnuRoadGraphData from './vnuRoadGraph.json';

/**
 * Temporary mock geographic data for the VNU-HCM Urban Area (Linh Trung / Di An).
 * See docs/open-issues.md for pending tasks to replace these with verified
 * real-world GPS telemetry and backend-served hub coordinates.
 */

export const VNU_HCM_CENTER: LatLng = {
  lat: 10.8748,
  lng: 106.8022,
};

export const VNU_HCM_DEFAULT_ZOOM = 15;

export interface HubMapMeta {
  hubId: Id;
  nodeId: string;
  landmarkName: string;
  lat: number;
  lng: number;
}

export const HUB_MAP_LOCATIONS: Record<string, HubMapMeta> = {
  'HUB-A': {
    hubId: 'HUB-A',
    nodeId: 'N-HUB-A',
    landmarkName: 'HCMUT CS2 / Dormitory Zone A',
    lat: 10.87979,
    lng: 106.80703,
  },
  'HUB-B': {
    hubId: 'HUB-B',
    nodeId: 'N-HUB-B',
    landmarkName: 'UIT / Academic Core',
    lat: 10.87097,
    lng: 106.80237,
  },
  'HUB-C': {
    hubId: 'HUB-C',
    nodeId: 'N-HUB-C',
    landmarkName: 'VNU-HCM Metro Station (Line 1)',
    lat: 10.86837,
    lng: 106.80236,
  },
};

export interface PresetStartLocation extends LatLng {
  id: string;
  label: string;
}

export const PRESET_START_LOCATIONS: PresetStartLocation[] = [
  {
    id: 'current-library',
    label: 'My Location — VNU-HCM Central Library',
    lat: 10.8766,
    lng: 106.80198,
  },
  {
    id: 'metro-gate',
    label: 'VNU-HCM Metro Station (South Gate)',
    lat: 10.86967,
    lng: 106.80115,
  },
  {
    id: 'hcmus-gate',
    label: 'HCMUS — Linh Trung Campus',
    lat: 10.87551,
    lng: 106.79844,
  },
  {
    id: 'iu-campus',
    label: 'International University (IU)',
    lat: 10.87851,
    lng: 106.80193,
  },
  {
    id: 'dorm-a',
    label: 'Student Dormitory Zone A',
    lat: 10.87832,
    lng: 106.80615,
  },
];

/**
 * Campus road network graph following real VNU-HCM campus road centerlines
 * (Ta Quang Buu, Thomas Edison, Le Quy Don, Luu Huu Phuoc, Quang Truong Sang Tao,
 * Dai lo Dai Hoc, Han Thuyen, Marie Curie, etc.) for shortest-path routing.
 */
export const VNU_HCM_CAMPUS_GRAPH: CampusGraph =
  vnuRoadGraphData as CampusGraph;

// Deterministic small offsets so vehicles parked at the same Hub remain individually clickable.
const VEHICLE_HUB_OFFSETS: LatLng[] = [
  { lat: 0.00045, lng: -0.00045 },
  { lat: 0.00045, lng: 0.0005 },
  { lat: -0.00045, lng: 0.0005 },
  { lat: -0.00045, lng: -0.00045 },
];

// Temporary mock coordinate for an in-use vehicle currently on campus roads (currentHubId === null).
const IN_USE_VEHICLE_FALLBACK: LatLng = {
  lat: 10.8742,
  lng: 106.8036,
};

export function getVehicleMapPosition(
  vehicle: Vehicle,
  indexWithinHub: number,
): LatLng {
  if (!vehicle.currentHubId) {
    return IN_USE_VEHICLE_FALLBACK;
  }
  const hubMeta = HUB_MAP_LOCATIONS[vehicle.currentHubId];
  if (!hubMeta) {
    return VNU_HCM_CENTER;
  }
  const offset = VEHICLE_HUB_OFFSETS[indexWithinHub % VEHICLE_HUB_OFFSETS.length];
  return {
    lat: hubMeta.lat + offset.lat,
    lng: hubMeta.lng + offset.lng,
  };
}

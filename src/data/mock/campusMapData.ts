import type { CampusGraph, LatLng } from '../../utils/astar';
import type { Id, Vehicle } from '../../types/domain';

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
    lat: 10.8804,
    lng: 106.8056,
  },
  'HUB-B': {
    hubId: 'HUB-B',
    nodeId: 'N-HUB-B',
    landmarkName: 'UIT / Academic Core',
    lat: 10.8704,
    lng: 106.8032,
  },
  'HUB-C': {
    hubId: 'HUB-C',
    nodeId: 'N-HUB-C',
    landmarkName: 'VNU-HCM Metro Station (Line 1)',
    lat: 10.8672,
    lng: 106.8010,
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
    lat: 10.8758,
    lng: 106.8022,
  },
  {
    id: 'metro-gate',
    label: 'VNU-HCM Metro Station (South Gate)',
    lat: 10.8669,
    lng: 106.8007,
  },
  {
    id: 'hcmus-gate',
    label: 'HCMUS — Linh Trung Campus',
    lat: 10.8755,
    lng: 106.7986,
  },
  {
    id: 'iu-campus',
    label: 'International University (IU)',
    lat: 10.8777,
    lng: 106.8016,
  },
  {
    id: 'dorm-a',
    label: 'Student Dormitory Zone A',
    lat: 10.8781,
    lng: 106.8069,
  },
];

/**
 * Campus road network graph approximating main VNU-HCM roads
 * (Ta Quang Buu, Vo Truong Toan, Han Thuyen, Mac Dinh Chi, Nguyen Du,
 * and Creative Square loop) for A* shortest-path computation.
 */
export const VNU_HCM_CAMPUS_GRAPH: CampusGraph = {
  nodes: [
    { id: 'N-HUB-A', label: 'Campus Mobility Hub A (HCMUT)', lat: 10.8804, lng: 106.8056, hubId: 'HUB-A' },
    { id: 'N-HUB-B', label: 'Campus Mobility Hub B (UIT)', lat: 10.8704, lng: 106.8032, hubId: 'HUB-B' },
    { id: 'N-HUB-C', label: 'Campus Mobility Hub C (Metro Gate)', lat: 10.8672, lng: 106.8010, hubId: 'HUB-C' },

    { id: 'N-DORM-A', label: 'Dormitory Zone A Junction', lat: 10.8782, lng: 106.8065 },
    { id: 'N-CREATIVE-SQ', label: 'Creative Square Roundabout', lat: 10.8788, lng: 106.8034 },
    { id: 'N-IU', label: 'International University Gate', lat: 10.8776, lng: 106.8015 },
    { id: 'N-LIBRARY', label: 'VNU-HCM Central Library', lat: 10.8758, lng: 106.8022 },
    { id: 'N-HCMUS', label: 'HCMUS Linh Trung Gate', lat: 10.8755, lng: 106.7988 },
    { id: 'N-ADMIN', label: 'VNU-HCM Administration Building', lat: 10.8732, lng: 106.7995 },
    { id: 'N-USSH', label: 'USSH Campus Junction', lat: 10.8726, lng: 106.8024 },
    { id: 'N-HAN-THUYEN', label: 'Han Thuyen – Vo Truong Toan', lat: 10.8748, lng: 106.8052 },
    { id: 'N-LAKE', label: 'Stone Lake East Road', lat: 10.8720, lng: 106.8056 },
    { id: 'N-SOUTH-CROSS', label: 'South Campus Crossroads', lat: 10.8696, lng: 106.8005 },
    { id: 'N-MAIN-GATE', label: 'VNU-HCM Main Boulevard', lat: 10.8684, lng: 106.8026 },
  ],
  edges: [
    // Northern loop (Hub A, Dorm A, Creative Square, IU)
    { from: 'N-HUB-A', to: 'N-DORM-A' },
    { from: 'N-HUB-A', to: 'N-CREATIVE-SQ' },
    { from: 'N-CREATIVE-SQ', to: 'N-IU' },
    { from: 'N-CREATIVE-SQ', to: 'N-HAN-THUYEN' },
    { from: 'N-DORM-A', to: 'N-HAN-THUYEN' },

    // Central core (IU, Library, HCMUS, Han Thuyen)
    { from: 'N-IU', to: 'N-LIBRARY' },
    { from: 'N-IU', to: 'N-HCMUS' },
    { from: 'N-LIBRARY', to: 'N-HCMUS' },
    { from: 'N-LIBRARY', to: 'N-HAN-THUYEN' },
    { from: 'N-LIBRARY', to: 'N-USSH' },

    // West & East corridors
    { from: 'N-HCMUS', to: 'N-ADMIN' },
    { from: 'N-ADMIN', to: 'N-USSH' },
    { from: 'N-ADMIN', to: 'N-SOUTH-CROSS' },
    { from: 'N-HAN-THUYEN', to: 'N-LAKE' },
    { from: 'N-USSH', to: 'N-LAKE' },

    // Southern area (Hub B, Main Gate, South Crossroads, Hub C)
    { from: 'N-USSH', to: 'N-HUB-B' },
    { from: 'N-LAKE', to: 'N-HUB-B' },
    { from: 'N-HUB-B', to: 'N-MAIN-GATE' },
    { from: 'N-HUB-B', to: 'N-SOUTH-CROSS' },
    { from: 'N-MAIN-GATE', to: 'N-SOUTH-CROSS' },
    { from: 'N-MAIN-GATE', to: 'N-HUB-C' },
    { from: 'N-SOUTH-CROSS', to: 'N-HUB-C' },
  ],
};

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

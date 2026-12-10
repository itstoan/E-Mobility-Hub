import ev01Image from './ev-01.jpg';
import ev02Image from './ev-02.jpg';
import ev03Image from './ev-03.jpg';
import ev04Image from './ev-04.jpg';
import ev05Image from './ev-05.png';

export interface VehicleImageAsset {
  src: string;
  fit: 'contain' | 'cover';
}

const VEHICLE_IMAGE_MAP: Record<string, VehicleImageAsset> = {
  'EV-01': { src: ev01Image, fit: 'contain' },
  'EV-02': { src: ev02Image, fit: 'cover' },
  'EV-03': { src: ev03Image, fit: 'contain' },
  'EV-04': { src: ev04Image, fit: 'contain' },
  'EV-05': { src: ev05Image, fit: 'contain' },
};

const FALLBACK_ASSETS: VehicleImageAsset[] = [
  VEHICLE_IMAGE_MAP['EV-01'],
  VEHICLE_IMAGE_MAP['EV-02'],
  VEHICLE_IMAGE_MAP['EV-03'],
  VEHICLE_IMAGE_MAP['EV-04'],
  VEHICLE_IMAGE_MAP['EV-05'],
];

export function getVehicleImageAsset(vehicleId: string): VehicleImageAsset {
  const direct = VEHICLE_IMAGE_MAP[vehicleId.toUpperCase()];
  if (direct) return direct;

  let hash = 0;
  for (let i = 0; i < vehicleId.length; i++) {
    hash = (hash * 31 + vehicleId.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_ASSETS[hash % FALLBACK_ASSETS.length];
}

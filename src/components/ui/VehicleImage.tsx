import { getVehicleImageAsset } from '../../assets/vehicles';

export interface VehicleImageProps {
  vehicleId: string;
  alt: string;
  className?: string;
}

export function VehicleImage({
  vehicleId,
  alt,
  className = 'h-44',
}: VehicleImageProps) {
  const asset = getVehicleImageAsset(vehicleId);

  return (
    <div
      className={[
        'overflow-hidden rounded-lg border border-border-default',
        asset.fit === 'contain' ? 'bg-white p-2' : 'bg-surface-subtle',
        className,
      ].join(' ')}
    >
      <img
        src={asset.src}
        alt={alt}
        loading="lazy"
        className={[
          'h-full w-full',
          asset.fit === 'contain' ? 'object-contain' : 'object-cover',
        ].join(' ')}
      />
    </div>
  );
}

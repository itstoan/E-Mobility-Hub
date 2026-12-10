import { getHubImageSrc } from '../../assets/hubs';

export interface HubImageProps {
  hubId: string;
  alt: string;
  className?: string;
}

export function HubImage({
  hubId,
  alt,
  className = 'h-44',
}: HubImageProps) {
  const src = getHubImageSrc(hubId);

  return (
    <div
      className={[
        'overflow-hidden rounded-lg border border-border-default bg-surface-subtle',
        className,
      ].join(' ')}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="h-full w-full object-cover"
      />
    </div>
  );
}

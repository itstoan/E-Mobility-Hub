import hubAImage from './hub-a.jpg';
import hubBImage from './hub-b.jpg';
import hubCImage from './hub-c.jpg';

const HUB_IMAGE_MAP: Record<string, string> = {
  'HUB-A': hubAImage,
  'HUB-B': hubBImage,
  'HUB-C': hubCImage,
};

const FALLBACK_HUB_IMAGES = [hubAImage, hubBImage, hubCImage];

export function getHubImageSrc(hubId: string): string {
  const direct = HUB_IMAGE_MAP[hubId.toUpperCase()];
  if (direct) return direct;

  let hash = 0;
  for (let i = 0; i < hubId.length; i++) {
    hash = (hash * 31 + hubId.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_HUB_IMAGES[hash % FALLBACK_HUB_IMAGES.length];
}

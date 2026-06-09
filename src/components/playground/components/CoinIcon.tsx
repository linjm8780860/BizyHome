import Image from 'next/image';

// 0: Free, 1: Gift/Silver, 2: Charge/Gold, 3: Mixed
const COIN_ICON_MAP: Record<number, { src: string; alt: string }> = {
  1: {
    src: 'https://storage.bizyair.cn/web/FLrDPYmbuUnXSygQF1iePicnQwbPSWXD.webp',
    alt: 'Silver Coin',
  },
  2: {
    src: 'https://storage.bizyair.cn/web/AdLFMb6DyYnpsJArdSpbPz8P7SzMFw3u.webp',
    alt: 'Gold Coin',
  },
  3: {
    src: 'https://storage.bizyair.cn/img/20250310/p3tqfe1o62WUCbFjcOWUk9n2dlCXyCB6.webp',
    alt: 'Mixed Coin',
  },
};

export const CoinIcon = ({ type, size = 20 }: { type: number; size?: number }) => {
  const iconData = COIN_ICON_MAP[type];
  if (!iconData) return null;

  return (
    <Image
      width={size}
      height={size}
      className={`shrink-0`}
      style={{ width: size, height: size }}
      src={iconData.src}
      alt={iconData.alt}
      priority
      unoptimized
    />
  );
};

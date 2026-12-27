import { useEffect, useState } from 'react';

import { readImagePixels } from '@/shared/lib';

type DecodedTile = { url: string; pixels: ImageData | null };

/** Пиксели образца. Декодируются один раз на URL, то есть при замене или повороте плитки. */
export function useTilePixels(url: string | null): { pixels: ImageData | null; failed: boolean } {
  const [decoded, setDecoded] = useState<DecodedTile | null>(null);

  useEffect(() => {
    if (url === null) return undefined;
    let cancelled = false;
    readImagePixels(url).then(
      (pixels) => {
        if (!cancelled) setDecoded({ url, pixels });
      },
      () => {
        if (!cancelled) setDecoded({ url, pixels: null });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (url === null || !decoded) return { pixels: null, failed: false };
  // Пока новый образец декодируется, на стене остаётся предыдущий.
  return { pixels: decoded.pixels, failed: decoded.url === url && decoded.pixels === null };
}

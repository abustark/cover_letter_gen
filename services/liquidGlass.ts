import React, { useEffect, useState } from 'react';

/**
 * Generates an SDF rounded-pill bevel displacement map (R=dx, G=dy, neutral=#808080).
 * Flat interior stays crisp; only the rounded outer rim refracts pixels behind it.
 */
function buildPillDisplacementMap(width: number, height: number, bezelPx = 14): string {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const r = h / 2;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(w, h);
  const data = img.data;
  const halfW = w / 2;
  const halfH = h / 2;
  const bx = Math.max(0, halfW - r);
  const by = Math.max(0, halfH - r);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = Math.abs(x + 0.5 - halfW) - bx;
      const py = Math.abs(y + 0.5 - halfH) - by;
      const ox = Math.max(px, 0);
      const oy = Math.max(py, 0);
      const distOut = Math.hypot(ox, oy);
      const distIn = Math.min(Math.max(px, py), 0);
      const sd = distOut + distIn - r;

      let red = 128;
      let green = 128;

      if (sd < 0 && sd > -bezelPx) {
        let nx = 0;
        let ny = 0;
        if (px > 0 || py > 0) {
          const len = Math.max(distOut, 1e-5);
          nx = (ox / len) * Math.sign(x + 0.5 - halfW);
          ny = (oy / len) * Math.sign(y + 0.5 - halfH);
        } else if (px > py) {
          nx = Math.sign(x + 0.5 - halfW);
        } else {
          ny = Math.sign(y + 0.5 - halfH);
        }
        const t = 1 + sd / bezelPx;
        const mag = Math.pow(t, 2.2);
        red = Math.round(128 + nx * mag * 127);
        green = Math.round(128 + ny * mag * 127);
      }

      const i = (y * w + x) * 4;
      data[i] = Math.max(0, Math.min(255, red));
      data[i + 1] = Math.max(0, Math.min(255, green));
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Progressive Chromium-only SVG edge refraction for floating Liquid Glass pills.
 * Safari & Firefox skip this automatically (no broken @supports detection).
 */
export function useLiquidGlassRefract(
  pillRef: React.RefObject<HTMLElement | null>,
  { bezelPx = 14, scale = 18 } = {}
) {
  const [map, setMap] = useState({ href: '', w: 0, h: 0 });
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ua = navigator.userAgent;
    const isChromium =
      'chrome' in window &&
      !/Firefox\//i.test(ua) &&
      !/^((?!chrome|android).)*safari/i.test(ua);
    const reduced = window.matchMedia('(prefers-reduced-transparency: reduce)').matches;
    if (!isChromium || reduced) return;

    document.documentElement.dataset.lgRefract = '1';
    setEnabled(true);
    return () => {
      delete document.documentElement.dataset.lgRefract;
    };
  }, []);

  useEffect(() => {
    if (!enabled || !pillRef.current) return;
    const el = pillRef.current;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) return;
      setMap({
        href: buildPillDisplacementMap(rect.width, rect.height, bezelPx),
        w: Math.round(rect.width),
        h: Math.round(rect.height),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [enabled, pillRef, bezelPx]);

  return { enabled, map, scale };
}

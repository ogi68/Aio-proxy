"use client";

import React from 'react';
import type { HistoryPoint } from '@/hooks/use-domain-history';

interface MiniSparklineProps {
  data: HistoryPoint[];
  /** Width in px (CSS). */
  width?: number;
  /** Height in px (CSS). */
  height?: number;
  /** Tailwind color class for the line. */
  strokeClass?: string;
  /** Tailwind color class for the fill under the line. */
  fillClass?: string;
}

/**
 * Tiny SVG sparkline — used in ProxyHeader to show the active-domain
 * count over the last few hours. Pure-presentational, no interactivity.
 *
 * The chart is fully responsive: SVG `viewBox` decouples the drawing
 * math from the rendered size, so a 200px-wide bar with 48 data points
 * still looks crisp on retina displays.
 */
const MiniSparkline: React.FC<MiniSparklineProps> = ({
  data,
  width = 80,
  height = 24,
  strokeClass = 'stroke-emerald-400',
  fillClass = 'fill-emerald-400/10',
}) => {
  if (data.length < 2) {
    return (
      <span
        className="inline-block align-middle text-[9px] text-slate-600"
        style={{ width, height }}
        title="Belum ada cukup data untuk grafik"
      >
        …
      </span>
    );
  }

  const padding = 1;
  const w = width;
  const h = height;
  const xs = data.map((_, i) => padding + (i * (w - padding * 2)) / (data.length - 1));
  const maxY = Math.max(1, ...data.map((d) => d.active));

  const ys = data.map((d) => padding + (h - padding * 2) * (1 - d.active / maxY));
  const path = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
  const areaPath = `${path} L${xs[xs.length - 1].toFixed(1)},${h - padding} L${xs[0].toFixed(1)},${h - padding} Z`;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={width}
      height={height}
      className="inline-block align-middle"
      role="img"
      aria-label={`Active domain trend: ${data[data.length - 1]?.active ?? 0} of ${data[data.length - 1]?.total ?? 0}`}
    >
      <path d={areaPath} className={fillClass} />
      <path d={path} className={strokeClass} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle
        cx={xs[xs.length - 1]}
        cy={ys[ys.length - 1]}
        r="1.5"
        className={strokeClass}
        fill="currentColor"
      />
    </svg>
  );
};

export default MiniSparkline;
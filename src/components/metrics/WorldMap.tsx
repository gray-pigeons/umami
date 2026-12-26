'use client';

import dynamic from 'next/dynamic';
import type { WorldMapProps } from './WorldMapChart';

// react-simple-maps v5 ships its ESM entry at a `.js` path without
// `"type": "module"`. Vercel's Node 22 server runtime therefore misparses
// it as CommonJS and throws "does not provide an export named
// 'ComposableMap'". Load the chart client-side only so this module never
// enters the server-side module graph.
const WorldMapChart = dynamic(
  () => import('./WorldMapChart').then(mod => mod.WorldMap),
  {
    ssr: false,
    loading: () => null,
  },
);

export type { WorldMapProps };

export function WorldMap(props: WorldMapProps) {
  return <WorldMapChart {...props} />;
}

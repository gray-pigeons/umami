import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ComposableMap, Geographies, Geography, ZoomableGroup } from 'react-simple-maps';

const require = createRequire(import.meta.url);

test('Node ESM exposes every WorldMap component without module syntax detection', async () => {
  for (const component of [ComposableMap, Geographies, Geography, ZoomableGroup]) {
    assert.ok(component);
  }
  assert.match(import.meta.resolve('react-simple-maps'), /\/dist\/index\.mjs$/);
  const core = await import('react-simple-maps/core');
  const zoom = await import('react-simple-maps/zoom');
  assert.equal(core.ComposableMap, ComposableMap);
  assert.equal(zoom.ZoomableGroup, ZoomableGroup);
});

test('CommonJS entry points remain usable', () => {
  assert.ok(require('react-simple-maps').ComposableMap);
  assert.ok(require('react-simple-maps/core').Geography);
  assert.ok(require('react-simple-maps/zoom').ZoomableGroup);
});

test('map components render SVG during SSR with the existing projection and zoom', () => {
  const geography = { rsmKey: 'geo-0', svgPath: 'M0,0L10,0L10,10Z' };
  const html = renderToStaticMarkup(
    createElement(
      ComposableMap,
      { projection: 'geoMercator' },
      createElement(
        ZoomableGroup,
        { zoom: 0.8, minZoom: 0.7, center: [0, 40] },
        createElement(
          Geographies,
          { geography: { type: 'FeatureCollection', features: [] } },
          () => null,
        ),
        createElement(Geography, { geography, fill: '#123456' }),
      ),
    ),
  );
  assert.match(html, /<svg/);
  assert.match(html, /rsm-zoomable-group/);
  assert.match(html, /scale\(0\.8\)/);
  assert.match(html, /<path[^>]+fill="#123456"/);
});

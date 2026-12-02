/* Node tests for the Google Maps embed helpers. Run: node --test google-maps-config.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const G = require('./google-maps-config.js');

test('the browser key lives in one config constant', ()=>{
  const src = fs.readFileSync(path.join(__dirname, 'google-maps-config.js'), 'utf8');
  assert.equal(G.GOOGLE_MAPS_BROWSER_KEY.length > 20, true);
  assert.equal(src.split(G.GOOGLE_MAPS_BROWSER_KEY).length, 2);
  assert.equal(src.includes('maps/api/js'), false);
  assert.equal(/streetview\/static|maps\.googleapis\.com/i.test(src), false);
});

test('street view and place embeds use the free Embed API at the pin', ()=>{
  const street = G.streetViewEmbedUrl(35.467, -97.516);
  const place = G.placeEmbedUrl(35.467, -97.516);
  const su = new URL(street);
  const pu = new URL(place);
  assert.equal(su.origin + su.pathname, 'https://www.google.com/maps/embed/v1/streetview');
  assert.equal(pu.origin + pu.pathname, 'https://www.google.com/maps/embed/v1/place');
  assert.equal(su.searchParams.get('key'), G.GOOGLE_MAPS_BROWSER_KEY);
  assert.equal(su.searchParams.get('location'), '35.467,-97.516');
  assert.equal(pu.searchParams.get('q'), '35.467,-97.516');
  assert.equal(/maps\/api\/js|streetview\/static|maps\.googleapis\.com/i.test(street + place), false);
  assert.equal(G.streetViewEmbedUrl('nope', -97), '');
  assert.equal(G.placeEmbedUrl(35, -97, ''), '');
});

test('guests and pending investors get no embed, even if a coordinate is passed', ()=>{
  const hidden = G.streetViewForViewer(true, 35.467, -97.516);
  assert.equal(hidden.locked, true);
  assert.equal(hidden.street, '');
  assert.equal(hidden.place, '');
  assert.equal(JSON.stringify(hidden).includes('35.467'), false);
  const shown = G.streetViewForViewer(false, 35.467, -97.516);
  assert.equal(shown.locked, false);
  assert.match(shown.street, /embed\/v1\/streetview/);
  assert.match(shown.place, /embed\/v1\/place/);
  assert.equal(G.streetViewForViewer(false, null, null).street, '');
});

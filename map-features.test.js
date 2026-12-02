/* Node tests for free map extras. Run: node --test map-features.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('./map-features.js');

test('price tags use the stored cents and stay exact when shortened', ()=>{
  assert.equal(M.priceTag(15000000, 500000, 'down'), '$150k · $5k down');
  assert.equal(M.priceTag(15000000, 500000, 'enganche'), '$150k · $5k enganche');
  assert.equal(M.priceTag(15550000, 550000, 'down'), '$155.5k · $5.5k down');
  assert.equal(M.compactMoney(525000), '$5,250');
  assert.equal(M.priceTag(150000000, null, 'down'), '$1.5M');
  assert.equal(M.priceTag(null, 500000, 'down'), '');
  assert.equal(M.priceTag(15000000, 0, 'down'), '$150k · $0 down');
  assert.equal(M.compactMoney(99999), '$1k');
});

test('area bounds include the edges and notice a real pan', ()=>{
  const box = {south:35.4, west:-97.6, north:35.5, east:-97.4};
  assert.equal(M.inBounds(35.4, -97.6, box), true);
  assert.equal(M.inBounds(35.5, -97.4, box), true);
  assert.equal(M.inBounds(35.39, -97.5, box), false);
  assert.equal(M.inBounds(null, -97.5, box), false);
  assert.equal(M.inBounds(35.45, -97.5, null), true);
  const base = {south:35.40, west:-97.60, north:35.50, east:-97.40, z:11};
  assert.equal(M.boundsDiffer(base, {south:35.401, west:-97.60, north:35.50, east:-97.40, z:11}), false);
  assert.equal(M.boundsDiffer(base, {south:35.46, west:-97.70, north:35.56, east:-97.50, z:11}), true);
  assert.equal(M.boundsDiffer(base, Object.assign({}, base, {z:13})), true);
});

test('school parsing keeps public schools, drops private ones, and never copies a rating', ()=>{
  const origin = {lat:35.50, lng:-97.50};
  const data = {elements:[
    {type:'node', lat:35.501, lon:-97.50, tags:{amenity:'school', name:'Private Academy', 'operator:type':'private', rating:'9/10'}},
    {type:'node', lat:35.503, lon:-97.50, tags:{amenity:'school', name:'Lincoln Elementary', 'operator:type':'public', rating:'4'}},
    {type:'way', center:{lat:35.502, lon:-97.501}, tags:{amenity:'school', name:'Untagged Middle'}},
    {type:'node', lat:35.504, lon:-97.50, tags:{amenity:'school', name:'Lincoln Elementary', ownership:'public'}},
    {type:'node', lat:35.49, lon:-97.50, tags:{amenity:'restaurant', name:'Not a school'}}
  ]};
  const list = M.parseSchools(data, origin, 5);
  assert.deepEqual(list.map(s=>s.name), ['Lincoln Elementary']);
  assert.equal(list[0].public, true);
  assert.equal('rating' in list[0], false);
  assert.ok(list[0].meters>200 && list[0].meters<400);
  const onlyUntagged = M.parseSchools({elements:[data.elements[2]]}, origin, 5);
  assert.equal(onlyUntagged[0].name, 'Untagged Middle');
  assert.equal(onlyUntagged[0].public, false);
  assert.equal(M.parseSchools({elements:[data.elements[0]]}, origin, 5).length, 0);
  assert.equal(M.parseSchools(null, origin, 5).length, 0);
  assert.match(M.formatMiles(list[0].meters), /mi$/);
});

test('geocoding and routing URLs are keyless and the answers parse', ()=>{
  const geo = M.nominatimUrl('St John church, Oklahoma City', 'es');
  const u = new URL(geo);
  assert.equal(u.hostname, 'nominatim.openstreetmap.org');
  assert.equal(u.searchParams.get('accept-language'), 'es');
  assert.equal(u.searchParams.get('countrycodes'), 'us');
  assert.equal(u.searchParams.has('key'), false);
  assert.equal(/api_key|google/i.test(geo), false);
  assert.equal(M.parseNominatim([{lat:'35.47', lon:'-97.52', display_name:'Church, Oklahoma City'}]).label, 'Church, Oklahoma City');
  assert.equal(M.parseNominatim([]), null);
  const route = M.osrmUrl({lat:35.47, lng:-97.52}, {lat:35.50, lng:-97.50});
  assert.match(route, /^https:\/\/router\.project-osrm\.org\/route\/v1\/driving\/-97\.52,35\.47;-97\.5,35\.5\?/);
  assert.equal(/key=|api_key/i.test(route), false);
  assert.deepEqual(M.parseOsrm({code:'Ok', routes:[{duration:1080, distance:15127.8}]}), {seconds:1080, meters:15127.8});
  assert.equal(M.formatDrive({seconds:1080, meters:15127.8}), '18 min · 9.4 mi');
  assert.equal(M.parseOsrm({code:'NoRoute'}), null);
  assert.equal(M.osrmUrl({}, {lat:1, lng:2}), '');
  const q = M.overpassBody(35.47, -97.52, 2500);
  assert.match(q, /amenity"="school"/);
  assert.equal(/google|api_key|key=/i.test(q), false);
  assert.match(M.attributionHtml('es'), /Escuelas públicas: NCES/);
  assert.match(M.attributionHtml('en'), /Public schools: NCES/);
  assert.match(M.attributionHtml('es'), /openstreetmap\.org\/copyright/);
  assert.match(M.attributionHtml('en'), /project-osrm\.org/);
  const nces = M.ncesUrl(35.467, -97.516, 3);
  assert.equal(new URL(nces).hostname, 'services1.arcgis.com');
  assert.equal(/key=|api_key|token=/i.test(nces), false);
  assert.equal(new URL(nces).searchParams.get('outFields'), 'NAME,LAT,LON');
  const schools = M.parseNces({features:[
    {attributes:{NAME:'Far Elementary', LAT:35.50, LON:-97.50, RATING:'10'}},
    {attributes:{NAME:'Near Elementary', LAT:35.468, LON:-97.516}},
    {attributes:{NAME:'Near Elementary', LAT:35.468, LON:-97.516}}
  ]}, {lat:35.467, lng:-97.516}, 5);
  assert.deepEqual(schools.map(s=>s.name), ['Near Elementary','Far Elementary']);
  assert.equal(schools[0].public, true);
  assert.equal('RATING' in schools[0] || 'rating' in schools[0], false);
  assert.equal(M.parseNces({error:{code:400}}, {lat:1, lng:2}, 5).length, 0);
  assert.equal(M.CLUSTER.js.includes('leaflet.markercluster@1.5.3'), true);
  assert.equal(/google|api_key/i.test(M.CLUSTER.js), false);
});

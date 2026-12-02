/* Free map extras: price tags, area bounds, schools, and drive time.
   Keyless only. Schools: OpenStreetMap Overpass. Places: Nominatim. Routes: public OSRM.
   No ratings. Callers must debounce Nominatim (1 request/second) and show the attribution. */
(function(){
  const CLUSTER={
    js:'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js',
    css:[
      'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css',
      'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css'
    ]
  };

  function haversine(a, b){
    const R=6371000;
    const p1=a.lat*Math.PI/180, p2=b.lat*Math.PI/180;
    const dp=(b.lat-a.lat)*Math.PI/180, dl=(b.lng-a.lng)*Math.PI/180;
    const h=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;
    return 2*R*Math.asin(Math.min(1, Math.sqrt(h)));
  }
  /* Dollars match the rest of the app: stored cents, rounded to the nearest dollar.
     Shorten only when the short form is the same amount ($150,000 → $150k, $5,500 → $5.5k). */
  function compactMoney(cents){
    if(cents==null||cents===''||!isFinite(+cents)) return '';
    const dollars=Math.round(Number(cents)/100);
    const sign=dollars<0?'-':'';
    const n=Math.abs(dollars);
    if(n>=1000000&&n%100000===0){
      const m=n/1000000;
      return sign+'$'+(Number.isInteger(m)?String(m):(Math.round(m*10)/10).toFixed(1))+'M';
    }
    if(n>=1000&&n%100===0){
      const k=n/1000;
      return sign+'$'+(Number.isInteger(k)?String(k):(Math.round(k*10)/10).toFixed(1))+'k';
    }
    return sign+'$'+n.toLocaleString('en-US');
  }
  function priceTag(askingCents, downCents, downWord){
    const price=compactMoney(askingCents);
    if(!price) return '';
    const down=compactMoney(downCents);
    if(!down) return price;
    return price+' · '+down+' '+(downWord||'down');
  }
  function inBounds(lat, lng, box){
    if(!box) return true;
    const la=+lat, ln=+lng;
    if(!isFinite(la)||!isFinite(ln)) return false;
    return la>=+box.south&&la<=+box.north&&ln>=+box.west&&ln<=+box.east;
  }
  function boundsDiffer(a, b){
    if(!a||!b) return true;
    if(a.z!==b.z) return true;
    const eps=0.004;
    return Math.abs(+a.south-+b.south)>eps||Math.abs(+a.north-+b.north)>eps||Math.abs(+a.west-+b.west)>eps||Math.abs(+a.east-+b.east)>eps;
  }
  /* NCES CCD public-school locations. No key, no rating field. */
  function ncesUrl(lat, lng, miles){
    const la=Number(lat), ln=Number(lng);
    if(!isFinite(la)||!isFinite(ln)) return '';
    const dist=Math.max(1, Math.min(5, Math.round(+miles||3)));
    const u=new URL('https://services1.arcgis.com/Ua5sjt3LWTPigjyD/arcgis/rest/services/Public_School_Locations_Current/FeatureServer/0/query');
    u.searchParams.set('f','json');
    u.searchParams.set('where','1=1');
    u.searchParams.set('geometry', ln+','+la);
    u.searchParams.set('geometryType','esriGeometryPoint');
    u.searchParams.set('inSR','4326');
    u.searchParams.set('spatialRel','esriSpatialRelIntersects');
    u.searchParams.set('distance', String(dist));
    u.searchParams.set('units','esriSRUnit_StatuteMile');
    u.searchParams.set('outFields','NAME,LAT,LON');
    u.searchParams.set('returnGeometry','false');
    u.searchParams.set('resultRecordCount','40');
    return u.toString();
  }
  function parseNces(data, origin, limit){
    const feats=data&&Array.isArray(data.features)?data.features:[];
    const out=[];
    const seen=Object.create(null);
    feats.forEach(function(f){
      const a=(f&&(f.attributes||f))||{};
      const name=String(a.NAME||a.SCH_NAME||'').trim();
      const lat=+a.LAT, lng=+a.LON;
      if(!name||!isFinite(lat)||!isFinite(lng)||!origin) return;
      const key=name.toLowerCase();
      if(seen[key]) return;
      seen[key]=1;
      const row={name:name, lat:lat, lng:lng, meters:haversine(origin, {lat:lat, lng:lng}), public:true};
      out.push(row);
    });
    out.sort(function(a,b){return a.meters-b.meters;});
    return out.slice(0, limit||5);
  }
  function overpassBody(lat, lng, meters){
    const m=Math.max(200, Math.min(5000, Math.round(+meters||2500)));
    const la=Number(lat), ln=Number(lng);
    if(!isFinite(la)||!isFinite(ln)) return '';
    const latN=la.toFixed(6), lngN=ln.toFixed(6);
    return '[out:json][timeout:12];(node["amenity"="school"](around:'+m+','+latN+','+lngN+');way["amenity"="school"](around:'+m+','+latN+','+lngN+');relation["amenity"="school"](around:'+m+','+latN+','+lngN+'););out center 40;';
  }
  function schoolPoint(el){
    if(!el) return null;
    if(el.type==='node'&&isFinite(+el.lat)&&isFinite(+el.lon)) return {lat:+el.lat, lng:+el.lon};
    const c=el.center;
    if(c&&isFinite(+c.lat)&&isFinite(+c.lon)) return {lat:+c.lat, lng:+c.lon};
    return null;
  }
  function tagBlob(tags, keys){
    return keys.map(function(k){return String((tags&&tags[k])||'').toLowerCase();});
  }
  function isPrivateSchool(tags){
    return tagBlob(tags, ['operator:type','ownership','school:type','access']).some(function(v){
      return v==='private'||v==='parochial'||v.indexOf('private')>=0;
    });
  }
  function isPublicSchool(tags){
    return tagBlob(tags, ['operator:type','ownership','school:type']).some(function(v){
      return v==='public'||v.indexOf('public')>=0;
    });
  }
  /* Public-tagged schools win. If OSM has not tagged any as public, keep non-private schools.
     Ratings are never copied, even when a source includes them. */
  function parseSchools(data, origin, limit){
    const els=data&&Array.isArray(data.elements)?data.elements:[];
    const out=[];
    const seen=Object.create(null);
    els.forEach(function(el){
      const tags=el&&el.tags||{};
      if(tags.amenity!=='school'||isPrivateSchool(tags)) return;
      const name=String(tags.name||tags['name:es']||tags['name:en']||'').trim();
      if(!name) return;
      const pt=schoolPoint(el);
      if(!pt||!origin) return;
      const key=name.toLowerCase();
      if(seen[key]) return;
      seen[key]=1;
      out.push({name:name, lat:pt.lat, lng:pt.lng, meters:haversine(origin, pt), public:isPublicSchool(tags)});
    });
    out.sort(function(a,b){return a.meters-b.meters;});
    const pubs=out.filter(function(s){return s.public;});
    const pool=pubs.length?pubs:out;
    return pool.slice(0, limit||5);
  }
  function formatMiles(meters){
    if(!isFinite(+meters)) return '';
    const miles=+meters/1609.344;
    if(miles<0.1) return '< 0.1 mi';
    if(miles>=10) return Math.round(miles)+' mi';
    return (Math.round(miles*10)/10).toFixed(1)+' mi';
  }
  function nominatimUrl(query, lang){
    const q=String(query||'').trim();
    const u=new URL('https://nominatim.openstreetmap.org/search');
    u.searchParams.set('q', q);
    u.searchParams.set('format', 'jsonv2');
    u.searchParams.set('limit', '1');
    u.searchParams.set('countrycodes', 'us');
    u.searchParams.set('addressdetails', '0');
    u.searchParams.set('viewbox', '-103.0,37.1,-94.4,33.6');
    u.searchParams.set('bounded', '0');
    u.searchParams.set('accept-language', lang==='es'?'es':'en');
    return u.toString();
  }
  function parseNominatim(data){
    const row=Array.isArray(data)?data[0]:null;
    if(!row||!isFinite(+row.lat)||!isFinite(+row.lon)) return null;
    const label=String(row.display_name||'').replace(/\s+/g,' ').trim();
    if(!label) return null;
    return {lat:+row.lat, lng:+row.lon, label:label.slice(0, 140)};
  }
  function osrmUrl(from, to){
    if(!from||!to||!isFinite(+from.lat)||!isFinite(+from.lng)||!isFinite(+to.lat)||!isFinite(+to.lng)) return '';
    return 'https://router.project-osrm.org/route/v1/driving/'
      +Number(from.lng)+','+Number(from.lat)+';'+Number(to.lng)+','+Number(to.lat)
      +'?overview=false&alternatives=false';
  }
  function parseOsrm(data){
    const route=data&&data.code==='Ok'&&data.routes&&data.routes[0];
    if(!route||!isFinite(+route.duration)||!isFinite(+route.distance)) return null;
    return {seconds:+route.duration, meters:+route.distance};
  }
  function formatDrive(route){
    if(!route||!isFinite(+route.seconds)||!isFinite(+route.meters)) return '';
    const min=Math.max(1, Math.round(+route.seconds/60));
    const miles=+route.meters/1609.344;
    const dist=miles>=10?String(Math.round(miles)):(Math.round(miles*10)/10).toFixed(1);
    return min+' min · '+dist+' mi';
  }
  function attributionHtml(lang){
    const schools=lang==='en'?'Public schools: NCES':'Escuelas públicas: NCES';
    return schools+' · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> · Nominatim · <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a>';
  }

  const api={
    CLUSTER:CLUSTER,
    haversine:haversine,
    compactMoney:compactMoney,
    priceTag:priceTag,
    inBounds:inBounds,
    boundsDiffer:boundsDiffer,
    ncesUrl:ncesUrl,
    parseNces:parseNces,
    overpassBody:overpassBody,
    parseSchools:parseSchools,
    isPrivateSchool:isPrivateSchool,
    formatMiles:formatMiles,
    nominatimUrl:nominatimUrl,
    parseNominatim:parseNominatim,
    osrmUrl:osrmUrl,
    parseOsrm:parseOsrm,
    formatDrive:formatDrive,
    attributionHtml:attributionHtml
  };
  if(typeof window!=='undefined') window.LegacyMapFeatures=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})();

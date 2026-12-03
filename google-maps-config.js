/* Public Maps Embed key. Referrer-locked to the live sites and to the Embed API only.
   Street View and the map preview use the free Embed API. Do not load the Maps JavaScript API
   or the Street View Static API from here. */
(function(){
  const GOOGLE_MAPS_BROWSER_KEY='AIzaSyAVcQY2GVDmISFf7UxuKsXrQTMB5YRp1Yc';

  function point(lat, lng){
    if(lat==null||lng==null||lat===''||lng==='') return null;
    const la=+lat, ln=+lng;
    if(!isFinite(la)||!isFinite(ln)) return null;
    if(Math.abs(la)>90||Math.abs(ln)>180) return null;
    return {lat:la, lng:ln};
  }
  function embedUrl(mode, lat, lng, key){
    const p=point(lat, lng);
    const k=String(key||'');
    if(!p||!k) return '';
    if(mode!=='streetview'&&mode!=='place') return '';
    const u=new URL('https://www.google.com/maps/embed/v1/'+mode);
    u.searchParams.set('key', k);
    if(mode==='streetview'){
      u.searchParams.set('location', p.lat+','+p.lng);
      u.searchParams.set('fov', '80');
    }else{
      u.searchParams.set('q', p.lat+','+p.lng);
      u.searchParams.set('zoom', '17');
    }
    return u.toString();
  }
  /* Guests and pending investors only have an approximate pin. Never build an embed for them. */
  function streetViewForViewer(limited, lat, lng, key){
    if(limited) return {locked:true, street:'', place:''};
    const k=key||GOOGLE_MAPS_BROWSER_KEY;
    return {locked:false, street:embedUrl('streetview', lat, lng, k), place:embedUrl('place', lat, lng, k)};
  }

  /* The key is referrer-locked to legacyownerfinance.net. The store apps load the bundled site from capacitor://localhost
     (iOS) or https://localhost (Android), so Google sees an empty or wrong referrer and rejects the embed. In that case the
     embed is shown through a small page on the live site (streetview-frame.html): its own origin is the referrer. */
  const FRAME_ORIGIN='https://legacyownerfinance.net';
  function onAllowedSite(loc){
    loc=loc||(typeof location!=='undefined'?location:null);
    if(!loc) return true;
    return loc.protocol==='https:'&&/^(www\.)?legacyownerfinance\.net$/i.test(loc.hostname||'');
  }
  function hostedFrameUrl(mode, lat, lng){
    const p=point(lat, lng);
    if(!p||(mode!=='streetview'&&mode!=='place')) return '';
    return FRAME_ORIGIN+'/streetview-frame.html?mode='+mode+'&lat='+p.lat+'&lng='+p.lng;
  }
  /* The URL the page should put in the iframe: the direct embed on the live site, the hosted frame page anywhere else. */
  function embedSrc(mode, lat, lng, loc){
    return onAllowedSite(loc)?embedUrl(mode, lat, lng, GOOGLE_MAPS_BROWSER_KEY):hostedFrameUrl(mode, lat, lng);
  }

  const api={
    onAllowedSite:onAllowedSite,
    hostedFrameUrl:hostedFrameUrl,
    embedSrc:embedSrc,
    GOOGLE_MAPS_BROWSER_KEY:GOOGLE_MAPS_BROWSER_KEY,
    streetViewEmbedUrl:function(lat, lng, key){return embedUrl('streetview', lat, lng, key===undefined?GOOGLE_MAPS_BROWSER_KEY:key);},
    placeEmbedUrl:function(lat, lng, key){return embedUrl('place', lat, lng, key===undefined?GOOGLE_MAPS_BROWSER_KEY:key);},
    streetViewForViewer:streetViewForViewer
  };
  if(typeof window!=='undefined') window.GoogleMapsConfig=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})();

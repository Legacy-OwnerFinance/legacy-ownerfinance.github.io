(function(){
const KEY='legacy_of_state_v2';
try{localStorage.removeItem('legacy_of_state_v1');localStorage.removeItem('legacy_uid');sessionStorage.removeItem('legacy_uid');}catch(e){}
const TOKEN_KEY='legacy_session';
const SUPABASE_URL='https://oxcgtjryfcatlwjaxier.supabase.co';
const SUPABASE_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im94Y2d0anJ5ZmNhdGx3amF4aWVyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMxOTMyMTcsImV4cCI6MjEwODc2OTIxN30.3ZD4V2_4n2tlccqlBnxH9YGuGGwkFQ_ovCuE-fZOrdY';
function savedManualLang(){
  try{
    const saved=localStorage.getItem('legacy_lang');
    if(saved==='en'||saved==='es')return saved;
  }catch(e){}
  return '';
}
function detectDeviceLang(){
  let tags=[];
  try{
    if(navigator.languages&&navigator.languages.length)tags=Array.prototype.slice.call(navigator.languages);
    else if(navigator.language)tags=[navigator.language];
  }catch(e){}
  const primary=String(tags[0]||'').toLowerCase();
  return primary.indexOf('en')===0?'en':'es';
}
function resolveLegacyLang(){
  return savedManualLang()||detectDeviceLang();
}
const initialLang=resolveLegacyLang();
try{document.documentElement.lang=initialLang;}catch(e){}
window.__legacyLang=initialLang;
const S=window.AppState={
  data:null,
  user:null,
  lang:initialLang,
  cloudConnected:false,
  lastSyncedAt:null,
  SUPABASE_URL:SUPABASE_URL,
  todayApprovedShowings:[],
  approvedShowingsCalendar:[],
  caps:{v13:false,ready:false,investor:false,messages:false,version:0},
  investorHome:null,
  investorTx:null,
  investorAdmin:null,
  alerts:[],
  myShowings:[],
  msgUnread:0,
  msgThreads:[],
  listeners:[]
};
const uid=()=>'id'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const now=()=>new Date().toISOString();
const toMs=v=>{if(!v)return 0;if(typeof v==='number')return v;const t=Date.parse(v);return isNaN(t)?0:t;};
const code=()=>'D2D-'+Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');
const slugify=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const bc=()=>window.bcrypt||(window.dcodeIO&&window.dcodeIO.bcrypt);
S.on=f=>S.listeners.push(f);
const notify=()=>S.listeners.forEach(f=>f());

const sbHeaders=(extra={})=>Object.assign({
  'apikey':SUPABASE_ANON_KEY,
  'Authorization':'Bearer '+SUPABASE_ANON_KEY,
  'Content-Type':'application/json'
},extra);

const getToken=()=>{try{return localStorage.getItem(TOKEN_KEY)||'';}catch(e){return '';}};
function previewFn(){
  try{
    const host=String(location.hostname||'').toLowerCase();
    const q=new URLSearchParams(location.search).get('api');
    if(host==='legacy-showings-preview.vercel.app'||(host.startsWith('legacy-showings-preview-')&&host.endsWith('.vercel.app'))||q==='showings')return 'api-preview-showings';
  }catch(e){}
  return usePreviewApi()?'api-preview':'api';
}
function usePreviewApi(){
  try{
    const host=String(location.hostname||'').toLowerCase();
    if(host==='legacy-investor-preview.vercel.app'||host==='legacy-company-preview.vercel.app')return true;
    if((host.startsWith('legacy-investor-preview-')||host.startsWith('legacy-company-preview-'))&&host.endsWith('.vercel.app'))return true;
    const q=new URLSearchParams(location.search).get('api');
    if(q==='preview'||q==='api-preview')return true;
  }catch(e){}
  return false;
}
function apiUrl(){
  const fn=previewFn();
  const live=`${SUPABASE_URL}/functions/v1/${fn}`;
  try{
    const host=String(location.hostname||'');
    if(host!=='localhost'&&host!=='127.0.0.1')return live;
    const q=new URLSearchParams(location.search).get('api');
    if(q&&/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/.test(q))return q;
  }catch(e){}
  return live;
}
async function api(action,body={}){
  const r=await fetch(apiUrl(),{method:'POST',headers:sbHeaders(getToken()?{'x-session':getToken()}:{}),body:JSON.stringify(Object.assign({action,lang:S.lang,langManual:!!savedManualLang()},body)),cache:'no-store'});
  let j={};try{j=await r.json();}catch(e){}
  if(j.error==='no_session'&&getToken()){try{localStorage.removeItem(TOKEN_KEY);}catch(e){}}
  if(!r.ok||j.error){const err=new Error(j.message||j.error||('HTTP '+r.status));err.code=j.error;err.status=j.status||r.status;throw err;}
  return j;
}
S.api=api;
async function sbUpsert(table,rows,onConflict){
  if(!getToken())return false;
  try{
    if(table==='app_kv_store'){const j=await api('save',{value:rows.value});S.lastSyncedAt=j.updatedAt;S.cloudConnected=true;return true;}
    await api('write',{table,rows});S.cloudConnected=true;return true;
  }catch(e){console.warn(`Save ${table} failed:`,e.message);return false;}
}
async function sbUpsertOLD(table,rows,onConflict){
  try{
    const q=onConflict?`?on_conflict=${onConflict}`:'';
    const r=await fetch(`${SUPABASE_URL}/rest/v1/${table}${q}`,{
      method:'POST',
      headers:sbHeaders({'Prefer':'resolution=merge-duplicates,return=minimal'}),
      body:JSON.stringify(rows)
    });
    if(r.ok)S.cloudConnected=true;
    return r.ok;
  }catch(e){
    console.warn(`Supabase upsert ${table} error:`,e);
    return false;
  }
}

async function sbDelete(table,filterQuery){
  if(!getToken())return false;
  try{await api('write',{table,del:filterQuery});return true;}catch(e){return false;}
}
async function sbDeleteOLD(table,filterQuery){
  try{
    const r=await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filterQuery}`,{
      method:'DELETE',
      headers:sbHeaders()
    });
    return r.ok;
  }catch(e){return false;}
}

async function sbUploadFile(file,folderSlug){
  try{
    const safeName=String(file.name||'file').replace(/[^a-zA-Z0-9._-]/g,'_');
    const path=`${folderSlug||'general'}/${Date.now()}_${safeName}`;
    const r=await fetch(`${SUPABASE_URL}/storage/v1/object/documents/${path}`,{
      method:'POST',
      headers:{
        'apikey':SUPABASE_ANON_KEY,
        'Authorization':'Bearer '+SUPABASE_ANON_KEY,
        'Content-Type':S.uploadMime(file)||file.type||'application/octet-stream'
      },
      body:file
    });
    if(r.ok){
      return `${SUPABASE_URL}/storage/v1/object/public/documents/${path}`;
    }
  }catch(e){console.warn('Storage upload fallback to dataUrl:',e);}
  return null;
}

function userToRow(u){
  return {
    id:u.id,
    email:String(u.email||'').trim().toLowerCase(),
    name:u.name||'',
    phone:u.phone||'',
    role:u.role||'BUYER',
    avatar_url:u.avatarUrl||null,
    brokerage:u.brokerage||null,
    folder_slug:u.folderSlug||null,
    drive_folder_url:u.driveFolderUrl||null,
    agent_profile:S.agentProfile(u)||u.agentProfile||null,
    buyer_profile:S.buyerProfile(u)||u.buyerProfile||null,
    updated_at:now()
  };
}

function listingToRow(l){
  // Writable listing columns only. Tenure counters are computed by the API and must not be sent back.
  return {
    id:l.id,
    slug:l.slug||null,
    address:l.address||'',
    city:l.city||'',
    state:l.state||'OK',
    zip:l.zip||'',
    status:l.status||'AVAILABLE',
    asking_price:l.askingPrice||0,
    down_payment:l.downPayment||0,
    monthly_payment:l.monthlyPayment||0,
    term_years:l.termYears||30,
    beds:l.beds!=null?l.beds:null,
    baths:l.baths!=null?l.baths:null,
    sqft:l.sqft!=null?l.sqft:null,
    garage:l.garage||null,
    year_built:l.yearBuilt!=null?l.yearBuilt:null,
    description:l.description||'',
    public_title:l.publicTitle||'',
    public_summary:l.publicSummary||'',
    photo_url:l.photoUrl||null,
    photo_urls:l.photoUrls||[],
    photos_url:l.photosUrl||null,
    video_url:l.videoUrl||null,
    listing_url:l.listingUrl||null,
    latitude:l.latitude!=null?l.latitude:null,
    longitude:l.longitude!=null?l.longitude:null,
    approx_location:l.approxLocation||null,
    areas:l.areas||[],
    sold_at:l.soldAt?new Date(l.soldAt).toISOString():null,
    updated_at:now()
  };
}

const TENURE_PERSIST_KEYS=['listedAt','rowCreatedAt','listed_at','firstActiveDate','activeSince','activeDaysAccum','pendingSince','pendingDaysAccum','daysActive','daysPending','first_active_date','active_since','active_days_accum','pending_since','pending_days_accum','days_active','days_pending'];
function listingWithoutTenure(l){
  if(!l||typeof l!=='object')return l;
  const out=Object.assign({},l);
  TENURE_PERSIST_KEYS.forEach(k=>{delete out[k];});
  return out;
}
function stateWithoutTenure(data){
  if(!data||typeof data!=='object')return data;
  const out=Object.assign({},data);
  if(Array.isArray(data.listings))out.listings=data.listings.map(listingWithoutTenure);
  if(Array.isArray(data.closedArchive))out.closedArchive=data.closedArchive.map(listingWithoutTenure);
  return out;
}
function persistLocalState(data){
  try{localStorage.setItem(KEY,JSON.stringify(stateWithoutTenure(data)));}catch(e){console.warn(e);}
}
function blankTenure(){
  return {firstActiveDate:null,activeSince:null,activeDaysAccum:null,pendingSince:null,pendingDaysAccum:null,daysActive:null,daysPending:null};
}
function tenureFromRow(r){
  const keys=['first_active_date','active_since','active_days_accum','pending_since','pending_days_accum','days_active','days_pending'];
  if(!r||!keys.some(k=>Object.prototype.hasOwnProperty.call(r,k)))return blankTenure();
  return {
    firstActiveDate:r.first_active_date??null,
    activeSince:r.active_since??null,
    activeDaysAccum:r.active_days_accum??null,
    pendingSince:r.pending_since??null,
    pendingDaysAccum:r.pending_days_accum??null,
    daysActive:r.days_active??null,
    daysPending:r.days_pending??null
  };
}

S.save=(skipCloud=false)=>{
  persistLocalState(S.data);
  notify();
  if(!skipCloud&&S.data){
    const ts=now();
    S.lastSyncedAt=ts;
    sbUpsert('app_kv_store',{key:KEY,value:stateWithoutTenure(S.data),updated_at:ts},'key');
  }
};

S.t=(k,v)=>window.translateI18n?window.translateI18n(S.lang,k,v):k;
function applyPreferredLang(l){
  if(l!=='en'&&l!=='es')return;
  if(savedManualLang())return;
  S.lang=l;
  window.__legacyLang=l;
  try{document.documentElement.lang=l;}catch(e){}
}
S.applyPreferredLang=applyPreferredLang;
S.setLang=l=>{
  if(l!=='en'&&l!=='es')return;
  S.lang=l;
  window.__legacyLang=l;
  try{document.documentElement.lang=l;}catch(e){}
  try{localStorage.setItem('legacy_lang',l);}catch(e){}
  notify();
  if(getToken())api('me').catch(()=>{});
};

const SOLD_RULE_CUTOFF_MS=Date.parse('2026-10-28T19:10:00.000Z');
const THREE_DAYS_MS=3*24*60*60*1000;
const INITIAL_REMOVED_SOLD_IDS=new Set(["cmvrdnnha001m9d7q45oilwjx", "cmvrjdcyl001e9d2tpbfdzby6", "cmvrjdcyp001f9d2t3umrtzbz", "cmvrjdcys001g9d2t3bsoa943", "cmvrjdcyu001h9d2thvvgn73a", "cmvrjdcyx001i9d2tr2i5k0ro", "cmvrjdcz0001j9d2t67rbpqva", "cmvrjdcz2001k9d2tg8u85svv", "cmvrjdcz5001l9d2txorvjmd5", "cmvrjdcz8001m9d2t4lpgyijc", "cmvrjdczb001n9d2twwg6shtr", "cmvrjdczd001o9d2tkcqgmfsf", "cmvrjdczg001p9d2tn0xqgwhp", "cmvrjdczl001r9d2te5oua2pn", "cmvrjdczn001s9d2tnck6vz3e", "cmvrjdczq001t9d2t1q4bm7sa", "cmvrjdczu001u9d2t40975kte", "cmvrjdczx001v9d2tsqqhqyk7", "cmvrjdd00001w9d2tzf47cqt5", "cmvrjdd02001x9d2ta5h7bnwg", "cmvrjdd05001y9d2tv45ifnz3", "cmvrjdd07001z9d2tq6xbh2dh", "cmvrjdd0a00209d2tp2gbqco4", "cmvrjdd0e00219d2tn44ve5ka", "cmvrjdd0g00229d2twkoh1pqo", "cmvrjdd0j00239d2tepha04eq", "cmvrjdd0m00249d2tb4lxrk43", "cmvrjdd0p00259d2tcvytdefv", "cmvrjdd0r00269d2td4s6rt6x", "cmvrjdd0u00279d2tclkg5k2s", "cmvrjdd0y00289d2t7zlg0bcj", "cmvrjdd1000299d2tlsvc9osk", "cmvrjdd13002a9d2t3umi2rph", "cmvrjdd16002b9d2t9r6xivm6", "cmvrjdd19002c9d2tnlaha5v7", "cmvrjdd1b002d9d2ty5wn5mxc", "cmvrjdd1e002e9d2thy423ez5"]);

function enforceThreeDaySoldRule(stateData){
  if(!stateData||!Array.isArray(stateData.listings))return false;
  stateData.removedSoldIds=Array.from(new Set([...(stateData.removedSoldIds||[]),...INITIAL_REMOVED_SOLD_IDS]));
  const removedSet=new Set(stateData.removedSoldIds);
  stateData.closedArchive=stateData.closedArchive||[];
  const archIds=new Set(stateData.closedArchive.map(x=>x&&x.id).filter(Boolean));
  let changed=false;
  const kept=[];
  for(const l of stateData.listings){
    if(!l||!l.id)continue;
    const isSold=(l.status==='SOLD'||l.status==='CLOSED');
    if(!isSold){
      if(removedSet.has(l.id)){
        kept.push(l);
      }else{
        kept.push(l);
      }
      continue;
    }
    const soldMs=toMs(l.soldAt||l.sold_at);
    const eligibleMovingForward=(soldMs>=SOLD_RULE_CUTOFF_MS)&&((Date.now()-soldMs)<=THREE_DAYS_MS);
    if(removedSet.has(l.id)&&!eligibleMovingForward){
      changed=true;
      continue;
    }
    if(!eligibleMovingForward){
      changed=true;
      removedSet.add(l.id);
      if(!archIds.has(l.id)){
        stateData.closedArchive.push(Object.assign({},l,{archivedAt:now()}));
        archIds.add(l.id);
      }
      sbDelete('listings',`id=eq.${l.id}`);
      continue;
    }
    kept.push(l);
  }
  stateData.removedSoldIds=Array.from(removedSet);
  if(kept.length!==stateData.listings.length)changed=true;
  stateData.listings=kept;
  return changed;
}

const LIST=['users','agentProfiles','buyerProfiles','offers','showings','messages','documents','favorites','propertyViews','propertyRequests','listings'];
function merge(base,incoming){
  if(!incoming)return base;
  LIST.forEach(k=>{
    const m=new Map((base[k]||[]).map(x=>[x.id,x]));
    (incoming[k]||[]).forEach(x=>{
      if(!x||!x.id)return;
      const prev=m.get(x.id);
      if(!prev){m.set(x.id,x);return;}
      const prevTs=toMs(prev.updatedAt||prev.updated_at||prev.respondedAt||prev.createdAt);
      const incTs=toMs(x.updatedAt||x.updated_at||x.respondedAt||x.createdAt);
      const merged=incTs>=prevTs?Object.assign({},prev,x):Object.assign({},x,prev);
      if(k==='listings'){
        const hasReal=u=>u&&u!=='listing-placeholder.svg';
        if(!hasReal(merged.photoUrl)){
          if(hasReal(prev.photoUrl))merged.photoUrl=prev.photoUrl;
          else if(hasReal(x.photoUrl))merged.photoUrl=x.photoUrl;
        }
        const prevPh=(prev.photoUrls||[]).filter(hasReal);
        const xPh=(x.photoUrls||[]).filter(hasReal);
        if(prevPh.length>xPh.length)merged.photoUrls=prev.photoUrls;
        else if(xPh.length>0)merged.photoUrls=x.photoUrls;
      }
      m.set(x.id,merged);
    });
    base[k]=[...m.values()];
  });
  return base;
}

/* v26: ids the server deleted (offers, accounts and what they owned). Drop them from any local copy so they never come back. */
const TOMB_LIST=['users','agentProfiles','buyerProfiles','offers','showings','messages','documents','favorites','propertyViews','propertyRequests'];
const TOMB_OWN=['userId','fromUserId','toUserId','buyerId','clientId'];
function applyTombstones(data,remoteIds){
  if(!data)return data;
  const ids=new Set([...(Array.isArray(data.deletedIds)?data.deletedIds:[]),...(Array.isArray(remoteIds)?remoteIds:[])].map(String));
  if(!ids.size)return data;
  data.deletedIds=[...ids];
  const hit=x=>!!x&&((x.id&&ids.has(String(x.id)))||TOMB_OWN.some(k=>x[k]&&ids.has(String(x[k]))));
  TOMB_LIST.forEach(k=>{if(Array.isArray(data[k]))data[k]=data[k].filter(x=>!hit(x));});
  if(Array.isArray(data.documents))data.documents=data.documents.map(d=>d&&d.offerId&&ids.has(String(d.offerId))?Object.assign({},d,{offerId:null}):d);
  return data;
}
S.applyTombstones=applyTombstones;
async function fetchCloudState(){
  const st=await api('state');
  S.cloudConnected=true;
  S._me=st.me||null;
  if(!st.me&&getToken()){try{localStorage.removeItem(TOKEN_KEY);}catch(e){}}
  S.todayApprovedShowings=Array.isArray(st.todayApprovedShowings)?st.todayApprovedShowings:[];
  S.approvedShowingsCalendar=Array.isArray(st.approvedShowingsCalendar)?st.approvedShowingsCalendar:[];
  return {kvVal:st.kv||null,updatedAt:st.updatedAt,listRows:st.listRows||[],userRows:st.userRows||[],me:st.me||null,todayApprovedShowings:S.todayApprovedShowings,approvedShowingsCalendar:S.approvedShowingsCalendar};
}

function applyRelationalUsers(stateData,userRows){
  if(!Array.isArray(userRows)||!userRows.length)return;
  stateData.users=stateData.users||[];
  stateData.agentProfiles=stateData.agentProfiles||[];
  stateData.buyerProfiles=stateData.buyerProfiles||[];
  const byId=new Map(stateData.users.map(u=>[u.id,u]));
  const byEm=new Map(stateData.users.map(u=>[(u.email||'').toLowerCase(),u]));
  userRows.forEach(r=>{
    if(!r||!r.email)return;
    const em=String(r.email).trim().toLowerCase();
    const cur=byId.get(r.id)||byEm.get(em)||{};
    const curTs=toMs(cur.updatedAt||cur.createdAt);
    const rTs=toMs(r.updated_at||r.created_at);
    const preferRow=rTs>=curTs||!cur.passwordHash;
    const mergedUser=Object.assign({},cur,{
      id:r.id||cur.id,
      email:em,
      name:r.name||cur.name||'',
      phone:r.phone??cur.phone??'',
      role:r.role||cur.role||'BUYER',
      avatarUrl:r.avatar_url??cur.avatarUrl??null,
      brokerage:r.brokerage??cur.brokerage??null,
      folderSlug:r.folder_slug??cur.folderSlug??null,
      driveFolderUrl:r.drive_folder_url??cur.driveFolderUrl??null,
      emailVerified:r.email_verified,
      updatedAt:preferRow?(r.updated_at||cur.updatedAt):(cur.updatedAt||r.updated_at)
    });
    if(r.investor_profile){
      mergedUser.investorProfile=r.investor_profile;
      if(r.investor_profile.approvalStatus)mergedUser.approvalStatus=r.investor_profile.approvalStatus;
    }
    byId.set(mergedUser.id,mergedUser);
    if(r.agent_profile&&r.agent_profile.id){
      const idx=stateData.agentProfiles.findIndex(a=>a.id===r.agent_profile.id||a.userId===mergedUser.id);
      if(idx>=0)stateData.agentProfiles[idx]=Object.assign({},stateData.agentProfiles[idx],r.agent_profile);
      else stateData.agentProfiles.push(r.agent_profile);
    }
    if(r.buyer_profile&&r.buyer_profile.id){
      const idx=stateData.buyerProfiles.findIndex(b=>b.id===r.buyer_profile.id||b.userId===mergedUser.id);
      if(idx>=0)stateData.buyerProfiles[idx]=Object.assign({},stateData.buyerProfiles[idx],r.buyer_profile);
      else stateData.buyerProfiles.push(r.buyer_profile);
    }
  });
  stateData.users=[...byId.values()];
}

// Test homes (id or slug starting with "legacytest") are never shown, even if the server sends one.
const isTestListingRow=r=>!!r&&(/^legacytest/i.test(String(r.id||''))||/^legacytest/i.test(String(r.slug||'')));
function applyRelationalListings(stateData,listRows,opts){
  if(!Array.isArray(listRows)||!listRows.length)return false;
  const showTest=!!(S._me&&(S._me.role==='ADMIN'||/\+legacytest/i.test(String(S._me.email||'')))); // fake legacytest homes: Admin + legacytest test accounts only
  if(!showTest)listRows=listRows.filter(r=>!isTestListingRow(r));
  const allowTenure=!!(opts&&opts.allowTenure);
  const byId=new Map((stateData.listings||[]).map(l=>[l.id,l]));
  let tenureChanged=false;
  listRows.forEach(r=>{
    const cur=byId.get(r.id)||{};
    const tenure=allowTenure?tenureFromRow(r):blankTenure();
    const next=Object.assign({},cur,{
      id:r.id,
      slug:r.slug??cur.slug,
      address:r.address??cur.address,
      city:r.city??cur.city,
      state:r.state??cur.state,
      zip:r.zip??cur.zip,
      status:r.status??cur.status,
      askingPrice:r.asking_price!=null?+r.asking_price:cur.askingPrice,
      downPayment:r.down_payment!=null?+r.down_payment:cur.downPayment,
      monthlyPayment:r.monthly_payment!=null?+r.monthly_payment:cur.monthlyPayment,
      termYears:r.term_years!=null?+r.term_years:cur.termYears,
      beds:r.beds!=null?+r.beds:cur.beds,
      baths:r.baths!=null?+r.baths:cur.baths,
      sqft:r.sqft!=null?+r.sqft:cur.sqft,
      garage:r.garage??cur.garage,
      yearBuilt:r.year_built!=null?+r.year_built:cur.yearBuilt,
      description:r.description??cur.description,
      publicTitle:r.public_title??cur.publicTitle,
      publicSummary:r.public_summary??cur.publicSummary,
      photoUrl:(r.photo_url&&r.photo_url!=='listing-placeholder.svg')?r.photo_url:(cur.photoUrl||r.photo_url),
      photoUrls:(Array.isArray(r.photo_urls)&&r.photo_urls.some(u=>u&&u!=='listing-placeholder.svg'))?r.photo_urls:(cur.photoUrls||r.photo_urls),
      photosUrl:r.photos_url??cur.photosUrl,
      videoUrl:r.video_url??cur.videoUrl,
      listingUrl:r.listing_url??cur.listingUrl,
      latitude:r.latitude!=null?+r.latitude:cur.latitude,
      longitude:r.longitude!=null?+r.longitude:cur.longitude,
      pinLat:Object.prototype.hasOwnProperty.call(r,'pin_lat')?(r.pin_lat!=null?+r.pin_lat:null):(cur.pinLat??null),
      pinLng:Object.prototype.hasOwnProperty.call(r,'pin_lng')?(r.pin_lng!=null?+r.pin_lng:null):(cur.pinLng??null),
      pinPrecision:Object.prototype.hasOwnProperty.call(r,'pin_precision')?(r.pin_precision||null):(cur.pinPrecision??null),
      pinSource:Object.prototype.hasOwnProperty.call(r,'pin_source')?(r.pin_source||null):(cur.pinSource??null),
      approxLocation:r.approx_location??cur.approxLocation,
      areas:r.areas??cur.areas,
      soldAt:r.sold_at??cur.soldAt??null,
      investorId:Object.prototype.hasOwnProperty.call(r,'investor_id')?r.investor_id:(cur.investorId??null),
      companyId:Object.prototype.hasOwnProperty.call(r,'company_id')?r.company_id:(cur.companyId??null),
      sourceSheetId:Object.prototype.hasOwnProperty.call(r,'source_sheet_id')?r.source_sheet_id:(cur.sourceSheetId??null),
      inspectionAt:Object.prototype.hasOwnProperty.call(r,'inspection_at')?r.inspection_at:(cur.inspectionAt??null),
      rowCreatedAt:r.created_at??cur.rowCreatedAt??null,
      listedAt:r.listed_at??r.first_active_date??r.created_at??cur.listedAt??null,
      firstActiveDate:tenure.firstActiveDate,
      activeSince:tenure.activeSince,
      activeDaysAccum:tenure.activeDaysAccum,
      pendingSince:tenure.pendingSince,
      pendingDaysAccum:tenure.pendingDaysAccum,
      daysActive:tenure.daysActive,
      daysPending:tenure.daysPending
    });
    if(['firstActiveDate','activeSince','activeDaysAccum','pendingSince','pendingDaysAccum','daysActive','daysPending'].some(k=>String(cur[k]??'')!==String(next[k]??'')))tenureChanged=true;
    byId.set(r.id,next);
  });
  const live=new Set(listRows.map(r=>r.id));
  stateData.listings=[...byId.values()].filter(l=>live.has(l.id)&&(showTest||!isTestListingRow(l)));
  return tenureChanged;
}

let portalTick=0;
function sameJson(a,b){try{return JSON.stringify(a)===JSON.stringify(b);}catch(e){return false;}}
function capsFrom(raw){
  const version=Number(raw&&raw.version)||0;
  const v13=version>=13;
  return {v13,ready:v13&&!!(raw&&raw.ready),investor:version>=14&&!!(raw&&raw.investor),companies:!!(raw&&raw.companies),messages:version>=15&&!!(raw&&raw.messages_badge),closing:version>=16&&!!(raw&&raw.offer_closing),deal_progress:version>=20&&!!(raw&&raw.deal_progress),version};
}
function clearMsgUnread(){
  const changed=!!S.msgUnread||(S.msgThreads&&S.msgThreads.length>0);
  S.msgUnread=0;S.notif=null;
  S.msgThreads=[];
  return changed;
}
async function refreshPortal(opts){
  const fromPoll=!!(opts&&opts.fromPoll);
  portalTick++;
  if(fromPoll&&!(S.caps&&S.caps.ready)&&portalTick%4!==0)return false;
  try{
    let parsed=S.caps&&S.caps.version?S.caps:null;
    if(!parsed||!parsed.ready){
      parsed=capsFrom(await api('portal_caps'));
    }
    const version13=!!parsed.v13;
    const ready=!!parsed.ready;
    const investor=!!parsed.investor;
    if(!ready||!S.user){
      const msgCleared=clearMsgUnread();
      const changed=!!(S.caps&&S.caps.ready)||(S.alerts||[]).length>0||(S.myShowings||[]).length>0||!!(S.caps&&S.caps.investor)!==investor||!!(S.caps&&S.caps.messages)||msgCleared;
      S.caps={v13:version13,ready:false,investor,messages:false,closing:false,version:parsed.version||0};
      S.alerts=[];S.digests=[];S.myShowings=[];
      return changed;
    }
    const home=await api('portal_home');
    if(!home||home.unavailable){
      const msgCleared=clearMsgUnread();
      const changed=!!(S.caps&&S.caps.ready)||msgCleared;
      S.caps={v13:version13,ready:false,investor:false,messages:false,closing:false,version:parsed.version||0};
      S.alerts=[];S.digests=[];S.myShowings=[];
      return changed;
    }
    const nextA=Array.isArray(home.alerts)?home.alerts:[];
    const nextD=Array.isArray(home.digests)?home.digests:[];
    const nextS=Array.isArray(home.showings)?home.showings:[];
    const messages=!!parsed.messages;
    let msgChanged=false;
    if(!messages)msgChanged=clearMsgUnread();
    else if(typeof home.messagesUnread==='number'&&(home.messagesUnread|0)!==(S.msgUnread|0)){
      S.msgUnread=home.messagesUnread|0;
      msgChanged=true;
    }
    const changed=!(S.caps&&S.caps.ready)||!!(S.caps&&S.caps.investor)!==investor||!!(S.caps&&S.caps.messages)!==messages||!!(S.caps&&S.caps.closing)!==!!parsed.closing||!!(S.caps&&S.caps.deal_progress)!==!!parsed.deal_progress||!sameJson(S.alerts,nextA)||!sameJson(S.digests||[],nextD)||!sameJson(S.myShowings,nextS)||msgChanged;
    S.caps={v13:true,ready:true,investor,messages,closing:!!parsed.closing,deal_progress:!!parsed.deal_progress,companies:!!parsed.companies,version:parsed.version||(investor?14:13)};
    S.alerts=nextA;
    S.digests=nextD;
    S.myShowings=nextS;
    if(S.user&&S.refreshPush&&!S._pushChecked){S._pushChecked=true;if(S.pushSilentRefresh)S.pushSilentRefresh();S.refreshPush().then(ch=>{if(ch&&S.rerender)S.rerender();});}
    return changed;
  }catch(e){
    if(e&&(e.code==='bad_action'||e.status===404)){
      const msgCleared=clearMsgUnread();
      const changed=!!(S.caps&&(S.caps.ready||S.caps.v13||S.caps.investor||S.caps.messages))||msgCleared;
      S.caps={v13:false,ready:false,investor:false,messages:false,closing:false,version:0};
      S.alerts=[];S.digests=[];S.myShowings=[];
      return changed;
    }
    return false;
  }
}
let lastMsgPoll=0;
function msgEnabled(){return !!(S.user&&S.caps&&S.caps.ready&&S.caps.messages);}
async function refreshMsgUnread(){
  if(!msgEnabled())return clearMsgUnread();
  try{
    const r=await api('messages_unread_count');
    if(!r||r.error)return false;
    if(r.unavailable)return clearMsgUnread();
    const threads=Array.isArray(r.threads)?r.threads:[];
    const changed=(r.count|0)!==(S.msgUnread|0)||!sameJson(threads,S.msgThreads);
    S.msgUnread=r.count|0;
    S.msgThreads=threads;
    const nf=r.notif||null,nfChanged=!sameJson(nf&&nf.items?nf.items.map(i=>i.id):null,S.notif&&S.notif.items?S.notif.items.map(i=>i.id):null);
    S.notif=nf; // v40: explained badge list (absent on older APIs → old badge behaviour)
    return changed||nfChanged;
  }catch(e){
    if(e&&e.code==='no_session')return clearMsgUnread();
    return false;
  }
}
async function refreshMsgUnreadPolled(force){
  if(!msgEnabled())return refreshMsgUnread();
  const t=Date.now();
  if(!force&&t-lastMsgPoll<30000)return false;
  lastMsgPoll=t;
  return refreshMsgUnread();
}
async function markVisibleThreadRead(){
  let peerId='';
  try{
    const el=document.querySelector('.msg-chat[data-peer]');
    peerId=el?(el.getAttribute('data-peer')||''):'';
  }catch(e){peerId='';}
  if(!peerId||!msgEnabled())return false;
  if(document.visibilityState&&document.visibilityState!=='visible')return false; // v51: Seen only while the chat is really on screen
  const unread=(S.msgThreads||[]).some(t=>t&&t.peerId===peerId&&(t.unread|0)>0);
  if(!unread)return false;
  await markThreadRead(peerId);
  return true;
}
function paintMsgBadgeSoon(){
  try{if(window.__paintMsgBadge)window.__paintMsgBadge();}catch(e){}
}
function notifyMsgChange(){
  const active=document.activeElement;
  const isTyping=active&&(active.tagName==='INPUT'||active.tagName==='TEXTAREA'||active.tagName==='SELECT')&&active.name!=='q';
  if(!isTyping&&!document.querySelector('.modal-backdrop'))notify();
  else paintMsgBadgeSoon();
}
async function markThreadRead(peerId){
  if(!peerId)return;
  S.msgThreads=(S.msgThreads||[]).filter(t=>t&&t.peerId!==peerId);
  S.msgUnread=S.msgThreads.reduce((n,t)=>n+(t.unread|0),0);
  if(!msgEnabled())return;
  try{
    const r=await api('messages_mark_read',{peerId});
    if(r&&r.ok){S.msgUnread=r.count|0;S.msgThreads=Array.isArray(r.threads)?r.threads:[];if(r.notif)S.notif=r.notif;}
  }catch(e){}
}
// v40: mark notices read (ids, or all:true = every unread notice for this account, tests included)
async function markNotifRead(ids,all){
  if(!msgEnabled())return false;
  const list=(ids||[]).filter(Boolean).slice(0,200);
  if(!all&&!list.length)return false;
  if(S.notif&&Array.isArray(S.notif.items)){const drop=new Set(list),tv=!!S.notif.testViewer,c=Object.assign({},S.notif.counts),tc=Object.assign({},S.notif.testCounts);S.notif.items.forEach(i=>{if(all||drop.has(i.id)){const m=i.test&&!tv?tc:c;m[i.group]=Math.max(0,(m[i.group]|0)-1);}});if(all){Object.keys(c).forEach(k=>c[k]=0);Object.keys(tc).forEach(k=>tc[k]=0);}S.notif=Object.assign({},S.notif,{items:all?[]:S.notif.items.filter(i=>!drop.has(i.id)),counts:c,testCounts:tc});}
  try{const r=await api('messages_mark_read',all?{all:true}:{ids:list});if(r&&r.ok){S.msgUnread=r.count|0;S.msgThreads=Array.isArray(r.threads)?r.threads:[];if(r.notif)S.notif=r.notif;}}catch(e){}
  return true;
}
S.markNotifRead=markNotifRead;
S.msgEnabled=msgEnabled;
S.refreshMsgUnread=refreshMsgUnread;
S.markThreadRead=markThreadRead;
// v51: Delivered / Seen receipts for my own messages in the open conversation, plus both avatars.
S.msgReceipts={peerId:'',map:{},peer:null,meAvatarUrl:null,sig:''};
async function refreshReceipts(peerId){
  if(!peerId||!msgEnabled()||!S.user)return false;
  try{
    const r=await api('messages_receipts',{peerId});
    if(!r||!r.ok)return false;
    const map={};(r.receipts||[]).forEach(x=>{if(x&&x.id)map[x.id]={deliveredAt:x.deliveredAt||null,seenAt:x.seenAt||null};});
    const sig=JSON.stringify([peerId,map,r.peer&&r.peer.avatarUrl,r.meAvatarUrl]);
    const changed=sig!==S.msgReceipts.sig;
    S.msgReceipts={peerId,map,peer:r.peer||null,meAvatarUrl:r.meAvatarUrl||null,sig};
    return changed;
  }catch(e){return false;}
}
async function refreshVisibleReceipts(){
  let peerId='';
  try{const el=document.querySelector('.msg-chat[data-peer]');peerId=el?(el.getAttribute('data-peer')||''):'';}catch(e){}
  if(!peerId)return false;
  return refreshReceipts(peerId);
}
S.refreshReceipts=refreshReceipts;
// v53: photos for the conversation list (server returns only people you have a conversation with; admins get the Legacy logo).
S.msgPeers={};let peersAt=0,peersSig='';
async function refreshMsgPeers(ids){
  if(!msgEnabled()||!S.user)return false;
  const list=[...new Set((ids||[]).filter(x=>x&&x!=='legacy-system'))].slice(0,100);
  if(!list.length)return false;
  const sig=list.slice().sort().join(',');
  if(sig===peersSig&&Date.now()-peersAt<120000)return false;
  peersSig=sig;peersAt=Date.now();
  try{const r=await api('messages_peers',{peerIds:list});if(!r||!r.ok)return false;const m={};(r.peers||[]).forEach(p=>{if(p&&p.id)m[p.id]=p;});const ch=JSON.stringify(m)!==JSON.stringify(S.msgPeers);S.msgPeers=m;return ch;}catch(e){return false;}
}
S.refreshMsgPeers=refreshMsgPeers;
async function refreshInvestor(){
  if(!(S.caps&&S.caps.investor)||!S.user){
    const had=!!(S.investorHome||S.investorTx||S.investorAdmin);
    S.investorHome=null;S.investorTx=null;
    return had;
  }
  try{
    if(S.isAdmin()){
      const onAdmin=(location.hash==='#admin')||String(location.pathname||'').toLowerCase().indexOf('/admin')>=0;
      let changed=false;
      if(onAdmin||!S.investorAdmin){
        const j=await api('investor_admin');
        if(j&&!j.unavailable){
          // Company model: companies, their members, homes, sheets and archived deals (Admin only).
          let co=null;
          if(S.caps&&S.caps.companies){try{co=await api('company_admin');if(co&&co.unavailable)co=null;}catch(e){co=null;}}
          changed=!sameJson(S.investorAdmin,j)||!sameJson(S.companyAdmin,co);
          S.investorAdmin=j;
          S.companyAdmin=co;
        }
      }
      const wantViews=/investor-tx|investor-map|sellerhome|dashboard/.test(String(location.hash||''))||!S.investorHome;
      if(wantViews){
        try{
          const home=await api('investor_home');
          const tx=await api('investor_transactions');
          if(home&&!home.unavailable){if(!sameJson(S.investorHome,home))changed=true;S.investorHome=home;}
          if(tx&&!tx.unavailable){if(!sameJson(S.investorTx,tx))changed=true;S.investorTx=tx;}
        }catch(e){}
      }
      return changed;
    }
    if(!S.isInvestor()||S.isPendingApproval(S.user)){
      const had=!!(S.investorHome||S.investorTx);
      S.investorHome=null;S.investorTx=null;
      return had;
    }
    const home=await api('investor_home');
    const tx=await api('investor_transactions');
    if(!home||home.unavailable){
      const had=!!S.investorHome;
      S.investorHome=null;S.investorTx=null;
      return had;
    }
    const changed=!sameJson(S.investorHome,home)||!sameJson(S.investorTx,tx);
    S.investorHome=home;
    S.investorTx=tx;
    return changed;
  }catch(e){return false;}
}
// v16: closing tools on accepted offers. Held in memory only (never saved to local storage or the shared state): commission is Admin/agent-only.
S.closings={};
let lastClosingPoll=0;
function closingEnabled(){return !!(S.user&&S.caps&&S.caps.ready&&S.caps.closing);}
async function refreshClosings(force){
  if(!closingEnabled()){if(Object.keys(S.closings).length){S.closings={};return true;}return false;}
  if(!force&&Date.now()-lastClosingPoll<30000)return false;
  lastClosingPoll=Date.now();
  try{
    const r=await api('offer_closing_list');
    if(!r||r.error||r.unavailable)return false;
    const m={};(r.closings||[]).forEach(c=>{m[c.offerId]=c;});
    const changed=!sameJson(m,S.closings);
    S.closings=m;
    return changed;
  }catch(e){return false;}
}
// v20: Pending-home progress tracker. Checkmarks only; held in memory. Parties get an offerId, other approved agents only per-home steps.
S.progress={byOffer:{},byListing:{}};
let lastProgressPoll=0;
function progressEnabled(){return !!(S.user&&S.caps&&S.caps.ready&&S.caps.deal_progress);}
async function refreshProgress(force){
  if(!progressEnabled()){if(Object.keys(S.progress.byOffer).length||Object.keys(S.progress.byListing).length){S.progress={byOffer:{},byListing:{}};return true;}return false;}
  if(!force&&Date.now()-lastProgressPoll<30000)return false;
  lastProgressPoll=Date.now();
  try{
    const r=await api('deal_progress');
    if(!r||r.error||r.unavailable||!r.ok)return false;
    const next={byOffer:{},byListing:{}};
    (r.progress||[]).forEach(p=>{next.byListing[p.listingId]=p;if(p.offerId)next.byOffer[p.offerId]=p;});
    const changed=!sameJson(next,S.progress);
    S.progress=next;
    return changed;
  }catch(e){return false;}
}
S.refreshProgress=refreshProgress;
S.refreshClosings=refreshClosings;
S.closingFor=offerId=>S.closings[offerId]||null;
async function closingCall(action,body){
  const j=await api(action,body);
  if(!j||j.unavailable)throw new Error(S.lang==='es'?'Las herramientas de cierre todavía no están disponibles.':'Closing tools are not available yet.');
  if(j.closing)S.closings[j.closing.offerId]=j.closing;
  try{await refreshProgress(true);}catch(e){}
  return j;
}
function applyClosingResult(j){
  if(j&&j.offer){const o=(S.data.offers||[]).find(x=>x.id===j.offer.id);if(o){o.status=j.offer.status;o.updatedAt=now();}}
  if(j&&j.listing){const l=S.listing(j.listing.id);if(l){l.status=j.listing.status;l.soldAt=j.listing.soldAt||null;}}
  notify();
  pollSupabase({forceMsg:true});
}
S.saveClosing=async(offerId,fields)=>{const j=await closingCall('offer_closing_save',Object.assign({offerId},fields||{}));notify();return j;};
S.closeOffer=async(offerId,fields)=>{const j=await closingCall('offer_close',Object.assign({offerId},fields||{}));applyClosingResult(j);return j;};
S.offerFellThrough=async(offerId,reason)=>{const j=await closingCall('offer_fell_through',{offerId,reason:reason||''});applyClosingResult(j);return j;};
S.refreshInvestor=refreshInvestor;
S.refreshPortal=refreshPortal;

/* ---- Push on this device (v61). Browser: Web Push (iOS needs the site on the Home Screen, iOS 16.4+). Store app: native push
   through LegacyNative (APNs / FCM) once the server has the keys. Everyone with an account can turn it on; the server decides
   what is sent (deal steps instantly, one daily homes summary, nothing in quiet hours 9 PM-7 AM). ---- */
(function(){
  const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const standalone=()=>{try{return (window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;}catch(e){return false;}};
  const native=()=>!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
  const LN=()=>window.LegacyNative||null;
  const webSupported=()=>!native()&&('serviceWorker' in navigator)&&('PushManager' in window)&&('Notification' in window);
  const u8=b64=>{const p='='.repeat((4-b64.length%4)%4);const raw=atob((b64+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(raw,c=>c.charCodeAt(0));};
  S.pushInfo={supported:false,permission:'default',subscribed:false,eligible:false,iosNeedsInstall:false,busy:false,error:'',native:false};
  const regOf=async()=>{try{return await Promise.race([navigator.serviceWorker.ready,new Promise((_,rej)=>setTimeout(()=>rej(new Error('sw_timeout')),6000))]);}catch(e){return null;}};
  S.refreshPush=async()=>{
    const isNat=native();
    const info={supported:false,permission:(!isNat&&('Notification' in window))?Notification.permission:'default',subscribed:false,eligible:false,iosNeedsInstall:!isNat&&isIOS()&&!standalone(),busy:false,error:(S.pushInfo&&S.pushInfo.error)||'',native:isNat};
    try{
      if(S.user&&getToken()){
        if(isNat){
          const ln=LN();
          const perm=ln&&ln.pushPermission?await ln.pushPermission():'unsupported';
          const cfg=await api('push_config',{nativeToken:ln&&ln.pushToken?ln.pushToken():''});
          const plat=ln&&ln.platform;
          info.supported=perm!=='unsupported'&&!!(cfg&&cfg.native&&cfg.native[plat]);
          info.permission=perm==='prompt'?'default':perm;
          info.eligible=!!(cfg&&cfg.eligible)&&info.supported;
          info.subscribed=!!(cfg&&cfg.nativeRegistered)&&perm==='granted';
        }else{
          info.supported=webSupported();
          let endpoint='';
          if(info.supported){const reg=await regOf();const sub=reg&&await reg.pushManager.getSubscription();endpoint=sub?sub.endpoint:'';}
          const cfg=await api('push_config',{endpoint});
          info.eligible=!!(cfg&&cfg.eligible&&cfg.enabled);
          info.subscribed=!!(cfg&&cfg.subscribed)&&info.permission==='granted';
        }
      }
    }catch(e){info.eligible=false;}
    const same=JSON.stringify(info)===JSON.stringify(S.pushInfo);
    S.pushInfo=info;
    return !same;
  };
  S.pushEnable=async()=>{
    S.pushInfo.busy=true;S.pushInfo.error='';
    try{
      if(native()){
        const ln=LN();if(!ln||!ln.registerPush)throw new Error('unsupported');
        const r=await ln.registerPush({ask:true});
        if(!r||!r.ok){if(r&&r.reason==='denied')S.pushInfo.permission='denied';else if(r&&r.reason!=='prompt')throw new Error(r.reason||'error');}
      }else{
        if(!webSupported())throw new Error('unsupported');
        const perm=await Notification.requestPermission();
        if(perm!=='granted'){S.pushInfo.permission=perm;return;}
        const reg=await regOf();if(!reg)throw new Error('sw');
        const cfg=await api('push_config',{});
        if(!cfg.publicKey)throw new Error('off');
        let sub=await reg.pushManager.getSubscription();
        if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(cfg.publicKey)});
        await api('push_subscribe',{subscription:sub.toJSON(),ua:String(navigator.userAgent||'').slice(0,150)});
      }
    }catch(e){S.pushInfo.error=String(e&&e.message||e);}
    finally{S.pushInfo.busy=false;}
    await S.refreshPush();
    if(S.pushInfo.subscribed)S.pushInfo.error='';
  };
  S.pushDisable=async()=>{
    try{
      if(native()){const ln=LN();if(ln&&ln.unregisterPush)await ln.unregisterPush();}
      else{
        const reg=await regOf();const sub=reg&&await reg.pushManager.getSubscription();
        if(sub){const ep=sub.endpoint;try{await api('push_unsubscribe',{endpoint:ep});}catch(e){}await sub.unsubscribe();}
      }
    }catch(e){}
    await S.refreshPush();
  };
  S.pushTest=async()=>{try{await api('push_test',{});return true;}catch(e){S.pushInfo.error=String(e&&e.code||e&&e.message||e);return false;}};
  // Store app: refresh the phone's token quietly when permission was already given (never asks at launch).
  S.pushSilentRefresh=async()=>{try{const ln=LN();if(!native()||!ln||!ln.pushPermission||!S.user)return;if((await ln.pushPermission())==='granted')await ln.registerPush({ask:false});}catch(e){}};

  /* Ask once, after the first favorite or the first offer (not at launch). A small in-app card explains first;
     the OS prompt only shows if the person taps "Yes". "Not now" waits 14 days. */
  const ASK_KEY='legacy_push_ask';
  const askState=()=>{try{return JSON.parse(localStorage.getItem(ASK_KEY)||'{}')||{};}catch(e){return {};}};
  const setAsk=v=>{try{localStorage.setItem(ASK_KEY,JSON.stringify(v));}catch(e){}};
  S.maybeAskPush=async(reason)=>{
    try{
      if(!S.user||document.getElementById('lof-push-ask'))return;
      const st=askState();
      if(st.done||(st.later&&Date.now()-st.later<14*864e5))return;
      await S.refreshPush();
      const p=S.pushInfo||{};
      if(!p.supported||!p.eligible||p.subscribed||p.permission==='denied')return;
      const es=S.lang!=='en';
      const msg=reason==='offer'
        ?(es?'¿Te avisamos en tu teléfono cuando haya un paso importante en tu oferta (plazos, aprobaciones, cierre)?':'Want a phone alert when your offer has an important step (deadlines, approvals, closing)?')
        :(es?'¿Te avisamos cuando tus casas favoritas cambien de estado o bajen de precio? Máximo un aviso al día.':'Want an alert when your favorite homes change status or drop in price? At most one alert a day.');
      const box=document.createElement('div');box.id='lof-push-ask';box.setAttribute('role','dialog');box.setAttribute('aria-live','polite');
      box.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:2147482000;max-width:460px;margin:0 auto;background:#031432;color:#fff;border:1px solid #c9a24a;border-radius:16px;padding:16px 16px 12px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:15px/1.45 "Plus Jakarta Sans",system-ui,sans-serif';
      box.innerHTML='<b style="display:block;color:#e8c872;margin-bottom:4px"></b><p style="margin:0 0 12px"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" data-a="later" style="font:inherit;background:transparent;color:#e8c872;border:1px solid #c9a24a;border-radius:10px;padding:8px 14px"></button><button type="button" data-a="yes" style="font:inherit;font-weight:700;background:#c9a24a;color:#031432;border:0;border-radius:10px;padding:8px 16px"></button></div>';
      box.children[0].textContent=es?'🔔 Avisos importantes':'🔔 Important alerts';
      box.children[1].textContent=msg;
      box.querySelector('[data-a="later"]').textContent=es?'Ahora no':'Not now';
      box.querySelector('[data-a="yes"]').textContent=es?'Sí, avísame':'Yes, notify me';
      box.addEventListener('click',async e=>{const a=e.target&&e.target.getAttribute&&e.target.getAttribute('data-a');if(!a)return;box.remove();
        if(a==='later'){setAsk({later:Date.now()});return;}
        setAsk({done:Date.now()});await S.pushEnable();if(S.rerender)S.rerender();});
      document.body.appendChild(box);
    }catch(e){}
  };

  /* Notification settings (per person, all devices). Categories: deals, showings, daily, weekly, account. */
  S.notifPrefs=null;
  S.loadNotifPrefs=async()=>{try{const j=await api('notif_prefs_get',{});S.notifPrefs=j&&j.available!==false?j:null;}catch(e){S.notifPrefs=null;}return S.notifPrefs;};
  S.saveNotifPrefs=async(patch)=>{const j=await api('notif_prefs_set',{prefs:patch||{}});S.notifPrefs=j;return j;};
})();
S.markAlertsRead=async()=>{
  if(!S.caps||!S.caps.ready||!S.user)return;
  if(!(S.alerts||[]).some(a=>!a.readAt)&&!(S.digests||[]).some(d=>!d.readAt))return;
  try{
    const j=await api('alerts_read',{all:true});
    if(j&&Array.isArray(j.alerts))S.alerts=j.alerts;
    if(j&&Array.isArray(j.digests))S.digests=j.digests;
    notify();
  }catch(e){}
};
/* v26: anyone can delete their own notifications once seen; Admin can delete offers and accounts. All checks run on the server too. */
S.canDeleteAlerts=()=>!!(S.caps&&S.caps.ready&&S.caps.version>=26&&S.user);
S.deleteAlert=async id=>{
  const j=await api('alerts_delete',{id});
  if(j&&Array.isArray(j.alerts))S.alerts=j.alerts;
  if(j&&Array.isArray(j.digests))S.digests=j.digests;
  notify();return j;
};
S.clearReadAlerts=async()=>{
  const j=await api('alerts_delete',{all:true});
  if(j&&Array.isArray(j.alerts))S.alerts=j.alerts;
  if(j&&Array.isArray(j.digests))S.digests=j.digests;
  notify();return j;
};
S.canAdminDelete=()=>!!(S.isAdmin()&&S.caps&&S.caps.version>=26&&!(S.caps&&S.caps.investor_delete===false));
S.isOwnerAdmin=()=>!!(S._me&&S._me.isOwner)||!!(S.user&&S.user.isOwner);
S.isMainAdmin=u=>!!(u&&(u.isOwner||(S._me&&S._me.isOwner&&S._me.id===u.id)));
function forgetLocally(ids){
  S.data.deletedIds=[...new Set([...(S.data.deletedIds||[]),...ids.filter(Boolean).map(String)])];
  applyTombstones(S.data);
  persistLocalState(S.data);
}
S.adminDeleteOffer=async offerId=>{
  if(!S.isAdmin())throw new Error('Admins only');
  const j=await api('admin_offer_delete',{offerId});
  forgetLocally([offerId]);
  if(S.closings)delete S.closings[offerId];
  notify();return j;
};
S.adminDeleteUser=async(userId,confirmAdmin)=>{
  if(!S.isAdmin())throw new Error('Admins only');
  const j=await api('admin_user_delete',{userId,confirmAdmin:confirmAdmin||''});
  const ap=(S.data.agentProfiles||[]).filter(a=>a.userId===userId).map(a=>a.id);
  forgetLocally([userId,...ap]);
  notify();return j;
};
S.adminDeleteInvestor=async(userId,confirmText)=>{
  if(!S.isAdmin())throw new Error('Admins only');
  const body={userId};
  if(confirmText)body.confirmEmail=confirmText;
  const j=await api('admin_investor_delete',body);
  if(j&&j.pending){
    await S.refreshInvestorDeletes();
    notify();return j;
  }
  forgetLocally([userId]);
  try{if(S.companyAdmin)S.companyAdmin=await api('company_admin');}catch(e){}
  await S.refreshInvestorDeletes();
  notify();return j;
};
S.refreshInvestorDeletes=async()=>{
  if(!S.isAdmin()){S.investorDeletes=[];return S.investorDeletes;}
  try{
    const j=await api('admin_investor_delete_requests');
    S.investorDeletes=j&&Array.isArray(j.requests)?j.requests:[];
    if(j&&typeof j.isOwner==='boolean'&&S._me)S._me.isOwner=j.isOwner;
  }catch(e){if(!Array.isArray(S.investorDeletes))S.investorDeletes=[];}
  return S.investorDeletes;
};
S.approveInvestorDelete=async(requestId,confirmText)=>{
  if(!S.isOwnerAdmin())throw new Error('Admins only');
  const j=await api('admin_investor_delete_approve',{requestId,confirmEmail:confirmText||''});
  if(j&&j.userId)forgetLocally([j.userId]);
  try{if(S.companyAdmin)S.companyAdmin=await api('company_admin');}catch(e){}
  await S.refreshInvestorDeletes();
  notify();return j;
};
S.rejectInvestorDelete=async(requestId,note)=>{
  if(!S.isOwnerAdmin())throw new Error('Admins only');
  const j=await api('admin_investor_delete_reject',{requestId,note:note||''});
  await S.refreshInvestorDeletes();
  notify();return j;
};
S.pendingInvestorDeleteFor=userId=> (S.investorDeletes||[]).find(r=>r&&r.status==='REQUESTED'&&r.target&&r.target.id===userId);
S.saveFeedback=async(showingId,fields)=>{
  const j=await api('showing_feedback_save',Object.assign({showingId},fields||{}));
  if(j&&j.unavailable)throw new Error(S.t('ops.unavailable'));
  await refreshPortal();
  notify();
  return j;
};
S.showingVisit=async(showingId,event,geo)=>{
  const body={showingId,event};
  if(geo&&geo.lat!=null&&geo.lng!=null){body.lat=geo.lat;body.lng=geo.lng;body.accuracy=geo.accuracy;}
  const j=await api('showing_visit',body);
  if(j&&j.unavailable)throw new Error(S.t('ops.unavailable'));
  await refreshPortal();
  notify();
  return j;
};
S.loadActivity=async listingId=>{
  const j=await api('property_activity',{listingId});
  if(j&&j.unavailable)throw new Error(S.t('ops.unavailable'));
  return j;
};

S.load=async()=>{
  let base={};
  try{base=await fetch('app-data.json',{cache:'no-store'}).then(r=>r.json());}catch(e){console.warn(e);}
  LIST.forEach(k=>base[k]=base[k]||[]);
  let local=null;
  try{local=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
  let merged=merge(base,local);
  try{
    const {kvVal,updatedAt,listRows,userRows}=await fetchCloudState();
    if(kvVal){
      merged=merge(merged,kvVal);
      if(Array.isArray(kvVal.removedSoldIds)){
        merged.removedSoldIds=Array.from(new Set([...(merged.removedSoldIds||[]),...kvVal.removedSoldIds]));
      }
    }
    applyRelationalUsers(merged,userRows);
    applyRelationalListings(merged,listRows,{allowTenure:!!S._me});
    applyTombstones(merged,kvVal&&kvVal.deletedIds);
    S.lastSyncedAt=updatedAt;
  }catch(e){
    console.warn('Offline or fallback to app-data.json:',e);
    S.cloudConnected=false;
  }
  enforceThreeDaySoldRule(merged);
  persistLocalState(merged);
  S.data=merged;
  S.data.users=(S.data.users||[]).map(u=>{const c=Object.assign({},u);delete c.passwordHash;delete c.resetCode;delete c.resetExpires;return c;});
  S.user=S._me?(S.data.users.find(u=>u.id===S._me.id)||S._me):null;
  if(S.user&&!S.data.users.some(u=>u.id===S.user.id))S.data.users.push(S.user);
  applyPreferredLang((S.user&&S.user.preferredLang)||(S._me&&S._me.preferredLang));
  try{await refreshPortal();}catch(e){}
  try{if(S.isAdmin())await S.refreshInvestorDeletes();}catch(e){}
  try{if(S.user&&S._me){if(S._me.role)S.user.role=S._me.role;if(S._me.approvalStatus)S.user.approvalStatus=S._me.approvalStatus;if(S._me.investorProfile)S.user.investorProfile=S._me.investorProfile;if(S._me.preferredLang)S.user.preferredLang=S._me.preferredLang;if(S._me.isOwner)S.user.isOwner=true;}}catch(e){}
  applyPreferredLang((S.user&&S.user.preferredLang)||(S._me&&S._me.preferredLang));
  try{await refreshInvestor();}catch(e){}
  try{await refreshClosings(true);}catch(e){}
  try{await refreshProgress(true);}catch(e){}
  try{lastMsgPoll=Date.now();await refreshMsgUnread();}catch(e){}
  startRealtimePolling();
};

async function pollSupabase(opts){
  try{
    const tk=getToken();
    const st=await api('state');
    S.cloudConnected=true;
    if(tk!==getToken())return;
    if(S.user&&!st.me){if(tk){S.user=null;clearMsgUnread();notify();}return;}
    const rows=st.kv?[{value:st.kv,updated_at:st.updatedAt}]:[];
    const userRows=st.userRows||[];
    let changed=false;
    if(rows&&rows[0]&&rows[0].value){
      const remoteTs=rows[0].updated_at;
      if(remoteTs&&remoteTs!==S.lastSyncedAt){
        S.lastSyncedAt=remoteTs;
        const remoteVal=rows[0].value;
        if(Array.isArray(remoteVal.removedSoldIds)){
          S.data.removedSoldIds=Array.from(new Set([...(S.data.removedSoldIds||[]),...remoteVal.removedSoldIds]));
        }
        S.data=merge(S.data,remoteVal);
        applyTombstones(S.data,remoteVal.deletedIds);
        enforceThreeDaySoldRule(S.data);
        if(Array.isArray(remoteVal.favorites))S.data.favorites=remoteVal.favorites;
        changed=true;
      }
    }
    if(userRows&&userRows.length){
      applyRelationalUsers(S.data,userRows);
      applyTombstones(S.data);
    }
    if(st.listRows&&st.listRows.length){if(applyRelationalListings(S.data,st.listRows,{allowTenure:!!st.me}))changed=true;}
    const nextToday=Array.isArray(st.todayApprovedShowings)?st.todayApprovedShowings:[];
    const nextCal=Array.isArray(st.approvedShowingsCalendar)?st.approvedShowingsCalendar:[];
    const todayChanged=JSON.stringify(nextToday)!==JSON.stringify(S.todayApprovedShowings||[]);
    const calChanged=JSON.stringify(nextCal)!==JSON.stringify(S.approvedShowingsCalendar||[]);
    if(todayChanged){S.todayApprovedShowings=nextToday;changed=true;}
    if(calChanged){S.approvedShowingsCalendar=nextCal;changed=true;}
    if(st.me&&typeof st.me.isOwner==='boolean'){if(S._me)S._me.isOwner=st.me.isOwner;if(S.user&&S._me&&S.user.id===S._me.id)S.user.isOwner=st.me.isOwner;}
    if(Array.isArray(st.investorDeletes)){const nextDel=st.investorDeletes;if(JSON.stringify(nextDel)!==JSON.stringify(S.investorDeletes||[])){S.investorDeletes=nextDel;changed=true;}}
    try{if(await refreshPortal({fromPoll:true}))changed=true;}catch(e){}
    try{if(await refreshMsgUnreadPolled(!!(opts&&opts.forceMsg)))changed=true;}catch(e){}
    try{if(await markVisibleThreadRead())changed=true;}catch(e){}
    try{if(await refreshVisibleReceipts())changed=true;}catch(e){}
    try{if(await refreshInvestor())changed=true;}catch(e){}
    try{if(await refreshClosings(!!(opts&&opts.forceMsg)))changed=true;}catch(e){}
    try{if(await refreshProgress(!!(opts&&opts.forceMsg)))changed=true;}catch(e){}
    if(changed){
      if(S.user){S.user=S.data.users.find(u=>u.id===S.user.id)||S.user;}
      persistLocalState(S.data);
      const active=document.activeElement;
      const isTyping=active&&(active.tagName==='INPUT'||active.tagName==='TEXTAREA'||active.tagName==='SELECT')&&active.name!=='q';
      if(!isTyping&&!document.querySelector('.modal-backdrop'))notify();
      else paintMsgBadgeSoon();
    }
  }catch(e){S.cloudConnected=false;}
}

let pollTimer=null;
let pollWatchers=false;
function startRealtimePolling(){
  if(pollTimer)clearInterval(pollTimer);
  pollTimer=setInterval(()=>pollSupabase(),8000);
  if(pollWatchers)return;
  pollWatchers=true;
  window.addEventListener('focus',()=>pollSupabase({forceMsg:true}));
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible')pollSupabase({forceMsg:true});
  });
}

const byEmail=e=>{
  const norm=String(e||'').trim().toLowerCase();
  if(!norm||!S.data||!S.data.users)return null;
  // Login aliases only. They do not grant admin.
  const target=(norm==='fernando@legacy.app')?'fer.okc94@gmail.com':(norm==='admin@legacy.app')?'admin@legacyownerfinance.net':norm;
  return S.data.users.find(u=>(u.email||'').trim().toLowerCase()===target)||(norm!==target?S.data.users.find(u=>(u.email||'').trim().toLowerCase()===norm):null);
};
S.byEmail=byEmail;
S.mainAdminEmail='admin@legacyownerfinance.net';
S.agentProfile=u=>u&&(S.data.agentProfiles.find(a=>a.userId===u.id)||u.agentProfile||null);
S.buyerProfile=u=>u&&(S.data.buyerProfiles.find(b=>b.userId===u.id)||u.buyerProfile||null);
S.isMainAdminEmail=e=>String(e||'').trim().toLowerCase()===S.mainAdminEmail;
S.isAdmin=()=>Boolean(S.user&&(S.user.role==='ADMIN'||S.isMainAdminEmail(S.user.email)));
S.isAgent=()=>Boolean(S.user&&S.user.role==='AGENT');
S.isInvestor=()=>Boolean(S.user&&S.user.role==='INVESTOR'&&!S.isAdmin());
// Company model: an investor owns a home when they belong to the company that owns it (each person keeps their own login).
S.myCompanies=()=>((S.investorHome&&S.investorHome.companies)||(S.user&&S.user.companies)||[]);
S.myCompanyIds=()=>S.myCompanies().map(c=>c.id);
S.ownsListing=l=>Boolean(l&&S.user&&(l.companyId?S.myCompanyIds().includes(l.companyId):(!(S.caps&&S.caps.companies)&&l.investorId&&l.investorId===S.user.id)));
const ACTIVE_CO_KEY='lof_active_company';
S.activeCompanyId=()=>{const cos=S.myCompanyIds();if(cos.length<2)return cos[0]||'';let v='';try{v=localStorage.getItem(ACTIVE_CO_KEY)||'';}catch(e){}return v&&cos.includes(v)?v:'';};
S.setActiveCompany=id=>{try{if(id)localStorage.setItem(ACTIVE_CO_KEY,id);else localStorage.removeItem(ACTIVE_CO_KEY);}catch(e){}notify();};
S.companyName=id=>{const c=S.myCompanies().find(x=>x.id===id)||((S.companyAdmin&&S.companyAdmin.companies)||[]).find(x=>x.id===id);return c?c.name:'';};
S.listing=id=>S.data.listings.find(l=>l.id===id);
function setUser(u){S.user=u;S.save(true);}

async function adoptSession(j){
  try{localStorage.setItem(TOKEN_KEY,j.token);}catch(e){}
  const st=j.state||{};
  S._me=st.me||j.user;
  S.investorDeletes=Array.isArray(st.investorDeletes)?st.investorDeletes:(S.investorDeletes||[]);
  applyPreferredLang(S._me&&S._me.preferredLang);
  let merged=S.data;
  if(st.kv)merged=merge(merged,st.kv);
  applyRelationalUsers(merged,st.userRows||[]);
  applyRelationalListings(merged,st.listRows||[],{allowTenure:!!S._me});
  applyTombstones(merged,st.kv&&st.kv.deletedIds);
  S.lastSyncedAt=st.updatedAt||S.lastSyncedAt;
  S.data=merged;
  let u=S.data.users.find(x=>x.id===S._me.id);
  if(!u){u=S._me;S.data.users.push(u);}else Object.assign(u,S._me);
  setUser(u);
  try{await refreshPortal();}catch(e){}
  try{if(S.isAdmin())await S.refreshInvestorDeletes();}catch(e){}
  try{await refreshInvestor();}catch(e){}
  try{await refreshClosings(true);}catch(e){}
  try{await refreshProgress(true);}catch(e){}
  try{lastMsgPoll=Date.now();await refreshMsgUnread();}catch(e){}
  return u;
}
S.login=async(email,pw)=>{
  const j=await api('login',{email,password:pw});
  if(j.needsVerify)return {needsVerify:true,email:j.email};
  return adoptSession(j);
};
S.logout=()=>{try{localStorage.removeItem(TOKEN_KEY);localStorage.removeItem(KEY);}catch(e){}S.user=null;S._me=null;S.msgUnread=0;S.msgThreads=[];S.closings={};S.progress={byOffer:{},byListing:{}};location.hash='inventory';location.reload();};
S.isPendingApproval=u=>Boolean(u&&(u.approvalStatus==='PENDING'||u.approvalStatus==='REJECTED'));
const needApproved=()=>{if(S.user&&!S.isAdmin()&&S.isPendingApproval(S.user))throw new Error(S.lang==='es'?'Tu cuenta está pendiente de aprobación. Te avisaremos cuando esté aprobada.':'Your account is pending approval. We will let you know once it is approved.');};
S.setApproval=async(userId,status)=>{const u=S.data.users.find(x=>x.id===userId);if(!u)return;if(S.caps&&S.caps.investor&&u.role==='INVESTOR'){const j=await api('investor_review',{userId,status});if(j&&j.unavailable)throw new Error(S.lang==='es'?'Las herramientas de inversionista aún no están activas.':'Investor tools are not active yet.');}u.approvalStatus=status;u.approvedAt=now();u.updatedAt=now();if(u.investorProfile)u.investorProfile=Object.assign({},u.investorProfile,{approvalStatus:status});if(S.user&&S.user.id===u.id)S.user.approvalStatus=status;S.save();};
const hash=pw=>{
  const clean=String(pw||'').trim();
  if(clean.length<8)throw new Error(S.lang==='es'?'La contraseña debe tener al menos 8 caracteres':'Password must be at least 8 characters');
  return bc().hashSync(clean,10);
};
S.register=async f=>{
  if(f.role==='INVESTOR'&&!(S.caps&&S.caps.investor))throw new Error(S.lang==='es'?'El registro de inversionistas todavía no está disponible.':'Investor signup is not available yet.');
  const fields={name:f.role==='INVESTOR'?(f.representativeName||f.name):f.name,email:f.email,phone:f.phone,password:f.password,role:f.role,inviteCode:f.inviteCode,licenseNumber:f.licenseNumber,brokerage:f.brokerage,bio:f.role==='AGENT'?String(f.bio||'').slice(0,600):undefined,businessName:f.businessName,contactMethod:f.contactMethod,contactValue:f.contactValue,representativeName:f.representativeName};
  if(f.role==='AGENT'){
    const referralCode=window.LegacyBilling&&LegacyBilling.normalizeRef?LegacyBilling.normalizeRef(f.referralCode):String(f.referralCode||'').trim();
    if(window.LegacyBilling&&LegacyBilling.rememberRef)LegacyBilling.rememberRef(referralCode);
    if(referralCode){fields.referralCode=referralCode;fields.referral_code=referralCode;}
  }
  const j=await api('register',{fields});
  if(j.needsVerify)return {needsVerify:true,email:j.email,pendingReview:!!j.pendingReview,role:f.role};
  const u=await adoptSession(j);
  if(j.pendingReview)u.pendingReview=true;
  return u;
};
S.saveOwnListing=async(id,fields)=>{
  const j=await api('investor_listing_save',{listingId:id,fields});
  if(!j||j.unavailable||j.error)throw new Error((j&&j.message)||(S.lang==='es'?'No se pudo guardar.':'Could not save.'));
  const l=S.listing(id);if(l)Object.assign(l,fields,{inspectionAt:fields.inspectionAt||null,updatedAt:now()});
  S.save(true);notify();
  try{await refreshInvestor();}catch(e){}
  return j;
};
S.saveInspection=async(listingId,inspectionAt)=>{
  const j=await api('listing_inspection',{listingId,inspectionAt:inspectionAt||''});
  if(!j||j.unavailable||j.error)throw new Error((j&&j.message)||(S.lang==='es'?'No se pudo guardar la inspección.':'Could not save the inspection.'));
  const l=S.listing(listingId);if(l)l.inspectionAt=inspectionAt||null;
  return j;
};
S.decideShowing=async(id,status)=>{
  const j=await api('showing_decide',{showingId:id,status});
  if(!j||j.unavailable||j.error)throw new Error((j&&j.message)||(S.lang==='es'?'No se pudo actualizar la visita.':'Could not update the showing.'));
  const sh=(S.data.showings||[]).find(x=>x.id===id);if(sh)sh.status=status;
  try{await refreshInvestor();}catch(e){}
  setTimeout(()=>{try{api('state').then(st=>{S.todayApprovedShowings=Array.isArray(st.todayApprovedShowings)?st.todayApprovedShowings:S.todayApprovedShowings;S.approvedShowingsCalendar=Array.isArray(st.approvedShowingsCalendar)?st.approvedShowingsCalendar:S.approvedShowingsCalendar;notify();});}catch(e){}},400);
  notify();
  return j;
};
S.messageShowingAgent=async(id,body)=>{
  const j=await api('showing_message',{showingId:id,body});
  if(!j||j.unavailable||j.error)throw new Error((j&&j.message)||(S.lang==='es'?'No se pudo enviar el mensaje.':'Could not send the message.'));
  return j;
};
// Company model Admin actions (Admin only; the server re-checks): new company, add/remove partner, rename, assign homes, sheets, delete empty.
S.companyAction=async(action,body)=>{
  const j=await api(action,body||{});
  if(!j||j.unavailable||j.error)throw new Error((j&&j.message)||(S.lang==='es'?'No se pudo guardar.':'Could not save.'));
  S.companyAdmin=j;
  if(action==='company_assign'||action==='company_sheets_save'){try{const st=await api('state');if(st&&st.listRows)applyRelationalListings(S.data,st.listRows,{allowTenure:!!st.me});}catch(e){}}
  notify();
  return j;
};
S.saveInvestorSheets=async(userId,sheets)=>{
  const j=await api('investor_sheets_save',{userId,sheets});
  if(!j||j.unavailable||j.error)throw new Error((j&&j.message)||(S.lang==='es'?'No se pudo guardar la hoja.':'Could not save the spreadsheet.'));
  S.investorAdmin=j;
  return j;
};
S.assignInvestorListings=async(userId,listingIds,unassignIds)=>{
  const j=await api('investor_assign',{userId,listingIds:listingIds||[],unassignIds:unassignIds||[]});
  if(!j||j.unavailable||j.error)throw new Error((j&&j.message)||(S.lang==='es'?'No se pudo asignar la casa.':'Could not assign the home.'));
  S.investorAdmin=j;
  try{const st=await api('state');if(st&&st.listRows)applyRelationalListings(S.data,st.listRows,{allowTenure:!!st.me});}catch(e){}
  return j;
};
// Email verification (server API). verify returns a session on success.
S.emailVerify=async(action,email,code)=>{
  try{
    if(action==='send'){return Object.assign({enabled:true},await api('verify_send',{email}));}
    if(action==='verify'){const j=await api('verify',{email,code});await adoptSession(j);return {enabled:true,verified:true,session:true};}
  }catch(e){return {enabled:e.code!=='email_off',error:e.code||'send_failed'};}
  return {enabled:false};
};
S.loginAfterVerify=()=>S.user;
S.forgotPassword=async email=>{await api('forgot',{email});return true;};
S.resetPassword=async(email,codeIn,pw)=>{const j=await api('reset',{email,code:codeIn,password:pw});return adoptSession(j);};
S.previewAdminInvite=async token=>{return api('admin_invite_preview',{token});};
S.acceptAdminInvite=async(token,pw)=>{const j=await api('admin_invite_accept',{token,password:pw});return adoptSession(j);};
S.createAdminInvite=async email=>{if(!S.isAdmin())throw new Error('Admins only');return api('admin_invite_create',{email});};
S.changePassword=async(cur,pw)=>{await api('change_password',{current:cur,password:pw});};
S.adminResetPassword=async(userId,pw)=>{if(!S.isAdmin())throw new Error('Admins only');await api('admin_reset',{userId,password:pw});};
S.updateProfile=p=>{Object.assign(S.user,p,{updatedAt:now()});const ap=S.agentProfile(S.user);
  if(ap){if(p.licenseNumber!=null)ap.licenseNumber=p.licenseNumber;if(p.brokerage!=null)ap.brokerage=p.brokerage;if(p.bio!=null){ap.bio=String(p.bio).slice(0,600);delete S.user.bio;}}
  S.save();sbUpsert('app_users',userToRow(S.user),'id');};
// Investors (and anyone) can change only their own display name and phone. Sends just {id,name,phone};
// the api's app_users write already limits non-admins to their own row and never lets them change role, email or approval.
S.updateMyProfile=async p=>{
  if(!S.user)throw new Error('Not signed in');
  const name=String(p&&p.name||'').replace(/\s+/g,' ').trim().slice(0,80);
  const phone=String(p&&p.phone||'').trim().slice(0,30);
  if(!name)throw new Error(S.lang==='es'?'Escribe tu nombre.':'Enter your name.');
  await api('write',{table:'app_users',rows:[{id:S.user.id,name,phone}]});
  Object.assign(S.user,{name,phone,updatedAt:now()});
  if(S.data&&Array.isArray(S.data.users))S.data.users=S.data.users.map(u=>u&&u.id===S.user.id?Object.assign({},u,{name,phone,updatedAt:S.user.updatedAt}):u);
  persistLocalState(S.data);notify();
  return S.user;
};
const readFile=file=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});
S.uploadAvatar=async file=>{
  const bad=S.uploadProblem(file,true);if(bad)throw new Error(bad);
  const cloudUrl=await sbUploadFile(file,'avatars/'+(S.user.folderSlug||S.user.id));
  S.user.avatarUrl=cloudUrl||await readFile(file);
  S.user.updatedAt=now();
  S.save();
  sbUpsert('app_users',userToRow(S.user),'id');
};
const bpFor=u=>{let bp=S.buyerProfile(u);if(!bp){bp={id:uid(),userId:u.id,notes:'',accountStatus:'ACTIVE'};S.data.buyerProfiles.push(bp);}u.buyerProfile=bp;return bp;};
S.saveSearchCriteria=c=>{if(!S.user)throw new Error('Please log in');const bp=bpFor(S.user);
  const n=v=>v===''||v==null||isNaN(+v)||+v<=0?'':+v;
  bp.searchCriteria={beds:n(c.beds),baths:n(c.baths),cities:Array.isArray(c.cities)?c.cities.filter(Boolean):[],maxPrice:n(c.maxPrice),maxDown:n(c.maxDown),maxMonthly:n(c.maxMonthly),minSqft:n(c.minSqft),updatedAt:now()};
  bp.criteriaPrompted=true;bp.updatedAt=now();S.user.updatedAt=now();S.save();sbUpsert('app_users',userToRow(S.user),'id');};
S.markCriteriaPrompted=()=>{if(!S.user)return;const bp=bpFor(S.user);bp.criteriaPrompted=true;bp.updatedAt=now();S.user.updatedAt=now();S.save();sbUpsert('app_users',userToRow(S.user),'id');};
S.isFavorite=lid=>S.user&&S.data.favorites.some(f=>f.userId===S.user.id&&f.listingId===lid);
S.toggleFavorite=lid=>{if(!S.user)throw new Error(S.lang==='es'?'Inicia sesión primero':'Please log in');
  const i=S.data.favorites.findIndex(f=>f.userId===S.user.id&&f.listingId===lid);
  if(i>=0){
    const removed=S.data.favorites.splice(i,1)[0];
    if(removed&&removed.id)sbDelete('favorites',`id=eq.${removed.id}`);
  }else{
    const fav={id:uid(),userId:S.user.id,listingId:lid,createdAt:now()};
    S.data.favorites.push(fav);
    if(S.maybeAskPush)setTimeout(()=>S.maybeAskPush('favorite'),600);
    sbUpsert('favorites',{id:fav.id,user_id:fav.userId,listing_id:fav.listingId,created_at:fav.createdAt},'id');
  }
  S.save();
};
S.recordView=lid=>{if(!S.user)return;
  S.data.propertyViews=S.data.propertyViews.filter(v=>!(v.userId===S.user.id&&v.listingId===lid));
  const v={id:uid(),userId:S.user.id,listingId:lid,createdAt:now()};
  S.data.propertyViews.push(v);
  S.save();
  sbUpsert('property_views',{id:v.id,user_id:v.userId,listing_id:v.listingId,viewed_at:v.createdAt},'id');
};
S.agentFor=u=>{const bp=S.buyerProfile(u);if(!bp)return null;const ap=S.data.agentProfiles.find(a=>a.id===bp.agentId);
  return ap&&S.data.users.find(x=>x.id===ap.userId);};
S.clientsOf=u=>{const ap=S.agentProfile(u);if(!ap)return[];return S.data.buyerProfiles.filter(b=>b.agentId===ap.id).map(b=>S.data.users.find(x=>x.id===b.userId)).filter(Boolean);};
S.sendMessage=({toUserId,listingId,kind,body})=>{if(!S.user)throw new Error(S.lang==='es'?'Inicia sesión primero':'Please log in');
  const m={id:uid(),fromUserId:S.user.id,toUserId,listingId:listingId||null,kind:kind||'MESSAGE',body,createdAt:now()};
  S.data.messages.push(m);
  if(kind==='REQUEST_ACCESS')S.data.propertyRequests.push({id:uid(),userId:S.user.id,listingId,status:'PENDING',createdAt:now()});
  S.save();
  sbUpsert('messages',{
    id:m.id,
    sender_id:m.fromUserId,
    receiver_id:m.toUserId,
    buyer_id:S.user.role==='BUYER'?S.user.id:m.toUserId,
    agent_id:S.user.role==='AGENT'?S.user.id:m.toUserId,
    listing_id:m.listingId,
    action_type:m.kind,
    body:m.body,
    created_at:m.createdAt
  },'id');
  lastMsgPoll=Date.now();
  refreshMsgUnread().then(ch=>{if(ch)notifyMsgChange();}).catch(()=>{});
  return m;
};
S.myMessages=()=>S.user?S.data.messages.filter(m=>m.fromUserId===S.user.id||m.toUserId===S.user.id):[];
S.submitOffer=f=>{if(!S.user)throw new Error(S.lang==='es'?'Inicia sesión primero':'Please log in');needApproved();
  const o={id:uid(),userId:S.user.id,listingId:f.listingId,offerPrice:+f.offerPrice*100,
    downPayment:+f.downPayment*100,monthlyPayment:+f.monthlyPayment*100,notes:f.notes||'',inspections:f.inspections==='YES',status:'SUBMITTED',createdAt:now()};if(f.tourId)o.tourId=String(f.tourId); // v39: which showing this offer comes from
  S.data.offers.push(o);
  S.save();
  sbUpsert('offers',{
    id:o.id,
    ...(o.tourId?{tour_id:o.tourId}:{}),
    listing_id:o.listingId,
    user_id:o.userId,
    buyer_name:S.user.name||'',
    buyer_email:S.user.email||'',
    buyer_phone:S.user.phone||'',
    offered_price:o.offerPrice,
    down_payment:o.downPayment,
    monthly_payment:o.monthlyPayment,
    notes:o.notes,
    status:o.status,
    created_at:o.createdAt,
    updated_at:o.createdAt
  },'id');
  if(S.maybeAskPush)setTimeout(()=>S.maybeAskPush('offer'),900);
  return o;
};
S.chicagoYmd=(d=new Date())=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}catch(e){return d.toISOString().slice(0,10);}};
const TENURE_MONTHS_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const TENURE_MONTHS_ES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
function ctYmdOf(value){
  if(value==null||value==='')return '';
  const s=String(value).trim();
  if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
  if(/^\d{4}-\d{2}-\d{2}T/.test(s)&&!/[zZ]$/.test(s)&&!/[+\-]\d{2}:?\d{2}$/.test(s))return s.slice(0,10);
  const d=new Date(s);
  if(isNaN(d.getTime()))return '';
  return S.chicagoYmd(d);
}
function ctDaysBetween(startYmd,endYmd){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(startYmd||'')||!/^\d{4}-\d{2}-\d{2}$/.test(endYmd||''))return null;
  const ps=startYmd.split('-').map(Number),pe=endYmd.split('-').map(Number);
  const a=Date.UTC(ps[0],ps[1]-1,ps[2]),b=Date.UTC(pe[0],pe[1]-1,pe[2]);
  if(!Number.isFinite(a)||!Number.isFinite(b))return null;
  return Math.round((b-a)/86400000);
}
function tenureNum(v){
  if(v==null||v==='')return null;
  const n=typeof v==='number'?v:Number(String(v).trim());
  if(!Number.isFinite(n))return null;
  return Math.max(0,Math.trunc(n));
}
function tenureExplicit(l,camel,snake){
  if(!l)return null;
  if(Object.prototype.hasOwnProperty.call(l,camel)&&l[camel]!=null&&l[camel]!==''){
    const n=tenureNum(l[camel]);
    if(n!=null)return n;
  }
  if(Object.prototype.hasOwnProperty.call(l,snake)&&l[snake]!=null&&l[snake]!==''){
    const n=tenureNum(l[snake]);
    if(n!=null)return n;
  }
  return null;
}
function tenureFallbackDays(l,camelAccum,snakeAccum,camelSince,snakeSince){
  const accumRaw=(l[camelAccum]!=null&&l[camelAccum]!=='')?l[camelAccum]:l[snakeAccum];
  const sinceRaw=(l[camelSince]!=null&&l[camelSince]!=='')?l[camelSince]:l[snakeSince];
  const accum=tenureNum(accumRaw);
  const sinceYmd=ctYmdOf(sinceRaw);
  if(accum==null&&!sinceYmd)return null;
  let days=accum==null?0:accum;
  if(sinceYmd){
    const extra=ctDaysBetween(sinceYmd,S.chicagoYmd());
    if(extra!=null&&extra>0)days+=extra;
  }
  return days;
}
function tenureDays(l,camelEx,snakeEx,camelAccum,snakeAccum,camelSince,snakeSince){
  const explicit=tenureExplicit(l,camelEx,snakeEx);
  if(explicit!=null)return explicit;
  return tenureFallbackDays(l,camelAccum,snakeAccum,camelSince,snakeSince);
}
// Current pending stint only. pending_days_accum is earlier completed pending time
// (a home can leave Pending and come back). days_pending from the API adds that
// old total to the open stint, which is why a home pending since yesterday can read as 8 days.
function pendingOpenDays(l){
  if(!l)return null;
  const sinceRaw=(l.pendingSince!=null&&l.pendingSince!=='')?l.pendingSince:((l.pending_since!=null&&l.pending_since!=='')?l.pending_since:null);
  const ymd=ctYmdOf(sinceRaw);
  if(ymd){
    const d=ctDaysBetween(ymd,S.chicagoYmd());
    if(d!=null)return Math.max(0,d);
  }
  return tenureExplicit(l,'daysPending','days_pending');
}
function tenureKind(status){
  const st=String(status||'').toUpperCase();
  if(st==='AVAILABLE')return 'active';
  if(st==='PENDING'||st==='PENDING_EM')return 'pending';
  if(st==='SOLD'||st==='CLOSED')return 'sold';
  return 'none';
}
S.formatCtDate=value=>{
  const ymd=ctYmdOf(value);
  if(!ymd)return '';
  const parts=ymd.split('-').map(Number);
  const mon=(S.lang==='es'?TENURE_MONTHS_ES:TENURE_MONTHS_EN)[parts[1]-1];
  if(!mon||!parts[0]||!parts[2])return '';
  return S.lang==='es'?`${parts[2]} ${mon} ${parts[0]}`:`${mon} ${parts[2]}, ${parts[0]}`;
};
S.listingTenure=l=>{
  const empty={kind:'none',text:'',sub:''};
  if(!l)return empty;
  const kind=tenureKind(l.status);
  if(kind==='none')return empty;
  if(kind==='sold'){
    const raw=(l.soldAt!=null&&l.soldAt!=='')?l.soldAt:((l.sold_at!=null&&l.sold_at!=='')?l.sold_at:null);
    const date=S.formatCtDate(raw);
    if(!date)return empty;
    return {kind:'sold',text:S.t('tenure.sold',{date}),sub:''};
  }
  const daysActive=tenureDays(l,'daysActive','days_active','activeDaysAccum','active_days_accum','activeSince','active_since');
  if(kind==='pending'){
    const daysPending=pendingOpenDays(l);
    if(daysPending==null)return empty;
    const text=daysPending===0?S.t('tenure.pendingToday'):S.t(daysPending===1?'tenure.pendingOne':'tenure.pending',{days:daysPending});
    const sub=(daysActive!=null&&daysActive>0)?S.t(daysActive===1?'tenure.activeDaysOne':'tenure.activeDays',{days:daysActive}):'';
    return {kind:'pending',text,sub};
  }
  const first=(l.firstActiveDate!=null&&l.firstActiveDate!=='')?l.firstActiveDate:((l.first_active_date!=null&&l.first_active_date!=='')?l.first_active_date:null);
  const since=(l.activeSince!=null&&l.activeSince!=='')?l.activeSince:((l.active_since!=null&&l.active_since!=='')?l.active_since:null);
  const date=S.formatCtDate(first)||S.formatCtDate(since);
  if(!date&&daysActive==null)return empty;
  if(date&&daysActive!=null)return {kind:'active',text:S.t(daysActive===1?'tenure.activeOne':'tenure.active',{date,days:daysActive}),sub:''};
  if(date)return {kind:'active',text:S.t('tenure.activeDate',{date}),sub:''};
  return {kind:'active',text:S.t(daysActive===1?'tenure.activeDaysOne':'tenure.activeDays',{days:daysActive}),sub:''};
};
// Days only (for the short card pill). Read-only: same fields as listingTenure. Returns {kind:'active'|'pending',days} or null.
S.listingTenureDays=l=>{
  if(!l)return null;const kind=tenureKind(l.status);
  if(kind==='active'){const d=tenureDays(l,'daysActive','days_active','activeDaysAccum','active_days_accum','activeSince','active_since');return d==null?null:{kind,days:d};}
  if(kind==='pending'){const d=pendingOpenDays(l);return d==null?null:{kind,days:d};}
  return null;
};
S.preferredYmd=at=>{const s=String(at||'').trim();if(!s)return '';if(/^\d{4}-\d{2}-\d{2}/.test(s)&&!/[zZ]|[+\-]\d{2}:?\d{2}$/.test(s))return s.slice(0,10);const d=new Date(s);if(isNaN(d.getTime()))return s.slice(0,10);return S.chicagoYmd(d);};
S.todayApprovedForListing=lid=>{
  const today=S.chicagoYmd();
  const fromServer=(S.todayApprovedShowings||[]).filter(x=>x&&x.listingId===lid);
  if(fromServer.length)return fromServer.filter(x=>S.preferredYmd(x.preferredAt)===today).map(x=>x.preferredAt);
  // Fallback for logged-in admin who already has showings in local state
  return (S.data&&S.data.showings||[]).filter(sh=>sh.listingId===lid&&String(sh.status||'').toUpperCase()==='APPROVED'&&S.preferredYmd(sh.preferredAt)===today).map(sh=>sh.preferredAt);
};
S.formatShowingWhen=at=>{
  const s=String(at||'');
  const m=s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if(m){
    const monthsEn=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const monthsEs=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
    const wdEn=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const wdEs=['dom','lun','mar','mié','jue','vie','sáb'];
    const dt=new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]);
    const wd=(S.lang==='es'?wdEs:wdEn)[dt.getDay()];
    const mon=(S.lang==='es'?monthsEs:monthsEn)[+m[2]-1];
    let h=+m[4], ap=h>=12?'PM':'AM'; h=h%12; if(!h)h=12;
    return `${wd}, ${mon} ${+m[3]}, ${h}:${m[5]} ${ap}`;
  }
  const d=new Date(s);
  if(isNaN(d.getTime()))return s;
  try{return new Intl.DateTimeFormat(S.lang==='es'?'es-US':'en-US',{timeZone:'America/Chicago',weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(d);}catch(e){return d.toLocaleString();}
};
S.formatShowingTimeOnly=at=>{
  const m=String(at||'').match(/T(\d{2}):(\d{2})/);
  if(m){let h=+m[1],ap=h>=12?'PM':'AM';h=h%12;if(!h)h=12;return `${h}:${m[2]} ${ap}`;}
  const d=new Date(at);if(isNaN(d.getTime()))return String(at||'');
  try{return new Intl.DateTimeFormat(S.lang==='es'?'es-US':'en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'2-digit'}).format(d);}catch(e){return d.toLocaleTimeString();}
};
S.canSeeShowingCalendar=()=>Boolean(S.isAdmin()||S.isAgent());
S.requestShowing=f=>{if(!S.user)throw new Error(S.lang==='es'?'Inicia sesión primero':'Please log in');needApproved();
  const sh={id:uid(),userId:S.user.id,listingId:f.listingId,preferredAt:f.preferredAt,notes:f.notes||'',status:'REQUESTED',createdAt:now()};
  S.data.showings.push(sh);
  S.save();
  sbUpsert('showings',{
    id:sh.id,
    listing_id:sh.listingId,
    user_id:sh.userId,
    preferred_at:sh.preferredAt,
    notes:sh.notes,
    status:sh.status,
    created_at:sh.createdAt
  },'id');
};
S.respondShowing=(sid,status)=>{
  if(!S.isAdmin())throw new Error('Admins only');
  const sh=S.data.showings.find(x=>x.id===sid);
  if(!sh)throw new Error('Showing not found');
  const st=String(status||'').toUpperCase();
  if(st!=='APPROVED'&&st!=='DENIED')throw new Error('Bad status');
  sh.status=st;sh.respondedAt=now();sh.updatedAt=now();
  S.save();
  sbUpsert('showings',{
    id:sh.id,
    listing_id:sh.listingId,
    user_id:sh.userId,
    preferred_at:sh.preferredAt,
    notes:sh.notes||'',
    status:sh.status,
    created_at:sh.createdAt
  },'id');
  // Refresh public today/calendar payload soon
  setTimeout(()=>{try{api('state').then(st=>{S.todayApprovedShowings=Array.isArray(st.todayApprovedShowings)?st.todayApprovedShowings:S.todayApprovedShowings;S.approvedShowingsCalendar=Array.isArray(st.approvedShowingsCalendar)?st.approvedShowingsCalendar:S.approvedShowingsCalendar;notify();});}catch(e){}},400);
};
// Allowed uploads: images (JPG/PNG/WebP/HEIC) and PDF, up to 15 MB. Client documents go to a PRIVATE bucket through the api (signed upload URL);
// they open only via S.openDocument (permission-checked, short-lived signed link). The browser never holds a public link to them.
const UPLOAD_MAX=15*1024*1024;
const UPLOAD_MIME={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic',heif:'image/heif',pdf:'application/pdf'};
S.UPLOAD_ACCEPT='image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,.pdf';
S.uploadMime=file=>{const t=String(file&&file.type||'').toLowerCase();if(Object.values(UPLOAD_MIME).includes(t))return t;const ext=String(file&&file.name||'').toLowerCase().split('.').pop();return UPLOAD_MIME[ext]||'';};
S.uploadProblem=(file,imageOnly)=>{
  const es=S.lang==='es';
  const m=S.uploadMime(file);
  if(!m||(imageOnly&&m==='application/pdf'))return imageOnly?(es?'Solo se permiten imágenes (JPG, PNG, WebP, HEIC).':'Only images (JPG, PNG, WebP, HEIC) are allowed.'):(es?'Solo se permiten imágenes (JPG, PNG, WebP, HEIC) y PDF.':'Only images (JPG, PNG, WebP, HEIC) and PDF files are allowed.');
  if(!file.size||file.size>UPLOAD_MAX)return es?'El archivo debe pesar menos de 15 MB.':'The file must be smaller than 15 MB.';
  return '';
};
// v60: every document can carry a short optional description ("Spouse's ID", "Paystub Nov 2026"), up to 120 characters.
S.cleanDocDescription=v=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,120);
// Small dialog asking for the optional description when a file is picked without its own description field.
// Resolves to the text ('' = none) or null when the person cancels (the upload is then skipped). Without a page it resolves to ''.
S.askDocDescription=file=>new Promise(resolve=>{
  if(typeof document==='undefined'||!document.body||!document.createElement)return resolve('');
  const es=S.lang==='es';
  const bg=document.createElement('div');bg.className='doc-desc-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');
  const f=document.createElement('form');f.className='doc-desc-card';
  const h=document.createElement('h3');h.textContent='📎 '+(es?'Subir documento':'Upload document');
  const nm=document.createElement('p');nm.className='ops-meta';nm.textContent=String(file&&file.name||'');
  const lb=document.createElement('label');lb.textContent=es?'Descripción (opcional)':'Description (optional)';
  const inp=document.createElement('input');inp.type='text';inp.maxLength=120;inp.autocomplete='off';inp.placeholder=es?'Ej.: ID del cónyuge, talón de pago nov 2026':"e.g. Spouse's ID, paystub Nov 2026";
  lb.appendChild(inp);
  const row=document.createElement('div');row.className='tour-btns';
  const ok=document.createElement('button');ok.type='submit';ok.className='btn-card primary';ok.textContent=es?'Subir':'Upload';
  const no=document.createElement('button');no.type='button';no.className='btn-card';no.textContent=es?'Cancelar':'Cancel';
  row.appendChild(ok);row.appendChild(no);
  f.appendChild(h);f.appendChild(nm);f.appendChild(lb);f.appendChild(row);bg.appendChild(f);document.body.appendChild(bg);
  const done=v=>{try{bg.remove();}catch(e){}resolve(v);};
  f.addEventListener('submit',e=>{e.preventDefault();done(S.cleanDocDescription(inp.value));});
  no.addEventListener('click',()=>done(null));
  bg.addEventListener('click',e=>{if(e.target===bg)done(null);});
  setTimeout(()=>{try{inp.focus();}catch(e){}},30);
});
// Option D: branded overlay + real byte progress. The signed-URL PUT uses XHR
// because fetch has no upload.onprogress. Cancel aborts the XHR and never calls
// document_upload_done, so no document row is saved. Cerrar sets display:none
// (not only hidden) so the overlay actually goes away in WKWebView / Safari.
S.UPLOAD_OVERLAY_ID='lof-upload-overlay';
S.putFileWithProgress=(url,file,mime,onProgress,signal)=>new Promise((resolve,reject)=>{
  if(typeof XMLHttpRequest!=='function'){reject(new Error(S.lang==='es'?'No se pudo subir el archivo. Inténtalo de nuevo.':'The file could not be uploaded. Please try again.'));return;}
  const xhr=new XMLHttpRequest();
  S.putFileWithProgress._xhr=xhr;
  const fail=()=>reject(new Error(S.lang==='es'?'No se pudo subir el archivo. Inténtalo de nuevo.':'The file could not be uploaded. Please try again.'));
  const aborted=()=>{const e=new Error('UPLOAD_CANCELLED');e.code='cancelled';reject(e);};
  try{
    xhr.open('PUT',url);
    if(mime)xhr.setRequestHeader('Content-Type',mime);
    xhr.setRequestHeader('x-upsert','false');
  }catch(e){fail();return;}
  xhr.upload.onprogress=ev=>{if(onProgress&&ev&&ev.lengthComputable)onProgress(ev.loaded,ev.total);};
  xhr.onload=()=>{if(xhr.status>=200&&xhr.status<300)resolve({ok:true,status:xhr.status});else fail();};
  xhr.onerror=fail;
  xhr.onabort=aborted;
  if(signal){
    if(signal.aborted){try{xhr.abort();}catch(e){}aborted();return;}
    const onAb=()=>{try{xhr.abort();}catch(e){}};
    if(signal.addEventListener)signal.addEventListener('abort',onAb,{once:true});
    else signal.onabort=onAb;
  }
  try{xhr.send(file);}catch(e){fail();}
});
function prefersReducedMotion(){
  try{return typeof matchMedia==='function'&&!!matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}
}
function uploadSuccessMs(){return typeof S._uploadSuccessMs==='number'?S._uploadSuccessMs:(prefersReducedMotion()?0:1200);}
S.hideUploadOverlay=function(){
  if(typeof document==='undefined'||!document.getElementById)return;
  const box=document.getElementById(S.UPLOAD_OVERLAY_ID);
  if(!box)return;
  box.hidden=true;
  try{box.style.display='none';}catch(e){}
  try{if(box.setAttribute)box.setAttribute('hidden','');}catch(e){}
  try{if(box.setAttribute)box.setAttribute('aria-hidden','true');}catch(e){}
};
function uploadOverlayBox(){
  if(typeof document==='undefined'||!document.createElement||!document.body)return null;
  let box=document.getElementById(S.UPLOAD_OVERLAY_ID);
  if(box)return box;
  box=document.createElement('div');
  box.id=S.UPLOAD_OVERLAY_ID;
  box.className='lof-up-bg';
  box.setAttribute('role','dialog');
  box.setAttribute('aria-modal','true');
  box.setAttribute('aria-labelledby','lof-up-title');
  const card=document.createElement('div');card.className='lof-up-card';
  const logo=document.createElement('img');logo.className='lof-up-logo';logo.src='legacy-logo.png';logo.alt='';
  const check=document.createElement('div');check.className='lof-up-check';check.hidden=true;check.setAttribute('aria-hidden','true');check.textContent='✓';
  const title=document.createElement('h3');title.id='lof-up-title';
  const name=document.createElement('p');name.className='lof-up-name';
  const bar=document.createElement('div');bar.className='lof-up-bar indet';bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow','0');
  const fill=document.createElement('i');bar.appendChild(fill);
  const pct=document.createElement('div');pct.className='lof-up-pct';pct.setAttribute('aria-live','polite');
  const msg=document.createElement('p');msg.className='lof-up-msg';msg.hidden=true;
  const acts=document.createElement('div');acts.className='lof-up-acts';
  const elBtn=(cls,attr)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute(attr,'');return b;};
  const cancel=elBtn('btn-card','data-up-cancel');
  const retry=elBtn('btn-card primary','data-up-retry');retry.hidden=true;
  const close=elBtn('btn-card','data-up-close');close.hidden=true;
  acts.appendChild(cancel);acts.appendChild(retry);acts.appendChild(close);
  [logo,check,title,name,bar,pct,msg,acts].forEach(n=>card.appendChild(n));
  box.appendChild(card);
  box.style.display='none';
  box.hidden=true;
  document.body.appendChild(box);
  const fire=which=>{const s=S._uploadUi;if(!s)return;if(which==='cancel'&&s.onCancel)s.onCancel();if(which==='retry'&&s._retry)s._retry();if(which==='close'&&s._close)s._close();};
  if(cancel)cancel.addEventListener('click',e=>{e.preventDefault();if(e.stopPropagation)e.stopPropagation();fire('cancel');});
  if(retry)retry.addEventListener('click',e=>{e.preventDefault();if(e.stopPropagation)e.stopPropagation();fire('retry');});
  if(close)close.addEventListener('click',e=>{e.preventDefault();if(e.stopPropagation)e.stopPropagation();S.hideUploadOverlay();fire('close');});
  return box;
}
function revealUploadOverlay(){
  const box=uploadOverlayBox();
  if(!box)return null;
  box.hidden=false;
  try{if(box.removeAttribute)box.removeAttribute('hidden');}catch(e){}
  box.style.display='flex';
  try{box.setAttribute('aria-hidden','false');}catch(e){}
  return box;
}
function paintUploadOverlay(state){
  const box=revealUploadOverlay();
  if(!box)return null;
  const es=S.lang==='es';
  const title=box.querySelector('#lof-up-title');
  const name=box.querySelector('.lof-up-name');
  const bar=box.querySelector('.lof-up-bar');
  const fill=bar&&bar.querySelector('i');
  const pct=box.querySelector('.lof-up-pct');
  const msg=box.querySelector('.lof-up-msg');
  const check=box.querySelector('.lof-up-check');
  const logo=box.querySelector('.lof-up-logo');
  const cancel=box.querySelector('[data-up-cancel]');
  const retry=box.querySelector('[data-up-retry]');
  const close=box.querySelector('[data-up-close]');
  const setHidden=(el,h)=>{if(!el)return;el.hidden=!!h;try{el.style.display=h?'none':'';}catch(e){}};
  if(name&&state.fileName!=null)name.textContent=state.fileName;
  if(cancel)cancel.textContent=es?'Cancelar':'Cancel';
  if(retry)retry.textContent=es?'Reintentar':'Retry';
  if(close)close.textContent=es?'Cerrar':'Close';
  const phase=state.phase;
  const isErr=phase==='error',isOk=phase==='success';
  const isSave=phase==='save',isPrep=phase==='prep',isBytes=phase==='bytes';
  if(title)title.textContent=isPrep?(es?'Preparando…':'Preparing…'):isSave?(es?'Guardando…':'Saving…'):isOk?(es?'Archivo subido':'File uploaded'):isErr?(es?'No se pudo subir':'Upload failed'):(es?'Subiendo documento':'Uploading document');
  if(msg){if(isErr&&state.message){msg.textContent=state.message;setHidden(msg,false);}else setHidden(msg,true);}
  setHidden(check,!isOk);setHidden(logo,!!isOk);
  setHidden(cancel,!(isPrep||isBytes));
  setHidden(retry,!isErr);setHidden(close,!isErr);
  if(bar){
    setHidden(bar,isErr||isOk);
    const det=isBytes||isSave;
    bar.className='lof-up-bar'+(det?'':' indet');
    const n=isSave?100:(isBytes&&state.total>0?Math.max(0,Math.min(100,Math.round(100*state.loaded/state.total))):0);
    if(fill)fill.style.width=det?n+'%':'';
    try{bar.setAttribute('aria-valuenow',String(det?n:0));}catch(e){}
    if(pct)pct.textContent=det?n+'%':'—';
  }
  const focusEl=isErr?(retry||close):cancel;
  if(focusEl&&focusEl.focus&&!isOk){try{focusEl.focus();}catch(e){}}
  return box;
}
function startUploadUi(fileName){
  const sess={fileName:String(fileName||''),cancelled:false,onCancel:null,_retry:null,_close:null};
  S._uploadUi=sess;
  const ui={
    cancelled:()=>sess.cancelled,
    phase(phase,loaded,total){if(!sess.cancelled||phase==='error'||phase==='success')paintUploadOverlay({fileName:sess.fileName,phase,loaded:loaded||0,total:total||0});},
    success:()=>new Promise(resolve=>{
      paintUploadOverlay({fileName:sess.fileName,phase:'success'});
      const ms=uploadSuccessMs();
      if(ms<=0){S.hideUploadOverlay();resolve();return;}
      setTimeout(()=>{S.hideUploadOverlay();resolve();},ms);
    }),
    error:message=>new Promise(resolve=>{
      paintUploadOverlay({fileName:sess.fileName,phase:'error',message:message||''});
      sess._retry=()=>{S.hideUploadOverlay();resolve('retry');};
      sess._close=()=>{S.hideUploadOverlay();resolve('close');};
    })
  };
  sess.onCancel=()=>{
    if(sess.cancelled)return;
    sess.cancelled=true;
    try{if(sess._ac)sess._ac.abort();}catch(e){}
    try{const x=S.putFileWithProgress._xhr;if(x&&x.abort)x.abort();}catch(e){}
    S.hideUploadOverlay();
  };
  // Show the preparing state immediately (even if document is missing, this is a no-op).
  paintUploadOverlay({fileName:sess.fileName,phase:'prep'});
  return ui;
}
function isUploadCancel(e,ui){
  if(ui&&ui.cancelled())return true;
  if(!e)return false;
  return e.code==='cancelled'||e.name==='AbortError'||e.message==='UPLOAD_CANCELLED';
}
S.uploadDocument=async(file,opts={})=>{
  const {listingId,docType,offerId,replace,forUserId,description,multi}=opts;
  if(!S.user)throw new Error(S.lang==='es'?'Inicia sesión primero':'Please log in');
  const bad=S.uploadProblem(file,false);if(bad)throw new Error(bad);
  let desc=description;
  if(desc===undefined){desc=await S.askDocDescription(file,{docType});if(desc===null)return null;} // cancelled: nothing uploaded
  const meta={name:file.name,size:file.size,type:S.uploadMime(file),docType:docType||'GENERAL',listingId:listingId||null,offerId:offerId||null,replace:!!replace,description:S.cleanDocDescription(desc)};if(forUserId)meta.forUserId=String(forUserId); // v54: the offer's agent files for one buyer
  if(multi)meta.multi=true; // v60: an ID upload that adds to the buyer's IDs (up to 3) instead of replacing the previous one
  const ui=startUploadUi(file&&file.name);
  const ac=typeof AbortController==='function'?new AbortController():null;
  if(S._uploadUi)S._uploadUi._ac=ac;
  try{
    ui.phase('prep');
    const init=await api('document_upload_init',meta);
    if(ui.cancelled())return null;
    if(!init||!init.ok)throw new Error(S.lang==='es'?'La subida de documentos aún no está disponible.':'Document upload is not available yet.');
    ui.phase('bytes',0,file.size||0);
    const put=await S.putFileWithProgress(init.signedUrl,file,init.mime||meta.type,(loaded,total)=>ui.phase('bytes',loaded,total),ac&&ac.signal);
    if(ui.cancelled())return null;
    if(!put||!put.ok)throw new Error(S.lang==='es'?'No se pudo subir el archivo. Inténtalo de nuevo.':'The file could not be uploaded. Please try again.');
    ui.phase('save',file.size||0,file.size||0);
    const done=await api('document_upload_done',Object.assign({path:init.path},meta));
    const d=done&&done.document;if(!d)throw new Error(S.lang==='es'?'No se pudo guardar el documento.':'The document could not be saved.');
    S.data.documents.push(d);
    S.save();
    notify();
    if(d.docType==='EM_RECEIPT'||d.docType==='INSPECTION_REPORT'){try{await refreshProgress(true);notify();}catch(e){}}
    await ui.success();
    return d;
  }catch(e){
    if(isUploadCancel(e,ui)){S.hideUploadOverlay();return null;}
    const message=e&&e.message?String(e.message):(S.lang==='es'?'No se pudo subir el archivo. Inténtalo de nuevo.':'The file could not be uploaded. Please try again.');
    // Without a page (tests, no document.body) keep the old throw so callers/tests still see the error.
    if(typeof document==='undefined'||!document.body||!document.getElementById(S.UPLOAD_OVERLAY_ID))throw e;
    const choice=await ui.error(message);
    if(choice==='retry')return S.uploadDocument(file,Object.assign({},opts,{description:desc}));
    return null;
  }
};
function htmlEsc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function docShell(title,inner){
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+htmlEsc(title)+'</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#031432;color:#f8fafc;font:16px/1.45 system-ui,sans-serif;text-align:center;padding:24px"><div style="max-width:460px"><h1 style="font-size:22px;margin:0 0 12px;color:#e8c872">'+htmlEsc(title)+'</h1>'+inner+'</div></body></html>';
}
function paintDoc(w,title,inner){
  if(!w||w.closed)return false;
  try{w.document.open();w.document.write(docShell(title,inner));w.document.close();return true;}catch(e){return false;}
}
function signedUrlStale(url,expiresIn){
  if(typeof expiresIn==='number'&&expiresIn<=0)return true;
  try{
    const u=new URL(url,location.href);
    const exp=u.searchParams.get('Expires')||u.searchParams.get('expires');
    if(exp&&Number(exp)>0&&Number(exp)*1000<=Date.now())return true;
    const token=u.searchParams.get('token')||'';
    const parts=token.split('.');
    if(parts.length===3){
      const payload=JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')));
      if(payload&&payload.exp&&payload.exp*1000<=Date.now()+1000)return true;
    }
  }catch(e){}
  return false;
}
function docBtnStyle(){return 'font:inherit;font-weight:700;background:#c9a24a;color:#031432;border:0;border-radius:10px;padding:10px 16px;cursor:pointer';}
function isNativeApp(){
  try{
    if(window.LegacyNative&&window.LegacyNative.isNative)return true;
    const C=window.Capacitor;
    return !!(C&&C.isNativePlatform&&C.isNativePlatform());
  }catch(e){return false;}
}
// WKWebView / Safari: an inline display:flex beats the hidden attribute, so Cerrar looked like it did nothing.
S.hideDocNotice=function(){
  const box=document.getElementById('doc-open-notice');
  if(!box)return;
  box.hidden=true;
  box.style.display='none';
  box.setAttribute('aria-hidden','true');
};
function revealDocNotice(box){
  box.hidden=false;
  box.style.display='flex';
  box.setAttribute('aria-hidden','false');
}
S.isNativeApp=isNativeApp;
// Open a signed file URL (or any https URL). In the store apps this uses SFSafariViewController
// (@capacitor/browser) or App.openUrl; on the website it uses a new tab.
S.openDocUrl=function(url,opts){
  url=String(url||'');
  if(!url)return Promise.resolve(false);
  const silent=!!(opts&&opts.silent);
  try{
    if(isNativeApp()&&window.LegacyNative&&LegacyNative.openInApp){
      return Promise.resolve(LegacyNative.openInApp(url)).then(ok=>ok!==false).catch(()=>false);
    }
  }catch(e){}
  let w2=null;
  try{w2=window.open(url,'_blank','noopener');}catch(e){w2=null;}
  if(w2)return Promise.resolve(true);
  if(!silent)showPopupBlocked(url);
  return Promise.resolve(false);
};
function ensureDocNotice(){
  let box=document.getElementById('doc-open-notice');
  if(box)return box;
  box=document.createElement('div');
  box.id='doc-open-notice';
  box.setAttribute('role','dialog');
  box.setAttribute('aria-modal','true');
  box.style.cssText='position:fixed;inset:0;z-index:2147482000;background:rgba(3,20,50,.72);display:none;align-items:center;justify-content:center;padding:16px';
  box.hidden=true;
  const card=document.createElement('div');
  card.setAttribute('data-doc-card','');
  card.style.cssText='background:#fff;color:#0b1f3a;max-width:480px;width:100%;border-radius:14px;padding:18px;font:15px/1.45 system-ui,sans-serif;text-align:left';
  const h=document.createElement('h2');
  h.setAttribute('data-doc-title','');
  h.style.cssText='font-size:18px;margin:0 0 10px';
  const body=document.createElement('div');
  body.setAttribute('data-doc-body','');
  const row=document.createElement('div');
  row.style.cssText='display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px';
  const go=document.createElement('button');
  go.type='button';
  go.setAttribute('data-doc-go','');
  go.style.cssText=docBtnStyle();
  const x=document.createElement('button');
  x.type='button';
  x.setAttribute('data-doc-x','');
  x.style.cssText='font:inherit;padding:10px 14px;border-radius:10px;border:1px solid #94a3b8;background:#fff;cursor:pointer';
  row.appendChild(go);row.appendChild(x);
  card.appendChild(h);card.appendChild(body);card.appendChild(row);
  box.appendChild(card);
  box.addEventListener('click',e=>{if(e.target===box||(e.target.closest&&e.target.closest('[data-doc-x]')))S.hideDocNotice();});
  x.addEventListener('click',e=>{e.preventDefault();if(e.stopPropagation)e.stopPropagation();S.hideDocNotice();});
  (document.body||document.documentElement).appendChild(box);
  return box;
}
function showDocNotice(title,msg,goLbl,onGo){
  const es=S.lang==='es';
  const box=ensureDocNotice();
  box.querySelector('[data-doc-title]').textContent=title;
  const body=box.querySelector('[data-doc-body]');
  body.textContent=msg||'';
  const btn=box.querySelector('[data-doc-go]');
  btn.hidden=!goLbl;
  btn.style.display=goLbl?'':'none';
  btn.textContent=goLbl||'';
  btn.onclick=()=>{S.hideDocNotice();if(onGo)onGo();};
  box.querySelector('[data-doc-x]').textContent=es?'Cerrar':'Close';
  revealDocNotice(box);
}
S.showPopupBlocked=function showPopupBlocked(url){
  const es=S.lang==='es';
  const box=ensureDocNotice();
  box.querySelector('[data-doc-title]').textContent=es?'Ventana emergente bloqueada':'Pop-up blocked';
  const body=box.querySelector('[data-doc-body]');
  body.textContent='';
  const p=document.createElement('p');
  p.style.margin='0 0 12px';
  p.textContent='Allow pop-ups for legacyownerfinance.net / Permite ventanas emergentes para legacyownerfinance.net';
  const linkP=document.createElement('p');
  linkP.style.margin='0';
  const a=document.createElement('a');
  a.href=url;
  a.target='_blank';
  a.rel='noopener';
  a.setAttribute('data-doc-open','');
  a.textContent='Open the file / Abrir el archivo';
  a.style.cssText='color:#0b1f3a;font-weight:700';
  a.addEventListener('click',function(e){
    if(isNativeApp()){
      e.preventDefault();
      S.hideDocNotice();
      S.openDocUrl(url,{silent:true});
      return;
    }
    // On the website the click is a user gesture, so the real link can open the tab. Close the modal.
    S.hideDocNotice();
  });
  linkP.appendChild(a);
  body.appendChild(p);
  body.appendChild(linkP);
  const btn=box.querySelector('[data-doc-go]');
  btn.hidden=true;
  btn.style.display='none';
  box.querySelector('[data-doc-x]').textContent=es?'Cerrar':'Close';
  revealDocNotice(box);
};
function showPopupBlocked(url){return S.showPopupBlocked(url);}
function showDocError(id,w,err){
  const es=S.lang==='es';
  const raw=err&&err.message?String(err.message):'';
  const expired=/expir|venc/i.test(raw)||(err&&/expir/i.test(String(err.code||'')));
  const title=expired?(es?'El enlace venció':'The link expired'):(es?'No se pudo abrir el archivo':'The file could not be opened');
  const msg=raw||(es?'Inténtalo de nuevo.':'Please try again.');
  const tryLbl='Try again / Intentar de nuevo';
  if(w&&!w.closed){
    paintDoc(w,title,'<p>'+htmlEsc(msg)+'</p><p><button type="button" id="doc-retry" style="'+docBtnStyle()+'">'+htmlEsc(tryLbl)+'</button></p>');
    try{
      const b=w.document.getElementById('doc-retry');
      if(b)b.addEventListener('click',function(){
        paintDoc(w,'Loading… / Cargando…','<p>Loading… / Cargando…</p>');
        openDocumentInto(id,w);
      });
    }catch(e){}
    return;
  }
  showDocNotice(title,msg,tryLbl,function(){S.openDocument(id);});
}
async function openDocumentInto(id,w){
  const es=S.lang==='es';
  let url='';
  try{
    const j=await api('document_url',{id});
    url=j&&j.url?String(j.url):'';
    if(!url)throw new Error(es?'El archivo no está disponible.':'The file is not available.');
    if(j.expired||signedUrlStale(url,typeof j.expiresIn==='number'?j.expiresIn:null)){
      const err=new Error(es?'El enlace venció.':'The link expired.');
      err.code='expired';
      throw err;
    }
  }catch(e){
    showDocError(id,w,e);
    return;
  }
  if(w&&!w.closed){
    try{w.location.href=url;return;}catch(e){}
  }
  await S.openDocUrl(url);
}
// Website: open a blank tab in the click turn (so desktop popup blockers allow it), then send that tab to a fresh 120s signed URL.
// Store apps: WKWebView blocks window.open, so skip the blank tab and open the signed URL in the in-app browser.
S.openDocument=async id=>{
  if(isNativeApp()){
    await openDocumentInto(id,null);
    return;
  }
  const w=window.open('','_blank');
  if(w)paintDoc(w,'Loading… / Cargando…','<p>Loading… / Cargando…</p>');
  await openDocumentInto(id,w);
};
S.STATUSES=['AVAILABLE','COMING_SOON','PENDING','SOLD']; // v50: Pending/NoEM retired (a home goes Pending automatically at 3/3 seller approvals)
S.STATUS_LABEL={AVAILABLE:'Available',COMING_SOON:'Coming Soon',PENDING:'Pending',SOLD:'Sold (3-Day)',CLOSED:'Sold (3-Day)'};
S.STATUS_LABEL_ES={AVAILABLE:'Disponible',COMING_SOON:'Próximamente',PENDING:'Pendiente',SOLD:'Vendida (3 días)',CLOSED:'Vendida (3 días)'};
S.statusText=st0=>{const st=st0==='PENDING_EM'?'PENDING':st0==='PENDING_NO_EM'?'AVAILABLE':st0;return S.lang==='es'?(S.STATUS_LABEL_ES[st]||st):(S.STATUS_LABEL[st]||st);};
S.setInspection=(offerId,at)=>{const o=S.data.offers.find(x=>x.id===offerId);if(!o)return;if(at){o.inspectionAt=at;o.inspectionStatus='SCHEDULED';}else{o.inspectionStatus='CANCELLED';o.inspectionAt=null;}o.updatedAt=now();S.save();};
S.OFFER_COLOR={ACCEPTED:'#16a34a',REJECTED:'#dc2626',COUNTERED:'#d97706',SUBMITTED:'#64748b',CLOSED:'#0f766e',FELL_THROUGH:'#b91c1c'};
S.setListingStatus=(lid,st)=>{
  if(!S.isAdmin())throw new Error('Admins only');
  const l=S.listing(lid);
  if(!l)return;
  l.status=st;
  l.updatedAt=now();
  if(st==='SOLD'||st==='CLOSED'){
    l.soldAt=now();
    if(Array.isArray(S.data.removedSoldIds)){
      S.data.removedSoldIds=S.data.removedSoldIds.filter(id=>id!==lid);
    }
  }else{
    l.soldAt=null;
  }
  enforceThreeDaySoldRule(S.data);
  S.save();
  sbUpsert('listings',listingToRow(l),'id');
};
S.updateListing=(lid,p)=>{if(!S.isAdmin())throw new Error('Admins only');const l=S.listing(lid);Object.assign(l,p,{updatedAt:now()});S.save();sbUpsert('listings',listingToRow(l),'id');};
S.respondOffer=(oid,status,c={})=>{if(!S.isAdmin())throw new Error('Admins only');const o=S.data.offers.find(x=>x.id===oid);
  o.status=status;o.respondedAt=now();o.adminNotes=c.adminNotes||'';
  if(status==='COUNTERED'){o.counterPrice=+c.counterPrice*100;o.counterDown=+c.counterDown*100;o.counterMonthly=+c.counterMonthly*100;}
  const tourO=window.LegacyTours&&LegacyTours.tourOfferInfo&&LegacyTours.tourOfferInfo(oid);
  if(status==='ACCEPTED'){const l=S.listing(o.listingId);const bu=(S.data.users||[]).find(u=>u.id===o.userId)||{};const isTest=/\+legacytest/i.test(String(bu.email||o.buyerEmail||''));/* v39: legacytest offers never move a real home (server enforces it too) *//* v39 (6:32 PM): a showing-flow offer only moves the home to Pending when the seller approves all 3 conditions *//* v50 (Fernando): accepting no longer moves the home; it goes Pending automatically once the offer meets the 3 conditions (accepted, documents, $1,000 EM proof) */o.docsUnlocked=true;}
  S.save();
  const up=sbUpsert('offers',{
    id:o.id,
    listing_id:o.listingId,
    user_id:o.userId,
    offered_price:o.offerPrice,
    down_payment:o.downPayment,
    monthly_payment:o.monthlyPayment,
    notes:o.notes||'',
    status:o.status,
    counter_price:o.counterPrice||null,
    counter_down:o.counterDown||null,
    counter_monthly:o.counterMonthly||null,
    admin_notes:o.adminNotes||'',
    updated_at:now()
  },'id');
  // v39 (6:32 PM): Accept / Reject / Counter Offer here also drives the showing-offer flow right away (pre-approve -> 12 h / 72 h clocks, deny, counteroffer, notices).
  Promise.resolve(up).then(()=>S.api('tour_offer_sync',{offerId:oid})).then(r=>{if(r&&r.tourOffer&&window.LegacyTours&&LegacyTours.refreshAll)LegacyTours.refreshAll();}).catch(()=>{});
};
S.TX_DOCS=[
  {type:'CLIENT_ID',label:"1. Client's Form of ID",labelEs:'1. Identificación Oficial del Cliente (ID)'},
  {type:'PROOF_OF_INCOME',label:'2. Proof of Income',labelEs:'2. Comprobante de Ingresos'},
  {type:'EM_RECEIPT',label:'3. EM Receipt (earnest money)',labelEs:'3. Recibo del EM (depósito de garantía)'}
];
S.money=c=>c==null?'—':'$'+Math.round(c/100).toLocaleString('en-US');
// Agent billing. Stripe keys stay on the Edge Functions. Authorization is the anon JWT
// (gateway verify_jwt); x-session is the signed-in agent, same as api().
const BILLING_FNS={ 'create-checkout-session':1, 'create-portal-session':1, 'subscription-status':1 };
const BILLING_TABLES={ agent_subscriptions:1, referrals:1 };
S.billingPost=async function(name, body){
  if(!BILLING_FNS[name])throw new Error('bad function');
  const r=await fetch(`${SUPABASE_URL}/functions/v1/${name}`,{
    method:'POST',
    headers:sbHeaders(getToken()?{'x-session':getToken()}:{}),
    body:JSON.stringify(body||{}),
    cache:'no-store'
  });
  let j={};try{j=await r.json();}catch(e){}
  if(!r.ok||j.error){
    const err=new Error(j.message||j.error||('HTTP '+r.status));
    err.code=j.error||('http_'+r.status);
    err.status=r.status;
    throw err;
  }
  return j;
};
S.billingSelect=async function(table, query){
  if(!BILLING_TABLES[table])throw new Error('bad table');
  const r=await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query||'select=*'}`,{
    headers:sbHeaders(Object.assign({'Accept':'application/json'}, getToken()?{'x-session':getToken()}:{})),
    cache:'no-store'
  });
  let j=null;try{j=await r.json();}catch(e){}
  if(!r.ok){
    const err=new Error((j&&(j.message||j.error||j.hint))||('HTTP '+r.status));
    err.status=r.status;
    err.code=j&&j.code;
    throw err;
  }
  return Array.isArray(j)?j:[];
};
})();

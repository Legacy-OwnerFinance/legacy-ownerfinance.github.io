/* One deal pipeline for every account: Showing -> Offer -> Pending -> Closed.
   Display / grouping only. It reads the statuses the app already stores and never changes them.
   - OFFER   = the offer has not yet passed the 3 conditions: (1) the owner pre-approves the offer,
               (2) the documents (ID + proof of income) are approved, (3) the $1,000 deposit is approved.
   - PENDING = all 3 conditions passed (the app already moves the home to Pending at this point); deal still open.
   - CLOSED  = deal closed or every step done, or the offer row itself is CLOSED.
   Dead offers (denied, withdrawn, deleted, voided past the 48 h grace...) return 'DEAD' so callers keep hiding them as before.
   Run the tests: node --test deal-stages.test.js */
(function(){
  const STAGES=['SHOWING','OFFER','PENDING','CLOSED'];
  const LABELS={
    SHOWING:{es:'Citas',en:'Showings',one:{es:'Cita',en:'Showing'},icon:'📅'},
    OFFER:{es:'Ofertas',en:'Offers',one:{es:'Oferta',en:'Offer'},icon:'💰'},
    PENDING:{es:'Pendientes',en:'Pending',one:{es:'Pendiente',en:'Pending'},icon:'📝'},
    CLOSED:{es:'Cerradas',en:'Closed',one:{es:'Cerrada',en:'Closed'},icon:'🏁'}
  };
  const HINTS={
    OFFER:{es:'Ofertas nuevas. Pasan a Pendiente cuando se cumplen las 3 primeras condiciones: oferta pre-aprobada, documentos aprobados y depósito de $1,000 aprobado.',en:'New offers. They move to Pending once the first 3 conditions pass: offer pre-approved, documents approved and the $1,000 deposit approved.'},
    PENDING:{es:'Ya cumplieron las 3 primeras condiciones y siguen abiertas hasta el cierre.',en:'These passed the first 3 conditions and stay open until closing.'},
    CLOSED:{es:'Tratos cerrados. Ya no se acumulan en Ofertas ni en Pendiente.',en:'Closed deals. They no longer pile up in Offers or Pending.'}
  };
  const DONE_ST=['APPROVED','DONE','NA','ACCEPTED','WAIVED'];
  const DEAD_OFFER=['REJECTED','DECLINED','WITHDRAWN','CANCELLED','CANCELED','FELL_THROUGH','DELETED','EXPIRED','DENIED']; // INVALIDATED is not here: callers hide it after the 48 h grace
  const DEAD_SHOWING=['DENIED','CANCELLED','CANCELED','DECLINED','NO_SHOW','EXPIRED'];
  const up=v=>String(v==null?'':v).toUpperCase();
  const label=(stage,lang,one)=>{const m=LABELS[stage];if(!m)return '';const l=lang==='es'?'es':'en';return one?m.one[l]:m[l];};
  const hint=(stage,lang)=>{const m=HINTS[stage];return m?m[lang==='es'?'es':'en']:'';};

  /* The 3 conditions, read straight from the stored pipeline. */
  function conditions(p){
    if(!p)return {offer:false,docs:false,deposit:false,passed:0,all:false};
    const offer=up(p.decision)==='PRE_APPROVED',docs=!!p.docsApprovedAt,deposit=!!p.depositApprovedAt;
    const passed=[offer,docs,deposit].filter(Boolean).length;
    return {offer,docs,deposit,passed,all:offer&&docs&&deposit};
  }
  function flowClosed(p){
    if(!p)return false;
    if(p.dealClosedAt||up(p.tableStatus)==='CLOSED')return true;
    const c=p.checklist||[];
    return c.length>0&&c.every(x=>DONE_ST.includes(x.status));
  }
  /* Stage of an offer that has the showing-flow pipeline `p` (tours.js). */
  function flowStage(p){
    if(!p)return null;
    if(p.archivedAt||p.dead||up(p.decision)==='DENIED')return 'DEAD'; // a voided offer inside its 48 h grace stays visible in Offers
    if(flowClosed(p))return 'CLOSED';
    if(p.approvalsDone===true||conditions(p).all)return 'PENDING';
    return 'OFFER';
  }
  /* Stage of a stored offer row `o` (status SUBMITTED/COUNTERED/ACCEPTED/CLOSED...) with optional pipeline `p` and closing outcome. */
  function offerStage(o,p,closing){
    const st=up(o&&o.status);
    if(st==='CLOSED'||(closing&&up(closing.outcome)==='CLOSED'))return 'CLOSED';
    if(p&&p.offerId){const s=flowStage(p);if(s)return s;}
    if(DEAD_OFFER.includes(st))return 'DEAD';
    if(st==='ACCEPTED')return 'PENDING';
    return 'OFFER';
  }
  /* A showing request/approval. 'SHOWING' while it is still coming up (or within 12 h after the time).
     It leaves Showing ('PAST') once its time has passed: any offer that came out of it lives in Offer / Pending / Closed. */
  function showingStage(sh,opts){
    opts=opts||{};
    const st=up(sh&&sh.status||'REQUESTED');
    if(DEAD_SHOWING.includes(st))return 'DEAD';
    const now=opts.now==null?Date.now():opts.now,t=Date.parse(sh&&(sh.preferredAt||sh.startsAt)||'');
    if(Number.isFinite(t)&&t<now-12*36e5)return 'PAST';
    return 'SHOWING';
  }
  /* Split a list by stage with a stage function. Items whose stage is not one of STAGES (e.g. DEAD) are dropped. */
  function group(items,fn){
    const g={SHOWING:[],OFFER:[],PENDING:[],CLOSED:[]};
    (items||[]).forEach(x=>{const s=fn(x);if(g[s])g[s].push(x);});
    return g;
  }
  const api={STAGES,LABELS,HINTS,label,hint,conditions,flowClosed,flowStage,offerStage,showingStage,group};
  if(typeof window!=='undefined')window.LegacyStages=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();

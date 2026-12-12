(function(){
const S=window.AppState,$=s=>document.querySelector(s);
window.imgFallback=function(el){
  if(!el)return;
  const s=el.getAttribute('src')||'';
  const m=s.match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]+)/);
  if(m&&!el.dataset.triedThumb){
    el.dataset.triedThumb='1';
    el.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1200';
    return;
  }
  if(s!=='listing-placeholder.svg'){
    el.src='listing-placeholder.svg';
  }
};

const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DEAL_KEY='legacy_deal_deep_link';
function parseAppHash(raw){
  const h=String(raw==null?(location.hash||''):raw).replace(/^#/,'').trim();
  if(!h)return {tab:'',deal:''};
  const parts=h.split(/[&?]/);
  const tab=parts[0]||'';
  let deal='';
  for(let i=1;i<parts.length;i++){
    const p=parts[i];
    if(p.slice(0,5)==='deal='){try{deal=decodeURIComponent(p.slice(5));}catch(e){deal=p.slice(5);} }
  }
  return {tab,deal};
}
function rememberDeal(id){
  const v=String(id||'').trim();
  if(!v)return;
  try{sessionStorage.setItem(DEAL_KEY,v);}catch(e){}
}
function peekDeal(){
  const fromHash=parseAppHash().deal;
  if(fromHash){rememberDeal(fromHash);return fromHash;}
  try{return sessionStorage.getItem(DEAL_KEY)||'';}catch(e){return '';}
}
function clearDeal(){try{sessionStorage.removeItem(DEAL_KEY);}catch(e){}}
function dashboardHash(deal){
  const id=String(deal||'').trim();
  return id?('dashboard&deal='+encodeURIComponent(id)):'dashboard';
}
const TARGET_KEY='legacy_open_target';
function readSearchDeal(){
  try{const q=new URLSearchParams(location.search).get('deal');return q?String(q).trim():'';}catch(e){return '';}
}
function hashParam(name){
  const h=String(location.hash||'').replace(/^#/,'');
  const m=new RegExp('(?:^|[?&])'+name+'=([^&]*)').exec(h);
  if(!m)return '';
  try{return decodeURIComponent(m[1]).trim();}catch(e){return String(m[1]||'').trim();}
}
function readTarget(){try{return JSON.parse(sessionStorage.getItem(TARGET_KEY)||'null')||null;}catch(e){return null;}}
function writeTarget(t){try{if(!t)sessionStorage.removeItem(TARGET_KEY);else sessionStorage.setItem(TARGET_KEY,JSON.stringify(t));}catch(e){}}
let linkFromThisLoad=false;
function captureDeepLink(){
  const q=readSearchDeal();
  const offer=hashParam('offer');
  const tour=hashParam('tour');
  const parsed=parseAppHash();
  if(!q&&!offer&&!tour&&!parsed.deal){
    // Keep a link through the sign-in screen. Any other page drops it so a later visit is not pulled back.
    if(parsed.tab!=='auth')writeTarget(null);
    return;
  }
  linkFromThisLoad=true;
  const offerId=q||offer||'';
  const closedHint=!offerId&&parsed.deal?parsed.deal:'';
  writeTarget({offerId,tourId:offerId?'':tour,closedHint,fallbackId:offerId||parsed.deal||'',byListing:false});
  if(closedHint)rememberDeal(closedHint);
  if(q){try{const u=new URL(location.href);if(u.searchParams.has('deal')){u.searchParams.delete('deal');history.replaceState(null,'',u.pathname+u.search+u.hash);}}catch(e){}}
}
function hasPendingDeepLink(){const t=readTarget();return !!(t&&(t.offerId||t.tourId||t.closedHint||t.fallbackId));}
function dealWants(id){return !!id&&hashParam('offer')===String(id);}
captureDeepLink();
function dealDenied(){alert('You don’t have access to this deal, or it is no longer on your account. / No tienes acceso a este trato, o ya no está en tu cuenta.');}
function closedDeal(id){return ((S.investorTx&&S.investorTx.closed)||[]).some(c=>c&&String(c.id)===String(id));}
function visibleLegacyOffer(id){
  const o=(S.data&&S.data.offers||[]).find(x=>x&&String(x.id)===String(id));
  if(!o||!S.user)return null;
  if(S.isAdmin&&S.isAdmin())return o;
  if(o.userId===S.user.id)return o;
  if(S.isAgent&&S.isAgent()&&S.clientsOf){const ids=new Set((S.clientsOf(S.user)||[]).map(c=>c&&c.id));if(ids.has(o.userId))return o;}
  return null;
}
function visibleLegacyByListing(lid){
  const list=(S.data&&S.data.offers||[]).filter(o=>o&&String(o.listingId)===String(lid)&&visibleLegacyOffer(o.id));
  if(!list.length)return null;
  return list.find(o=>!(S.isDeadOffer&&S.isDeadOffer(o)))||list[0];
}
function setAppHash(h){
  agentLanded=1;
  if((location.hash||'')==='#'+h){tab=(String(h).split(/[&?]/)[0])||'inventory';render();return;}
  location.hash=h;
}
function openLegacyOffer(o){
  if(S.isAdmin&&S.isAdmin()&&o.userId!==S.user.id){try{ADM_OPEN['sec-offers']=true;}catch(e){}setAppHash('admin&offer='+encodeURIComponent(o.id));return;}
  setAppHash('dashboard&offer='+encodeURIComponent(o.id));
}
function applyLoc(loc){
  if(!loc)return false;
  if(loc.kind==='error'){alert(loc.message||'You don’t have access to this deal, or it is no longer on your account. / No tienes acceso a este trato, o ya no está en tu cuenta.');return true;}
  if(loc.kind==='tour'&&loc.tourId){setAppHash('tours&tour='+encodeURIComponent(loc.tourId));return true;}
  if(loc.kind==='offer'&&loc.id){setAppHash('tours&offer='+encodeURIComponent(loc.id));return true;}
  return false;
}
async function openPendingDeepLink(){
  const t=readTarget();
  if(!t)return;
  if(!S.user){if(tab!=='auth')go('auth');return;}
  const listingMode=!!t.byListing;
  if(t.tourId&&!t.offerId&&!listingMode&&!t.closedHint){setAppHash('tours&tour='+encodeURIComponent(t.tourId));return;}
  const id=listingMode?String(t.fallbackId||''):String(t.offerId||'');
  if(id){
    const loc=window.LegacyTours&&LegacyTours.locateDeal?await LegacyTours.locateDeal(id):null;
    if(applyLoc(loc))return;
    const legacy=listingMode?visibleLegacyByListing(id):visibleLegacyOffer(id);
    if(legacy){openLegacyOffer(legacy);return;}
    if(closedDeal(id)){rememberDeal(id);setAppHash('dashboard&deal='+encodeURIComponent(id));return;}
    writeTarget(null);
    dealDenied();
    return;
  }
  if(t.closedHint){
    const hint=String(t.closedHint);
    if(closedDeal(hint)){rememberDeal(hint);setAppHash('dashboard&deal='+encodeURIComponent(hint));return;}
    const loc=window.LegacyTours&&LegacyTours.locateDeal?await LegacyTours.locateDeal(hint):null;
    if(applyLoc(loc))return;
    const legacy=visibleLegacyOffer(hint);
    if(legacy){openLegacyOffer(legacy);return;}
    writeTarget(null);
    clearDeal();
    dealDenied();
  }
}
function openOfferLink(id){writeTarget({offerId:String(id||''),tourId:'',closedHint:'',fallbackId:String(id||''),byListing:false});return openPendingDeepLink();}
function openTourLink(id){writeTarget({offerId:'',tourId:String(id||''),closedHint:'',fallbackId:'',byListing:false});return openPendingDeepLink();}
function openListingLink(id){writeTarget({offerId:'',tourId:'',closedHint:'',fallbackId:String(id||''),byListing:true});return openPendingDeepLink();}
let deepBooted=false;
function bootDeepLink(){
  if(deepBooted||!hasPendingDeepLink())return;
  const onAuth=(location.hash||'').replace(/^#/,'')==='auth';
  if(!linkFromThisLoad&&!onAuth)return;
  deepBooted=true;
  if(!S.user){if(tab!=='auth')go('auth');return;}
  openPendingDeepLink();
}
function landAfterAuth(u,fallback){if(hasPendingDeepLink())return openPendingDeepLink();go(fallback);}
let focusedDeal='';
function focusDeal(force){
  setTimeout(()=>{
    const offer=hashParam('offer');
    const tour=offer?'':hashParam('tour');
    const key=(offer?'o:'+offer:'')+(tour?'t:'+tour:'');
    if(!key)return;
    let el=null;
    if(offer){
      el=document.getElementById('offer-'+offer);
      if(!el){
        const keys=['myo-'+offer,'admo-'+offer,'cdo-'+offer,'sp-'+offer,'spc-'+offer,'sell-'+offer];
        for(let i=0;i<keys.length&&!el;i++){try{el=document.querySelector('[data-fold="'+CSS.escape(keys[i])+'"]');}catch(e){el=null;}}
      }
    }else if(tour)el=document.getElementById('tour-'+tour);
    if(!el)return;
    if(!force&&focusedDeal===key)return;
    focusedDeal=key;
    let n=el;while(n){if(n.tagName==='DETAILS')n.open=true;n=n.parentElement;}
    el.classList.add('tour-focus');
    try{el.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}
  },180);
}
const initTab=()=>{
  const parsed=parseAppHash();
  if(parsed.deal)rememberDeal(parsed.deal);
  if(parsed.tab)return parsed.tab;
  if(window.LegacyGuides&&LegacyGuides.wantsGuide())return 'guides';
  const p=location.pathname.toLowerCase();
  if(p.includes('/login')||p.includes('/register')||p.includes('/forgot-password')||p.includes('/reset-password'))return 'auth';
  if(p.includes('/admin'))return 'admin';
  if(p.includes('/dashboard'))return 'dashboard';
  if(p.includes('/calendar'))return 'calendar';
  if(p.includes('/guides'))return 'guides';
  return 'inventory';
};
let PIDX={},CMP=new Set(),CHIP='AVAILABLE',MARK={};
let tab=initTab(),F={q:'',city:'',area:'',beds:'',baths:'',maxDown:'',maxMonthly:'',maxPrice:'',status:'',sort:'newest'},map=null,CAL={mode:'week',anchor:null},sharedDetailFor='',alertOpen=false;
let msgOpen=false,msgPeer=null,msgNew=false,msgStickBottom=false,msgScroll=null;

const L10N={
  en:{
    navInventory:'Inventory',
    navGuides:'How It Works / Guides',
    navDashboard:'Dashboard / My Profile',
    navAdmin:'Admin Portal',
    navCalendar:'Showings Calendar',
    navAuth:'Login / Register',
    logout:'Logout',
    newHere:'New here?',
    guideLink:'Guide: how to buy your home owner-to-owner, step by step →',
    searchPlaceholder:'Search address or city…',
    searchPlaceholderGuest:'Search street name or city…',
    city:'City',
    area:'Area',
    beds:'Beds',
    baths:'Baths',
    bedsPlus:'+ beds',
    bathsPlus:'+ baths',
    maxDown:'Max down $',
    maxMonthly:'Max monthly $',
    maxPrice:'Max price $',
    status:'Status',
    sort:'Sort',
    sortBy:'Sort by',sortNewest:'Newest',sortCityAz:'City A–Z',sortPriceAscL:'Price: low to high',sortPriceDescL:'Price: high to low',sortDownAscL:'Down payment: low to high',sortMonthlyAscL:'Monthly payment: low to high',
    sortPriceAsc:'Price ↑',
    sortPriceDesc:'Price ↓',
    sortDownAsc:'Down ↑',
    sortMonthlyAsc:'Monthly ↑',
    sortBedsDesc:'Beds ↓',
    homesCount:'homes',
    price:'Price',
    down:'Down',
    monthly:'Monthly',
    perMo:'/mo',
    yrs:'yrs',
    viewDetails:'View details',
    viewPhotos:'View photos',
    photosCount:'photos',
    morePhotos:'More photos ↗',
    guestBannerTitle:'Previewing Homes as a Guest (Photos & Partial Address Only)',
    guestBannerBody:'Create a free account or log in to unlock full street addresses, prices, down payments, monthly payments, bedrooms/bathrooms, and full property details.',
    guestBannerBtn:'Create Free Account / Log In',
    guestCardPrompt:'Create an account to see the full address, price, down payment & full details.',
    guestCardBtn:'Create Account to See Full Details',
    guestModalTitle:'🔒 Create an Account to See Full Property Details',
    guestModalBody:'Register for a free account or log in to view the full street address, asking price, down payment, monthly payment, beds/baths, square footage, and to request a showing or submit an offer.',
    guestCreateBtn:'Create Free Account',
    guestLoginBtn:'Log In to Existing Account',
    makeOffer:'Make an Offer',
    offerPrice:'Offer price $',
    downPayment:'Down $',
    monthlyPayment:'Monthly $',
    notes:'Notes',
    submitOffer:'Submit Offer',
    requestShowing:'Request a Showing',
    requestShowingBtn:'Request Showing',
    shareHouse:'Share House with Agent',
    msgToAgent:'Message to your agent',
    defaultShareMsg:"I'd like to look at this home.",
    requestAccess:'Request Property Access',
    loginPromptLink:'Create an account or log in',
    loginPromptRest:'to see the full address and full details.',
    loginTitle:'Login',
    email:'Email',
    password:'Password',
    forgotPw:'Forgot password? / Reset password',
    forgotModalTitle:'Reset Your Password',
    forgotModalDesc:'Enter your registered email. We will email you a 6-digit code to set a new password.',forgotSendBtn:'Email me a code',forgotCodeSent:'If that email has an account, a code is on its way. Enter it and your new password (8+ characters).',
    forgotConfirmPw:'Confirm new password (8+)',
    forgotSubmitBtn:'Save New Password & Sign In',
    pwMismatch:'Passwords do not match.',
    adminInviteTitle:'Set your admin password',
    sellerInviteTitle:'Set your password',
    adminInviteLoading:'Opening your invitation…',
    adminInviteInvalid:'This invite link is invalid or has expired.',
    adminInviteEmail:'This invitation is for',
    adminInvitePw:'Create a password (8+ characters)',
    adminInviteConfirm:'Confirm password (8+)',
    adminInviteSubmit:'Create password and enter',
    registerTitle:'Create Account',
    roleBuyer:'Buyer (General Public)',
    roleAgent:'Licensed Agent',
    roleInvestor:'Investor',
    businessName:'Business name',
    contactMethod:'Preferred method of contact',
    contactValue:'Phone, email, or WhatsApp',
    contactPhone:'Phone',
    contactEmail:'Email',
    contactWhatsApp:'WhatsApp',
    contactText:'Text',
    representativeName:'Name of the representative',
    investorThanksTitle:'Thank you!',
    investorThanks:'Thank you! Your account is being reviewed. One of our representatives will contact you via your preferred method of contact.',
    investorNotReady:'Investor tools are not active on the server yet.',
    navInvestorHome:'My homes',
    navTransactions:'Transactions',
    openMap:'Inventory map',
    mapMine:'Only my inventory',
    mapAll:'Everything',
    viewOnly:'View only',
    editHome:'Edit home',
    inspectionDate:'Inspection date',
    totalViews:'Total views',
    totalFavorites:'Total favorites',
    closedYtd:'Deals closed this year',
    underContract:'Currently under contract',
    viewedBy:'Viewed by',
    favoritedBy:'Favorited by',
    notifications:'Latest notifications',
    feedShowing:'Showing',
    feedOffer:'Offer received',
    feedContract:'Under contract',
    feedClosed:'Closed',
    cancelShowing:'Cancel',
    messageAgent:'Message agent',
    messageAgentPrompt:'Message to the agent',
    closedDeals:'Closed deals',
    inspectionsWeek:'Inspections this week',
    approvedShowings:'Approved showings',
    offersReceived:'Offers received',
    sheetsLabel:'Seller spreadsheets — one Google Sheet URL or id per line',
    assignHome:'Assign a home',
    unassign:'Remove',
    investorsTitle:'Investors',
    sheetNote:'If a home is synced from a linked spreadsheet, the next sync sets the owner from that sheet.',
    fullName:'Full name',
    phone:'Phone',
    passwordMin:'Password (8+ characters)',
    inviteCode:'Agent invite code (D2D-XXXXXX)',
    inviteHint:'Optional. If you already work with an agent, type their code. If not, leave it blank: you can still create your account and request showings. Licensed agents are notified, and the first to accept becomes your agent.',
    orecLicense:'OREC license #',
    brokerage:'Brokerage',
    createAccount:'Create account',
    myProfile:'My Profile',
    invGreetHello:'Hello',
    myClosedDeals:'My closed deals',
    myClosedDealsHint:'Your closed homes and their documents stay here permanently, even after a home leaves the public inventory.',
    dealArchived:'Archived',
    closingDateL:'Closing date',
    soldPriceL:'Sold for',
    invGreetKicker:'Investor portal',
    companiesTitle:'Companies',
    companiesHint:'Each person keeps their own login. Everyone linked to a company sees all of that company\'s homes, closed deals and documents, and nothing from other companies.',
    thanksBanner:'Happy Thanksgiving',
    thanksDismiss:'Dismiss',
    newCompany:'New company',
    companyNameL:'Company name',
    firstMember:'First member (existing account)',
    addPartner:'Add partner',
    addPartnerHint:'Link an existing account to this company.',
    membersL:'Members',
    removeMember:'Remove',
    renameCompany:'Rename',
    deleteCompany:'Delete company',
    companyHomesL:'Homes',
    companyArchivedL:'Archived closed deals',
    allCompanies:'All companies',
    companyL:'Company',
    myAdminAccount:'my Admin account (optional)',
    confirmRemoveMember:'Remove this person from the company? They lose access to its homes, closed deals and documents.',
    confirmDeleteCompany:'Delete this empty company?',
    investorAccountsL:'Investor accounts',
    noCompanyYet:'No company yet (one is created when the account is approved)',
    pendingL:'pending review',
    invProfileHint:'This is the name shown in your greeting and to the Legacy team.',
    nameRequired:'Enter your name (up to 80 characters).',
    yourInviteCode:'Your invite code:',
    save:'Save',
    yourAgent:'Your agent:',
    changePw:'Change Password',
    currentPw:'Current',
    newPw:'New password (8+)',
    updatePw:'Update Password',
    favorites:'Favorites',
    viewedHomes:'Viewed Homes',
    noneYet:'None yet',
    messages:'Messages',
    propAddress:'— Property address —',
    kindMsg:'Message',
    send:'Send',
    noAgentLinked:'No agent/client linked.',
    myOffers:'My Offers',
    counterLabel:'Counter',
    txDocs:'Property Transaction Documents',
    myDocFolder:'My Document Folder',
    folder:'Folder',
    noDocs:'No documents',
    myClients:'My Clients',
    noClients:'No clients yet',
    adminsOnly:'Admins only.',
    recentOffers:'Recent Offers',
    colProperty:'Property',
    colBuyer:'Buyer',
    colOffer:'Offer',
    colStatus:'Status',
    colActions:'Actions',
    accept:'Accept',
    counterOffer:'Counter Offer',
    reject:'Reject',
    noOffers:'No offers',
    usersAgents:'Users / Agents',
    colName:'Name',
    colRole:'Role',
    colInvite:'Invite',
    colResetPw:'Reset Password',
    reset:'Reset Password',
    listings:'Listings',
    colAddress:'Address',
    sentAlert:'Sent!',
    requestedAlert:'Requested!',
    savedAlert:'Saved',
    pwUpdatedAlert:'Password updated and signed in!',
    evTitle:'Verify your email',evDesc:'We sent a 6-digit code to',evNeed:'Your email is not verified yet. We are sending you a new code.',evCode:'6-digit code',evVerify:'Verify',evResend:'Resend code',evLater:'Later',evBad:'Incorrect code. Please try again.',evExpired:'The code expired. Tap "Resend code".',evTooMany:'Too many attempts. Please try again later.',evWait:'Please wait a few seconds before requesting another code.',evSendFail:'We could not send the email. Please try again.',evSent:'A new code was sent to your email.',evDone:'Email verified! Welcome.',
    pwResetAlert:'Password reset.',
    offerSubmitted:'Submitted',
    offerAccepted:'Accepted',
    offerRejected:'Rejected',
    offerCountered:'Counter Offer',
    streetHidden:'Street Address Hidden',
    compare:'Compare',
    favorite:'Favorite',
    sqft:'Sq Ft',
    bdShort:'bd',
    baShort:'ba',
    sqftUnit:'sqft',
    perSqft:'/sqft',
    allAsking:'All asking (full asking price, down & monthly)',
    allAskingNote:'All asking',
    roleAgentShort:'Agent',
    roleClientShort:'Client',
    roleAdminShort:'Admin',
    roleInvestorShort:'Investor',
    showingApproved:'APPROVED',
    showingDenied:'DENIED',
    showingRequested:'REQUESTED',
    promptCounterPrice:'Counter price $',
    promptCounterDown:'Counter down $',
    promptCounterMonthly:'Counter monthly $',
    promptAdminNotes:'Admin notes',
    selfServiceReset:'Self-Service Reset Link:',
    loadFail:'Failed to load data',
    docInspection:'Inspection report'
  },
  es:{
    navInventory:'Inventario',
    navGuides:'Cómo Funciona / Guías',
    navDashboard:'Mi Panel / Perfil',
    navAdmin:'Portal de Administración',
    navCalendar:'Calendario de Visitas',
    navAuth:'Iniciar Sesión / Registrarse',
    logout:'Cerrar sesión',
    newHere:'¿Nuevo aquí?',
    guideLink:'Guía: cómo comprar tu casa dueño a dueño, paso a paso →',
    searchPlaceholder:'Buscar dirección o ciudad…',
    searchPlaceholderGuest:'Buscar calle o ciudad…',
    city:'Ciudad',
    area:'Zona',
    beds:'Recámaras',
    baths:'Baños',
    bedsPlus:'+ rec.',
    bathsPlus:'+ baños',
    maxDown:'Enganche máx $',
    maxMonthly:'Mensualidad máx $',
    maxPrice:'Precio máx $',
    status:'Estado',
    sort:'Ordenar',
    sortBy:'Ordenar por',sortNewest:'Más recientes',sortCityAz:'Ciudad A–Z',sortPriceAscL:'Precio: menor a mayor',sortPriceDescL:'Precio: mayor a menor',sortDownAscL:'Enganche: menor a mayor',sortMonthlyAscL:'Pago mensual: menor a mayor',
    sortPriceAsc:'Precio ↑',
    sortPriceDesc:'Precio ↓',
    sortDownAsc:'Enganche ↑',
    sortMonthlyAsc:'Mensualidad ↑',
    sortBedsDesc:'Recámaras ↓',
    homesCount:'casas',
    price:'Precio',
    down:'Enganche',
    monthly:'Mensualidad',
    perMo:'/mes',
    yrs:'años',
    viewDetails:'Ver detalles',
    viewPhotos:'Ver fotos',
    photosCount:'fotos',
    morePhotos:'Ver más fotos ↗',
    guestBannerTitle:'Vista Previa sin Cuenta (Solo Fotos y Parte de la Dirección)',
    guestBannerBody:'Crea una cuenta gratis o inicia sesión para ver la dirección completa, precio, enganche, mensualidad, recámaras/baños y todos los detalles de cada propiedad.',
    guestBannerBtn:'Crear Cuenta Gratis / Iniciar Sesión',
    guestCardPrompt:'Crea una cuenta para ver la dirección completa, precio, enganche y todos los detalles.',
    guestCardBtn:'Crear Cuenta para Ver Detalles',
    guestModalTitle:'🔒 Crea una Cuenta para Ver Todos los Detalles',
    guestModalBody:'Regístrate gratis o inicia sesión para desbloquear la dirección exacta, precio, enganche, mensualidad, recámaras/baños, pies cuadrados, y para agendar una cita o hacer una oferta.',
    guestCreateBtn:'Crear Cuenta Gratis',
    guestLoginBtn:'Iniciar Sesión',
    makeOffer:'Hacer una Oferta',
    offerPrice:'Precio ofrecido $',
    downPayment:'Enganche $',
    monthlyPayment:'Mensualidad $',
    notes:'Notas',
    submitOffer:'Enviar Oferta',
    requestShowing:'Solicitar una Cita para Ver la Casa',
    requestShowingBtn:'Solicitar Cita',
    shareHouse:'Compartir Casa con mi Agente',
    msgToAgent:'Mensaje para tu agente',
    defaultShareMsg:'Me gustaría ver esta propiedad.',
    requestAccess:'Solicitar Acceso a la Propiedad',
    loginPromptLink:'Crea una cuenta o inicia sesión',
    loginPromptRest:'para ver la dirección completa y todos los detalles.',
    loginTitle:'Iniciar Sesión',
    email:'Correo electrónico',
    password:'Contraseña',
    forgotPw:'¿Olvidaste tu contraseña? / Restablecer',
    forgotModalTitle:'Restablecer tu Contraseña',
    forgotModalDesc:'Ingresa tu correo registrado. Te enviaremos un código de 6 dígitos para crear una nueva contraseña.',forgotSendBtn:'Enviarme un código',forgotCodeSent:'Si ese correo tiene cuenta, ya va un código en camino. Escríbelo junto con tu nueva contraseña (mínimo 8 caracteres).',
    forgotConfirmPw:'Confirmar nueva contraseña (8+)',
    forgotSubmitBtn:'Guardar Contraseña e Iniciar Sesión',
    pwMismatch:'Las contraseñas no coinciden.',
    adminInviteTitle:'Crea tu contraseña de administrador',
    sellerInviteTitle:'Crea tu contraseña',
    adminInviteLoading:'Abriendo tu invitación…',
    adminInviteInvalid:'Este enlace de invitación no es válido o ya venció.',
    adminInviteEmail:'Esta invitación es para',
    adminInvitePw:'Crea una contraseña (mínimo 8 caracteres)',
    adminInviteConfirm:'Confirmar contraseña (8+)',
    adminInviteSubmit:'Crear contraseña y entrar',
    registerTitle:'Crear Cuenta',
    roleBuyer:'Comprador (Público General)',
    roleAgent:'Agente con Licencia',
    roleInvestor:'Inversionista',
    businessName:'Nombre del negocio',
    contactMethod:'Método de contacto preferido',
    contactValue:'Teléfono, correo o WhatsApp',
    contactPhone:'Teléfono',
    contactEmail:'Correo',
    contactWhatsApp:'WhatsApp',
    contactText:'Mensaje de texto',
    representativeName:'Nombre del representante',
    investorThanksTitle:'¡Gracias!',
    investorThanks:'¡Gracias! Tu cuenta está en revisión. Uno de nuestros representantes te contactará por tu método de contacto preferido.',
    investorNotReady:'Las herramientas de inversionista aún no están activas en el servidor.',
    navInvestorHome:'Mis casas',
    navTransactions:'Transacciones',
    openMap:'Mapa de inventario',
    mapMine:'Solo mi inventario',
    mapAll:'Todo',
    viewOnly:'Solo lectura',
    editHome:'Editar casa',
    inspectionDate:'Fecha de inspección',
    totalViews:'Vistas totales',
    totalFavorites:'Favoritos totales',
    closedYtd:'Tratos cerrados en el año',
    underContract:'Actualmente bajo contrato',
    viewedBy:'Visto por',
    favoritedBy:'Marcado como favorito por',
    notifications:'Avisos recientes',
    feedShowing:'Visita',
    feedOffer:'Oferta recibida',
    feedContract:'Bajo contrato',
    feedClosed:'Cerrado',
    cancelShowing:'Cancelar',
    messageAgent:'Enviar mensaje al agente',
    messageAgentPrompt:'Mensaje para el agente',
    closedDeals:'Tratos cerrados',
    inspectionsWeek:'Inspecciones esta semana',
    approvedShowings:'Visitas aprobadas',
    offersReceived:'Ofertas recibidas',
    sheetsLabel:'Hojas del vendedor — un enlace o id de Google Sheet por línea',
    assignHome:'Asignar una casa',
    unassign:'Quitar',
    investorsTitle:'Inversionistas',
    sheetNote:'Si una casa se sincroniza desde una hoja vinculada, la próxima sincronización pone al dueño según esa hoja.',
    fullName:'Nombre completo',
    phone:'Teléfono',
    passwordMin:'Contraseña (mín. 8 caracteres)',
    inviteCode:'Código de invitación de tu agente (D2D-XXXXXX)',
    inviteHint:'Opcional. Si ya tienes agente, escribe su código. Si no, déjalo en blanco: igual puedes crear tu cuenta y pedir citas. Se avisa a los agentes con licencia, y el primero que acepte será tu agente.',
    orecLicense:'Número de licencia OREC #',
    brokerage:'Inmobiliaria (Brokerage)',
    createAccount:'Crear cuenta',
    myProfile:'Mi Perfil',
    invGreetHello:'Hola',
    myClosedDeals:'Mis cierres',
    myClosedDealsHint:'Tus casas cerradas y sus documentos se quedan aquí para siempre, aunque la casa ya no aparezca en el inventario público.',
    dealArchived:'Archivada',
    closingDateL:'Fecha de cierre',
    soldPriceL:'Vendida en',
    invGreetKicker:'Portal de inversionistas',
    companiesTitle:'Compañías',
    companiesHint:'Cada persona tiene su propio acceso. Todos los vinculados a una compañía ven todas sus casas, cierres y documentos, y nada de otras compañías.',
    thanksBanner:'Feliz Día de Acción de Gracias',
    thanksDismiss:'Cerrar',
    newCompany:'Nueva compañía',
    companyNameL:'Nombre de la compañía',
    firstMember:'Primer miembro (cuenta existente)',
    addPartner:'Agregar socio',
    addPartnerHint:'Vincula una cuenta existente a esta compañía.',
    membersL:'Miembros',
    removeMember:'Quitar',
    renameCompany:'Cambiar nombre',
    deleteCompany:'Borrar compañía',
    companyHomesL:'Casas',
    companyArchivedL:'Cierres archivados',
    allCompanies:'Todas las compañías',
    companyL:'Compañía',
    myAdminAccount:'mi cuenta de Admin (opcional)',
    confirmRemoveMember:'¿Quitar a esta persona de la compañía? Pierde el acceso a sus casas, cierres y documentos.',
    confirmDeleteCompany:'¿Borrar esta compañía vacía?',
    investorAccountsL:'Cuentas de inversionista',
    noCompanyYet:'Sin compañía todavía (se crea al aprobar la cuenta)',
    pendingL:'en revisión',
    invProfileHint:'Este es el nombre que aparece en tu saludo y que ve el equipo de Legacy.',
    nameRequired:'Escribe tu nombre (máximo 80 caracteres).',
    yourInviteCode:'Tu código de invitación:',
    save:'Guardar',
    yourAgent:'Tu agente asignado:',
    changePw:'Cambiar Contraseña',
    currentPw:'Contraseña actual',
    newPw:'Nueva contraseña (8+)',
    updatePw:'Actualizar Contraseña',
    favorites:'Casas Favoritas',
    viewedHomes:'Casas Vistas Recientemente',
    noneYet:'Ninguna todavía',
    messages:'Mensajes con tu Agente / Clientes',
    propAddress:'— Seleccionar propiedad —',
    kindMsg:'Mensaje',
    send:'Enviar',
    noAgentLinked:'Sin agente o cliente vinculado.',
    myOffers:'Mis Ofertas',
    counterLabel:'Contraoferta',
    txDocs:'Documentos de la Transacción',
    myDocFolder:'Mi Carpeta de Documentos',
    folder:'Carpeta',
    noDocs:'Sin documentos',
    myClients:'Mis Clientes',
    noClients:'Sin clientes todavía',
    adminsOnly:'Solo administradores.',
    recentOffers:'Ofertas Recientes',
    colProperty:'Propiedad',
    colBuyer:'Comprador',
    colOffer:'Oferta (Precio / Enganche / Mensualidad)',
    colStatus:'Estado',
    colActions:'Acciones',
    accept:'Aceptar',
    counterOffer:'Contraoferta',
    reject:'Rechazar',
    noOffers:'Sin ofertas',
    usersAgents:'Usuarios y Agentes',
    colName:'Nombre',
    colRole:'Rol',
    colInvite:'Código',
    colResetPw:'Restablecer Contraseña',
    reset:'Restablecer',
    listings:'Propiedades (Inventario)',
    colAddress:'Dirección',
    sentAlert:'¡Enviado!',
    requestedAlert:'¡Solicitud enviada!',
    savedAlert:'Guardado',
    pwUpdatedAlert:'¡Contraseña actualizada y sesión iniciada!',
    evTitle:'Verifica tu correo',evDesc:'Enviamos un código de 6 dígitos a',evNeed:'Tu correo aún no está verificado. Te enviamos un código nuevo.',evCode:'Código de 6 dígitos',evVerify:'Verificar',evResend:'Reenviar código',evLater:'Más tarde',evBad:'Código incorrecto. Intenta de nuevo.',evExpired:'El código venció. Toca "Reenviar código".',evTooMany:'Demasiados intentos. Intenta más tarde.',evWait:'Espera unos segundos antes de pedir otro código.',evSendFail:'No pudimos enviar el correo. Intenta de nuevo.',evSent:'Te enviamos un código nuevo a tu correo.',evDone:'¡Correo verificado! Bienvenido.',
    pwResetAlert:'Contraseña restablecida.',
    offerSubmitted:'Enviada',
    offerAccepted:'Aceptada',
    offerRejected:'Rechazada',
    offerCountered:'Contraoferta',
    streetHidden:'Dirección oculta',
    compare:'Comparar',
    favorite:'Favorita',
    sqft:'Pies²',
    bdShort:'rec.',
    baShort:'baños',
    sqftUnit:'pies²',
    perSqft:'/pie²',
    allAsking:'Todo lo que pide (precio, enganche y mensualidad que pide el vendedor)',
    allAskingNote:'Todo lo que pide',
    roleAgentShort:'Agente',
    roleClientShort:'Cliente',
    roleAdminShort:'Admin',
    roleInvestorShort:'Inversionista',
    showingApproved:'APROBADA',
    showingDenied:'RECHAZADA',
    showingRequested:'SOLICITADA',
    promptCounterPrice:'Precio de contraoferta $',
    promptCounterDown:'Enganche de contraoferta $',
    promptCounterMonthly:'Mensualidad de contraoferta $',
    promptAdminNotes:'Notas del administrador',
    selfServiceReset:'Enlace para que restablezca su contraseña:',
    loadFail:'No se pudieron cargar los datos',
    docInspection:'Reporte de inspección'
  }
};
const ALL_ASK_NOTES=[L10N.en.allAskingNote,L10N.es.allAskingNote];
const tr=k=>{
  const pack=L10N[S.lang]||L10N.en;
  const local=pack[k]||L10N.en[k];
  if(local)return local;
  if(window.translateI18n){
    const v=window.translateI18n(S.lang,k);
    if(v&&v!==k)return v;
  }
  return k;
};
// ---- v16: closing tools on accepted offers (Admin and the offer's agent; owners see the date only) ----
const CLX={
  en:{trkTitle:'Progress',trk1:'Offer accepted',trk2:'EM in hand',trk3:'Inspections in progress',trk3w:'Inspections waived',trk4:'Closing scheduled',trk5:'Sold',inspStarted:'Inspections started',emReceipt:'EM receipt',emUp:'Upload the EM receipt',uploadFinal:'Upload final contract',buyerClosing:'Closing date',title:'Closing',closingDate:'Closing date',saveDate:'Save date',waive:'Opt out of inspections (waived)',waived:'Inspections waived',contract:'Final contract',contractUp:'Upload the final contract',commission:'Commission earned $',saveComm:'Save commission',commissionL:'Commission',closeDeal:'Close deal',fell:'Fell through',
    pickDate:'Pick the closing date first.',confirmClose:'Close this deal? The home will be marked Sold and the 3-day Sold countdown starts.',confirmFell:'Mark this deal as fell through? The home goes back to Available right away.',reasonL:'Reason (optional)',confirm:'Confirm',cancel:'Cancel',
    closedOn:'Closed',fellNote:'This deal fell through. The home went back to Available.',closedNote:'Closed. The home is Sold (3-day countdown).',saved:'Saved',contractAdded:'Final contract uploaded',noContract:'No contract yet',
    dateSet:'Closing date',notice:'Closing update',statusClosed:'Closed',statusFell:'Fell through',onlyPeople:'Only Admin and this offer\'s agent can see the commission.',clientOffer:'Client'},
  es:{trkTitle:'Progreso',trk1:'Oferta aceptada',trk2:'EM recibido',trk3:'Inspecciones en progreso',trk3w:'Inspecciones omitidas',trk4:'Cierre programado',trk5:'Vendida',inspStarted:'Inspecciones iniciadas',emReceipt:'Recibo del EM',emUp:'Subir el recibo del EM',uploadFinal:'Subir contrato final',buyerClosing:'Fecha de cierre',title:'Cierre',closingDate:'Fecha de cierre',saveDate:'Guardar fecha',waive:'Optar por no hacer inspecciones (renunciar)',waived:'Inspecciones omitidas',contract:'Contrato final',contractUp:'Subir el contrato final',commission:'Comisión obtenida $',saveComm:'Guardar comisión',commissionL:'Comisión',closeDeal:'Cerrar trato',fell:'Se cayó el trato',
    pickDate:'Primero elige la fecha de cierre.',confirmClose:'¿Cerrar este trato? La casa se marcará como Vendida y empieza el conteo de 3 días.',confirmFell:'¿Marcar este trato como caído? La casa vuelve a Disponible de inmediato.',reasonL:'Motivo (opcional)',confirm:'Confirmar',cancel:'Cancelar',
    closedOn:'Cerrado',fellNote:'Este trato se cayó. La casa volvió a Disponible.',closedNote:'Cerrado. La casa está Vendida (conteo de 3 días).',saved:'Guardado',contractAdded:'Contrato final subido',noContract:'Aún no hay contrato',
    dateSet:'Fecha de cierre',notice:'Actualización de cierre',statusClosed:'Cerrado',statusFell:'Se cayó',onlyPeople:'Solo el administrador y el agente de esta oferta ven la comisión.',clientOffer:'Cliente'}
};
const cx=k=>(CLX[S.lang]||CLX.en)[k]||k;
const fmtYmd=y=>{if(!y)return '';const d=new Date(String(y).slice(0,10)+'T12:00:00');return isNaN(d.getTime())?String(y):d.toLocaleDateString(S.lang==='es'?'es-US':'en-US',{year:'numeric',month:'long',day:'numeric'});};
const closingCan=()=>!!(S.caps&&S.caps.closing&&S.user&&(S.isAdmin()||S.user.role==='AGENT'));
function dealTracker(p,opts){
  if(!p||!p.steps)return '';
  const s=p.steps,w=s.inspections&&s.inspections.waived;
  const items=[
    {k:'trk1',on:!!s.accepted},
    {k:'trk2',on:!!s.em},
    w?{k:'trk3w',on:false,off:true}:{k:'trk3',on:!!(s.inspections&&s.inspections.started)},
    {k:'trk4',on:!!(s.closing&&s.closing.done),extra:(opts&&opts.date===false)?'':(s.closingDate?fmtYmd(s.closingDate):'')},
    {k:'trk5',on:!!s.sold}
  ];
  return `<div class="deal-tracker" role="list" aria-label="${esc(cx('trkTitle'))}"><span class="dt-title">${esc(cx('trkTitle'))}</span>${items.map(i=>`<span class="dt-step ${i.on?'done':''} ${i.off?'skip':''}" role="listitem"><span class="dt-dot">${i.on?'✓':(i.off?'–':'')}</span><span class="dt-label">${esc(cx(i.k))}${i.extra?` <small>${esc(i.extra)}</small>`:''}</span></span>`).join('')}</div>`;
}
const progOfOffer=o=>(S.progress&&S.progress.byOffer&&S.progress.byOffer[o.id])||null;
const progOfListing=id=>(S.progress&&S.progress.byListing&&S.progress.byListing[id])||null;
const agentSeesProgress=()=>!!(S.user&&(S.isAdmin()||(S.isAgent()&&!S.isPendingApproval(S.user))));
function listingTracker(l){
  if(!agentSeesProgress()||!l||!/^PENDING/.test(String(l.status||'')))return '';
  return dealTracker(progOfListing(l.id),{date:false});
}
function legacyAgentOwns(o){
  if(!o||!S.user||S.isAdmin()||!S.isAgent||!S.isAgent())return false;
  const ap=S.agentProfile&&S.agentProfile(S.user);
  if(!ap)return false;
  const bp=(S.data.buyerProfiles||[]).find(b=>b.userId===o.userId);
  return !!(bp&&String(bp.agentId)===String(ap.id));
}
function closingPanel(o){
  const fp=window.LegacyTours&&LegacyTours.tourOfferInfo&&LegacyTours.closingFlowBox?LegacyTours.tourOfferInfo(o.id):null;
  if(fp&&fp.offerId){ // v39 (8:29 PM): one source of truth = the showing-flow step log
    if(fp.decision!=='PRE_APPROVED')return '';
    const role=S.isAdmin()?'ADMIN':(S.isAgent&&S.isAgent())?'AGENT':(S.user&&o.userId===S.user.id)?'CLIENT':'SELLER';
    const c=(S.closings&&S.closings[o.id])||{},id=esc(o.id);
    const comm=(role==='ADMIN'||role==='AGENT')&&S.caps&&S.caps.closing?`<div class="cf-row"><span class="cf-l">💲 ${cx('commissionL')}</span><div class="cf-v"><div class="cf-inline"><input type="number" min="0" step="0.01" id="cl-comm-${id}" value="${esc(c.commissionCents!=null?c.commissionCents/100:'')}" aria-label="${esc(cx('commission'))}"><button type="button" class="btn-card" data-clcomm="${id}">${cx('saveComm')}</button></div><small class="ops-meta">🔒 ${cx('onlyPeople')}</small></div></div>`:'';
    return LegacyTours.closingFlowBox(fp,role,{commission:comm,noHead:S.isAdmin()});
  }
  if(!closingCan()){
    const bc=S.user&&o.userId===S.user.id&&S.closings&&S.closings[o.id];
    if(!bc||!bc.closingDate||bc.outcome==='FELL_THROUGH'||!['ACCEPTED','CLOSED'].includes(o.status))return '';
    return `<div class="closing-box" style="border:2px solid #0f766e;padding:8px;border-radius:8px;margin:6px 0">🏁 ${cx('buyerClosing')}: <b>${esc(fmtYmd(bc.closingDate))}</b></div>`;
  }
  if(!['ACCEPTED','CLOSED','FELL_THROUGH'].includes(o.status))return '';
  const c=S.closings[o.id]||{},id=esc(o.id);
  const box=(inner,color)=>`<div class="closing-box" data-closing-for="${id}" style="border:2px solid ${color};padding:8px;border-radius:8px;margin:6px 0"><b>🏁 ${cx('title')}</b>${inner}</div>`;
  if(o.status==='FELL_THROUGH'||c.outcome==='FELL_THROUGH')return box(`<p style="margin:4px 0;color:#b91c1c">${cx('fellNote')}${c.fellThroughReason?` <i>${esc(c.fellThroughReason)}</i>`:''}</p>`,'#b91c1c');
  const contract=(S.data.documents||[]).find(d=>d.offerId===o.id&&d.docType==='FINAL_CONTRACT');
  const em=(S.data.documents||[]).find(d=>d.offerId===o.id&&d.docType==='EM_RECEIPT');
  const emRow=`<div class="closing-row">${cx('emReceipt')}: ${em?`✅ <a href="#" data-opendoc="${esc(em.id)}">${esc(em.name)}</a>${docDescHtml(em)}`:`<input type="file" accept="${S.UPLOAD_ACCEPT}" data-clem="${id}" data-listing="${esc(o.listingId)}" aria-label="${cx('emUp')}">`}</div>`;
  const commVal=c.commissionCents!=null?(c.commissionCents/100):'';
  const commRow=`<div class="closing-row"><label>${cx('commission')} <input type="number" min="0" step="0.01" id="cl-comm-${id}" value="${esc(commVal)}" style="width:140px"></label> <button type="button" data-clcomm="${id}">${cx('saveComm')}</button> <small style="color:#64748b">${cx('onlyPeople')}</small></div>`;
  const contractRow=`<div class="closing-row">${cx('contract')}: ${contract?`✅ <a href="#" data-opendoc="${esc(contract.id)}">${esc(contract.name)}</a>${docDescHtml(contract)}`:`<input type="file" accept="${S.UPLOAD_ACCEPT}" data-clcontract="${id}" data-listing="${esc(o.listingId)}" aria-label="${cx('contractUp')}">`}</div>`;
  if(o.status==='CLOSED'||c.outcome==='CLOSED')return box(`<p style="margin:4px 0;color:#0f766e">${cx('closedNote')}</p><div class="closing-row">${cx('closingDate')}: <b>${esc(fmtYmd(c.closingDate))}</b>${c.inspectionsWaived?` · ${cx('waived')}`:''}</div>${emRow}${contractRow}${commRow}`,'#0f766e');
  return box(`<div class="closing-row"><label>${cx('closingDate')} <input type="date" id="cl-date-${id}" value="${esc(c.closingDate||'')}"></label> <button type="button" data-cldate="${id}">${cx('saveDate')}</button></div>
    <div class="closing-row"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" style="width:auto" data-clwaive="${id}" ${c.inspectionsWaived?'checked':''}> ${cx('waive')}</label></div>
    ${c.inspectionsWaived?'':`<div class="closing-row"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" style="width:auto" data-clinsp="${id}" ${c.inspectionsStarted?'checked':''}> ${cx('inspStarted')}</label></div>`}${emRow}${contractRow}${commRow}
    ${(S.isAdmin()||legacyAgentOwns(o))?`<div class="closing-row" style="margin-top:8px"><button type="button" class="btn-card primary deal-closed-btn" data-dealclosed="${id}">🏁 ${S.lang==='es'?'Trato cerrado':'Deal closed'}</button>${S.isAdmin()?` <button type="button" data-clfell="${id}" style="background:#b91c1c;color:#fff">${cx('fell')}</button>`:''}</div>`:`<div class="closing-row" style="margin-top:8px"><small style="color:#64748b">${S.lang==='es'?'🔒 Solo el administrador, el agente de esta oferta o el dueño (vendedor) pueden cerrar el trato.':'🔒 Only the administrator, this offer’s agent or the owner (seller) can close the deal.'}</small></div>`}`,'#16a34a');
}
function openFellThrough(offerId){
  const m=modal(`<form id="fellF" class="card" style="padding:16px"><h3>${cx('fell')}</h3><p>${cx('confirmFell')}</p><label>${cx('reasonL')}<textarea name="reason" maxlength="500" rows="3"></textarea></label><div style="display:flex;gap:8px;margin-top:8px"><button class="btn-card" style="background:#b91c1c;color:#fff">${cx('confirm')}</button><button type="button" class="btn-card" id="fellNo">${cx('cancel')}</button></div></form>`);
  m.querySelector('#fellNo').onclick=()=>m.remove();
  m.querySelector('#fellF').onsubmit=async e=>{e.preventDefault();const reason=String(new FormData(e.target).get('reason')||'').trim();try{await S.offerFellThrough(offerId,reason);m.remove();render();}catch(err){alert(err.message);}};
}
async function closingAction(d){
  const val=(pre,id)=>{const el=document.getElementById(pre+id);return el?el.value:'';};
  if(d.cldate){const v=val('cl-date-',d.cldate);if(!v)return alert(cx('pickDate'));await S.saveClosing(d.cldate,{closingDate:v});return render();}
  if(d.clcomm){const v=val('cl-comm-',d.clcomm);await S.saveClosing(d.clcomm,{commission:v===''?null:v});alert(cx('saved'));return render();}
  if(d.clclose){const v=val('cl-date-',d.clclose)||((S.closings[d.clclose]||{}).closingDate)||'';if(!v)return alert(cx('pickDate'));if(!confirm(cx('confirmClose')+'\n'+cx('closingDate')+': '+fmtYmd(v)))return;const cm=val('cl-comm-',d.clclose);await S.closeOffer(d.clclose,{closingDate:v,...(cm!==''?{commission:cm}:{})});return render();}
  if(d.clfell){return openFellThrough(d.clfell);}
}
const kindLabel=k=>{
  const u=String(k||'').toUpperCase();
  if(u==='MESSAGE')return tr('kindMsg');
  if(u==='REQUEST_ACCESS')return tr('requestAccess');
  if(u==='SHARE_HOUSE')return tr('shareHouse');
  if(u==='CLOSING_NOTICE')return cx('notice');
  return k||'';
};
const roleLabel=r=>r==='AGENT'?tr('roleAgentShort'):r==='ADMIN'?tr('roleAdminShort'):r==='INVESTOR'?tr('roleInvestorShort'):r==='BUYER'?tr('roleClientShort'):(r||'');
function limited(){return !S.user||(S.isInvestor()&&S.isPendingApproval(S.user));}
function toLocalInput(value){
  if(!value)return '';
  const s=String(value);
  if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s))return s;
  const d=new Date(s);
  if(isNaN(d.getTime()))return '';
  try{
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d);
    const g={};parts.forEach(p=>{if(p.type!=='literal')g[p.type]=p.value;});
    const hour=g.hour==='24'?'00':g.hour;
    return `${g.year}-${g.month}-${g.day}T${hour}:${g.minute}`;
  }catch(e){return '';}
}
// v60: optional description saved with a document, shown next to its name wherever documents are listed.
function docDescHtml(d){const x=S.cleanDocDescription(d&&(d.description!=null?d.description:d.desc));return x?` <small class="doc-desc">· ${esc(x)}</small>`:'';}
function docTypeLabel(t){
  if(t==='INSPECTION_REPORT')return tr('docInspection');
  const d=(S.TX_DOCS||[]).find(x=>x.type===t);
  if(!d)return t||'';
  return S.lang==='es'?(d.labelEs||d.label):d.label;
}
function startsWithAsk(value){
  const s=String(value||'');
  if(!s)return false;
  return ALL_ASK_NOTES.some(p=>s.indexOf(p)===0);
}
function stripAllAsk(value){
  let out=String(value||'');
  if(!out)return out;
  ALL_ASK_NOTES.forEach(p=>{if(p&&out.indexOf(p)===0)out=out.slice(p.length).replace(/^( - )?/, '');});
  return out;
}

const go=(t,focusSel)=>{
  tab=t;
  if(t==='dashboard'){
    const deal=peekDeal();
    location.hash=dashboardHash(deal);
  }else{
    location.hash=t;
  }
  render();
  if(focusSel){
    // Scroll the whole form (heading included) under the sticky header, then focus without a second jump.
    setTimeout(()=>{const el=$(focusSel);if(el){const box=el.closest('form')||el;box.scrollIntoView({behavior:'smooth',block:'start'});try{el.focus({preventScroll:true});}catch(_){el.focus();}}},60);
  }
};
const badge=s=>`<span class="badge" style="background:${({AVAILABLE:'#16a34a',COMING_SOON:'#2563eb',CLOSED:'#475569',SOLD:'#475569'})[s]||'#d97706'};color:#fff;padding:2px 8px;border-radius:999px;font-size:12px">${esc(S.statusText?S.statusText(s):(S.STATUS_LABEL[s]||s))}</span>`;
const offerBadge=s=>{
  const label=s==='INVALIDATED'?(S.lang==='es'?'Invalidada (sin documentos en 12 h)':'Invalidated (no documents in 12 h)'):s==='CLOSED'?(S.lang==='es'?'Cerrada':'Closed'):s==='FELL_THROUGH'?(S.lang==='es'?'Se cayó':'Fell through'):s==='COUNTERED'?tr('offerCountered'):s==='ACCEPTED'?tr('offerAccepted'):s==='REJECTED'?tr('offerRejected'):s==='SUBMITTED'?tr('offerSubmitted'):s;
  return `<span style="background:${S.OFFER_COLOR[s]||'#64748b'};color:#fff;padding:2px 8px;border-radius:6px">${esc(label)}</span>`;
};
const partialAddr=l=>{
  const rawStreet=(l.approxLocation&&l.approxLocation.streetOnly)||String(l.address||'').replace(/^\s*\d+[A-Za-z\-]*\s+/,'').trim();
  const street=rawStreet.replace(/^\s*\d+[A-Za-z\-]*\s+/,'').trim()||tr('streetHidden');
  const city=l.city||'';
  return `${esc(street)}${city?', '+esc(city):''}`;
};
function shareId(){
  try{
    const p=new URLSearchParams(location.search).get('p');
    return p?String(p).trim():'';
  }catch(e){return '';}
}
function resetQueryActive(){
  try{
    const sp=new URLSearchParams(location.search);
    return !!(sp.get('reset')||sp.get('email')||sp.get('token'));
  }catch(e){return false;}
}
function propertyShareUrl(id){
  return ((window.LegacyNative&&window.LegacyNative.origin)||location.origin)+'/?p='+encodeURIComponent(id);
}
function clearShareParam(){
  try{
    const u=new URL(location.href);
    if(!u.searchParams.has('p'))return;
    u.searchParams.delete('p');
    history.replaceState(null,'',u.pathname+u.search+u.hash);
  }catch(e){}
}
function copyText(text){
  if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(text);
  return new Promise((res,rej)=>{
    const ta=document.createElement('textarea');
    ta.value=text;ta.setAttribute('readonly','');
    ta.style.position='fixed';ta.style.left='-9999px';
    document.body.appendChild(ta);
    ta.select();
    try{document.execCommand('copy')?res():rej(new Error('copy'));}
    catch(err){rej(err);}
    finally{ta.remove();}
  });
}
function shareDetailAllowed(){
  const h=(location.hash||'').replace(/^#/,'');
  return !h||h==='inventory';
}
const title=l=>limited()?partialAddr(l):`${esc(l.address)}, ${esc(l.city)}, ${esc(l.state||'OK')} ${esc(l.zip||'')}`;
function mapsBtn(l,compact){
  if(!window.LegacyMaps||!l)return '';
  return LegacyMaps.buttonHtml(l,{show:!limited(),es:S.lang==='es',compact:!!compact});
}
function listingPin(l){
  const a=l&&l.approxLocation||{};
  if(!l)return null;
  if(limited()){
    if(a.lat==null||a.lng==null)return null;
    return {lat:+a.lat,lng:+a.lng,refine:false};
  }
  if(l.pinLat!=null&&l.pinLng!=null&&(l.pinPrecision==='parcel'||l.pinPrecision==='parcel-front'))return {lat:+l.pinLat,lng:+l.pinLng,refine:false};
  if(l.latitude!=null&&l.longitude!=null){
    const hit=window.LegacyMaps&&LegacyMaps.recallPin(l);
    if(hit&&hit.lat!=null&&hit.lng!=null)return {lat:+hit.lat,lng:+hit.lng,refine:false};
    return {lat:+l.latitude,lng:+l.longitude,refine:true};
  }
  if(a.lat==null||a.lng==null)return null;
  return {lat:+a.lat,lng:+a.lng,refine:false};
}
function mountBasemap(map){
  if(window.LegacyMaps&&LegacyMaps.attachBasemap)LegacyMaps.attachBasemap(map);
  else if(window.L)L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap',maxZoom:19}).addTo(map);
  if(window.LegacyMapFeatures&&map&&map.attributionControl&&!map.__lofCredit){
    map.__lofCredit=true;
    try{map.attributionControl.addAttribution(LegacyMapFeatures.attributionHtml(S.lang));}catch(e){}
  }
}
function queuePinRefine(map,items){
  if(!map||limited()||!window.LegacyMaps||!items||!items.length)return;
  LegacyMaps.schedulePinRefine(items,function(id,pin){
    const m=map.__lofMarks&&map.__lofMarks[id];
    if(m&&m.setLatLng&&m._map)m.setLatLng([pin.lat,pin.lng]);
    const full=window.__lofFullMarks&&window.__lofFullMarks[id];
    if(full&&full!==m&&full.setLatLng&&full._map)full.setLatLng([pin.lat,pin.lng]);
  });
}
let clusterP=null;
function loadCluster(){
  if(window.L&&L.markerClusterGroup)return Promise.resolve(true);
  if(clusterP)return clusterP;
  const MF=window.LegacyMapFeatures;
  if(!MF||!document.head)return Promise.resolve(false);
  clusterP=new Promise(resolve=>{
    let done=false;
    const finish=ok=>{if(done)return;done=true;resolve(!!ok&&!!(window.L&&L.markerClusterGroup));};
    MF.CLUSTER.css.forEach(href=>{
      if(document.querySelector('link[href="'+href+'"]'))return;
      const l=document.createElement('link');l.rel='stylesheet';l.href=href;l.crossOrigin='anonymous';document.head.appendChild(l);
    });
    const s=document.createElement('script');
    s.src=MF.CLUSTER.js;s.async=true;s.crossOrigin='anonymous';
    s.onload=()=>finish(true);s.onerror=()=>finish(false);
    document.head.appendChild(s);
    setTimeout(()=>finish(true),4500);
  });
  return clusterP;
}
function priceIcon(tag,own){
  const html='<span class="lof-pin-dot"></span>'+(tag?'<span class="lof-pin-tag">'+esc(tag)+'</span>':'');
  return L.divIcon({className:'lof-pin'+(own?' own':''),html:html,iconSize:[18,18],iconAnchor:[9,9],popupAnchor:[0,-14]});
}
function listingMarkers(list,opts){
  const o=opts||{},marks={},refine=[],markers=[],pts=[];
  (list||[]).forEach(l=>{
    const p=listingPin(l);if(!p)return;
    pts.push([p.lat,p.lng]);
    const tag=!limited()&&window.LegacyMapFeatures?LegacyMapFeatures.priceTag(l.askingPrice,l.downPayment,tr('map.down')):'';
    const m=L.marker([p.lat,p.lng],{icon:priceIcon(tag,o.own?!!o.own(l):false),keyboard:true,title:tag});
    if(o.popup)m.bindPopup(o.popup(l),{maxWidth:300,autoPan:true,autoPanPadding:[24,24]});
    if(o.onClick)m.on('click',()=>o.onClick(l,m));
    marks[l.id]=m;markers.push(m);
    if(p.refine)refine.push({id:l.id,address:l.address,city:l.city,lat:+l.latitude,lng:+l.longitude});
  });
  return {marks,refine,markers,pts};
}
function mapScope(){return tab==='investor-map'?'investor':'client';}
function holdView(){
  if(!map)return;
  const c=map.getCenter();
  const view={c:[c.lat,c.lng],z:map.getZoom(),moved:true};
  const scope=mapScope();
  HOLD[scope]=view;
  if(scope==='client')MAPVIEW=view;
}
function applyHeldView(host,pts,scope){
  const hold=HOLD[scope];
  if(hold&&hold.c)host.setView(hold.c,hold.z,{animate:false});
  else if(pts.length)host.fitBounds(pts,{padding:[30,30],maxZoom:18,animate:false});
  else host.setView([35.47,-97.52],11);
}
function wireAreaWatch(host){
  if(!host||host.__lofArea)return;
  host.__lofArea=true;
  const born=Date.now();
  let base=null;
  host.on('moveend',()=>{
    if(!host.getBounds)return;
    const b=host.getBounds();
    const cur={south:b.getSouth(),west:b.getWest(),north:b.getNorth(),east:b.getEast(),z:host.getZoom()};
    if(!base||Date.now()-born<700){base=cur;return;}
    if(window.LegacyMapFeatures&&!LegacyMapFeatures.boundsDiffer(base,cur))return;
    const btn=host.getContainer()&&host.getContainer().parentElement&&host.getContainer().parentElement.querySelector('[data-searcharea]');
    if(btn)btn.hidden=false;
    if(host===map)holdView();
  });
}
async function finishCluster(host,gen,markers){
  const ok=await loadCluster();
  if(!ok||host!==map||host.__lofGen!==gen||host.__lofCluster)return;
  const group=L.markerClusterGroup({
    showCoverageOnHover:false,spiderfyOnMaxZoom:true,disableClusteringAtZoom:16,
    maxClusterRadius:46,chunkedLoading:true,removeOutsideVisibleBounds:true,
    iconCreateFunction:function(cl){
      const n=cl.getChildCount(),size=n<10?36:n<100?42:48;
      return L.divIcon({html:'<span>'+n+'</span>',className:'lof-cluster',iconSize:[size,size]});
    }
  });
  markers.forEach(m=>{try{if(host.hasLayer(m))host.removeLayer(m);}catch(e){}group.addLayer(m);});
  if(host!==map||host.__lofGen!==gen)return;
  host.addLayer(group);
  host.__lofCluster=group;
  if(MAPPOP)markPin(MAPPOP);
}
function mountMarkers(host,built){
  built.markers.forEach(m=>m.addTo(host));
  host.__lofMarks=built.marks;
  host.__lofGen=(host.__lofGen||0)+1;
  queuePinRefine(host,built.refine);
  wireAreaWatch(host);
  finishCluster(host,host.__lofGen,built.markers);
  return built;
}
function areaBar(){
  const scope=mapScope();
  const reset=AREA[scope]?`<button type="button" class="lof-area-reset" data-resetarea="1">${esc(tr('map.resetArea'))}</button>`:'';
  return `<div class="lof-area-bar"><button type="button" class="lof-area-btn" data-searcharea="1" hidden>${esc(tr('map.searchArea'))}</button>${reset}</div>`;
}
function applyArea(){
  if(!map||!map.getBounds)return;
  const b=map.getBounds();
  AREA[mapScope()]={south:b.getSouth(),west:b.getWest(),north:b.getNorth(),east:b.getEast()};
  holdView();
  render();
}
function resetArea(){
  const scope=mapScope();
  AREA[scope]=null;HOLD[scope]=null;
  if(scope==='client')MAPVIEW=null;
  closeMapPop();
  render();
}
function nearHtml(l){
  const p=listingPin(l);
  if(!p||!window.LegacyMapFeatures)return '';
  return `<section class="lof-near" data-near="${esc(l.id)}" data-lat="${p.lat}" data-lng="${p.lng}">
    <h3 class="lof-near-h" data-schoolh hidden>${esc(tr('map.schools'))}</h3>
    <ul class="lof-schools" data-schools hidden></ul>
    <form class="lof-drive">
      <label>${esc(tr('map.drive'))}<input name="place" type="search" enterkeyhint="search" autocomplete="off" maxlength="120" placeholder="${esc(tr('map.drivePh'))}"></label>
      <button type="submit" class="btn-card" data-drivego="1">${esc(tr('map.driveGo'))}</button>
      <p class="lof-drive-out" data-driveout></p>
    </form>
    <p class="lof-credit">${LegacyMapFeatures.attributionHtml(S.lang)}</p>
  </section>`;
}
function exactPin(l){
  if(limited()||!l)return null;
  if(l.pinLat!=null&&l.pinLng!=null&&(l.pinPrecision==='parcel'||l.pinPrecision==='parcel-front'))return {lat:+l.pinLat,lng:+l.pinLng};
  const hit=window.LegacyMaps&&LegacyMaps.recallPin&&LegacyMaps.recallPin(l);
  if(hit&&hit.lat!=null&&hit.lng!=null)return {lat:+hit.lat,lng:+hit.lng};
  if(l.latitude!=null&&l.longitude!=null)return {lat:+l.latitude,lng:+l.longitude};
  return null;
}
function streetHtml(l){
  const G=window.GoogleMapsConfig;
  if(!G)return '';
  if(limited())return `<section class="lof-street lof-street-lock"><h3>${esc(tr('street.title'))}</h3><p>🔒 ${esc(tr('street.locked'))}</p></section>`;
  const p=exactPin(l);
  const plan=G.streetViewForViewer(false, p&&p.lat, p&&p.lng);
  if(!plan.street)return '';
  return `<section class="lof-street" data-street="1" data-lat="${p.lat}" data-lng="${p.lng}">
    <h3>${esc(tr('street.title'))}</h3>
    <div class="lof-street-acts"><button type="button" class="btn-card" data-streetload="street">${esc(tr('street.show'))}</button><button type="button" class="btn-card" data-streetload="place">${esc(tr('street.maps'))}</button></div>
    <div class="lof-street-frame" hidden></div>
    <p class="lof-street-err" data-streeterr hidden>${esc(tr('street.fail'))}</p>
  </section>`;
}
function loadStreet(root, mode){
  const G=window.GoogleMapsConfig;
  if(!root||!G)return;
  const kind=mode==='place'?'place':'street';
  if(root.dataset.streetMode===kind&&root.querySelector('iframe'))return;
  const url=G.embedSrc(kind==='place'?'place':'streetview', root.dataset.lat, root.dataset.lng);
  const box=root.querySelector('.lof-street-frame');
  const err=root.querySelector('[data-streeterr]');
  if(!url||/maps\/api\/js|streetview\/static/i.test(url)){if(box)box.hidden=true;if(err)err.hidden=false;return;}
  root.dataset.streetMode=kind;
  if(err)err.hidden=true;
  if(!box)return;
  box.hidden=false;
  const ifr=document.createElement('iframe');
  ifr.title=tr('street.title');
  ifr.loading='lazy';
  ifr.referrerPolicy='strict-origin-when-cross-origin';
  ifr.setAttribute('allowfullscreen','');
  ifr.setAttribute('allow','fullscreen');
  ifr.addEventListener('error',()=>{box.hidden=true;if(err)err.hidden=false;});
  box.replaceChildren(ifr);
  ifr.src=url;
  root.querySelectorAll('[data-streetload]').forEach(b=>b.classList.toggle('primary', b.dataset.streetload===kind));
}
function mountStreet(root){
  if(!root||root.dataset.streetReady||!root.dataset.lat)return;
  root.dataset.streetReady='1';
  const show=()=>{if(!root.dataset.streetMode)loadStreet(root,'street');};
  if(window.IntersectionObserver){
    const io=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      io.disconnect();
      show();
    },{rootMargin:'160px'});
    io.observe(root);
  }
}
const schoolCache=new Map();
function fetchTimeout(ms){try{if(typeof AbortSignal!=='undefined'&&AbortSignal.timeout)return AbortSignal.timeout(ms);}catch(e){}return undefined;}
async function schoolsNear(lat,lng){
  const MF=window.LegacyMapFeatures;if(!MF)return null;
  const key=(+lat).toFixed(3)+','+(+lng).toFixed(3);
  if(schoolCache.has(key))return schoolCache.get(key);
  try{
    const nr=await fetch(MF.ncesUrl(lat,lng,3),{headers:{Accept:'application/json'},signal:fetchTimeout(8000)});
    if(nr.ok){
      const list=MF.parseNces(await nr.json(),{lat:+lat,lng:+lng},5);
      if(list.length){schoolCache.set(key,list);return list;}
    }
  }catch(e){}
  const body=MF.overpassBody(lat,lng,2500);if(!body)return null;
  const urls=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'];
  for(let i=0;i<urls.length;i++){
    try{
      const r=await fetch(urls[i],{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8',Accept:'application/json'},body:'data='+encodeURIComponent(body),signal:fetchTimeout(8000)});
      if(!r.ok)continue;
      const list=MF.parseSchools(await r.json(),{lat:+lat,lng:+lng},5);
      schoolCache.set(key,list);
      return list;
    }catch(e){}
  }
  return null;
}
function clearSchoolLayer(host){
  if(host&&host.__lofSchools){try{host.removeLayer(host.__lofSchools);}catch(e){}host.__lofSchools=null;}
}
function plotSchools(host,list){
  clearSchoolLayer(host);
  if(!host||!window.L||!list||!list.length)return;
  const g=L.layerGroup();
  list.forEach(s=>{
    const m=L.circleMarker([s.lat,s.lng],{radius:6,color:'#1d4ed8',weight:2,fillColor:'#bfdbfe',fillOpacity:.95});
    m.bindTooltip(esc(s.name)+' · '+esc(LegacyMapFeatures.formatMiles(s.meters)),{direction:'top',opacity:.95});
    g.addLayer(m);
  });
  g.addTo(host);host.__lofSchools=g;
}
async function fillSchools(root){
  if(!root||root.dataset.schoolsLoaded)return;
  root.dataset.schoolsLoaded='1';
  const lat=+root.dataset.lat,lng=+root.dataset.lng;
  if(!isFinite(lat)||!isFinite(lng))return;
  const list=await schoolsNear(lat,lng);
  if(!root.isConnected||!list||!list.length)return;
  const ul=root.querySelector('[data-schools]'),h=root.querySelector('[data-schoolh]');
  if(h)h.hidden=false;
  if(ul){
    ul.hidden=false;
    ul.innerHTML=list.map(s=>`<li><span><b>${esc(s.name)}</b>${s.public?` <i class="lof-sch-pub">${esc(tr('map.public'))}</i>`:''}</span><span>${esc(LegacyMapFeatures.formatMiles(s.meters))}</span></li>`).join('');
  }
  if(map)plotSchools(map,list);
}
function mountAllNear(scope){(scope||document).querySelectorAll('.lof-near').forEach(fillSchools);(scope||document).querySelectorAll('[data-street]').forEach(mountStreet);}
const geoCache=new Map();
let geoNext=0,driveLock=false;
const driveTimer=new WeakMap();
async function readJson(url){
  const r=await fetch(url,{headers:{Accept:'application/json'},signal:fetchTimeout(8000)});
  if(!r.ok)return null;
  return r.json();
}
async function geocodePlace(q){
  const MF=window.LegacyMapFeatures;if(!MF)return null;
  const k=q.toLowerCase();
  if(geoCache.has(k))return geoCache.get(k);
  for(let attempt=0;attempt<2;attempt++){
    const wait=geoNext-Date.now();
    if(wait>0)await new Promise(r=>setTimeout(r,wait));
    geoNext=Date.now()+1100;
    try{
      const place=MF.parseNominatim(await readJson(MF.nominatimUrl(q,S.lang==='es'?'es':'en')));
      if(place){geoCache.set(k,place);return place;}
    }catch(e){}
  }
  return null;
}
function startDrive(f){
  if(!f)return;
  const prev=driveTimer.get(f);if(prev)clearTimeout(prev);
  driveTimer.set(f,setTimeout(()=>runDrive(f),700));
}
async function runDrive(f){
  const out=f.querySelector('[data-driveout]');
  const root=f.closest('.lof-near');
  const q=String((f.elements.place&&f.elements.place.value)||'').trim();
  if(!root)return;
  if(q.length<2){if(out)out.textContent=tr('map.driveNeed');return;}
  if(driveLock)return;
  driveLock=true;
  if(out)out.textContent='…';
  try{
    const place=await geocodePlace(q);
    let route=null;
    if(place&&window.LegacyMapFeatures){
      const url=LegacyMapFeatures.osrmUrl(place,{lat:+root.dataset.lat,lng:+root.dataset.lng});
      try{route=LegacyMapFeatures.parseOsrm(await readJson(url));}catch(e){route=null;}
      if(!route){try{route=LegacyMapFeatures.parseOsrm(await readJson(url));}catch(e){route=null;}}
    }
    if(!f.isConnected)return;
    if(!place||!route){if(out)out.textContent=tr('map.driveFail');return;}
    const parts=place.label.split(',').map(s=>s.trim()).filter(Boolean);
    const where=(parts.slice(0,2).join(', ')||place.label).slice(0,80);
    if(out)out.textContent=tr('map.approx')+' '+LegacyMapFeatures.formatDrive(route)+' · '+where;
  }catch(e){if(out&&f.isConnected)out.textContent=tr('map.driveFail');}
  finally{driveLock=false;}
}

/* ---- Mobile UX helpers (layout only) ---- */
const narrowMQ=window.matchMedia?matchMedia('(max-width: 960px)'):{matches:false};
const phoneMQ=window.matchMedia?matchMedia('(max-width: 640px)'):{matches:false};
let MAPOPEN=false;
const AREA={client:null,investor:null};
const HOLD={client:null,investor:null};
// Full-screen Mapa view + Favoritas view (UI only): remembered map position, open pin popup and favorites layout.
let MAPPOP='',MAPVIEW=null,MAPRO=null,MAPFILT=false;
let FAVMODE=(()=>{try{const v=localStorage.getItem('lof-fav-view');return ['list','g2','g1'].indexOf(v)>=0?v:'g2';}catch(e){return 'g2';}})();
// Smaller Google photo size for card thumbnails on phones (detail gallery keeps the full size).
const cardImg=u=>{const v=String(u||'');if(!phoneMQ.matches||!/googleusercontent\.com\/d\//.test(v))return v;return v.replace(/=w\d+(-h\d+)?$/,'=w800');};
const CONTACT_TEL='+14053384124',CONTACT_SHOW='(405) 338-4124';
function galleryHtml(ph,alt){
  const multi=ph.length>1;
  return `<div class="lof-gal" data-gal="1"><div class="lof-gal-track" tabindex="0" aria-label="${esc(tr('share.gallery'))}">${ph.map((p,i)=>`<img src="${esc(p)}" alt="${alt}" referrerpolicy="no-referrer" ${i===0?'fetchpriority="high"':'loading="lazy"'} onerror="window.imgFallback&&window.imgFallback(this)">`).join('')}</div>
   ${multi?`<button type="button" class="lof-gal-btn prev" data-galstep="-1" aria-label="‹">‹</button><button type="button" class="lof-gal-btn next" data-galstep="1" aria-label="›">›</button>`:''}<span class="lof-gal-count">📷 <b>1</b> / ${ph.length}</span></div>`;
}
function factChips(l){
  const c=[];
  if(!limited()){
    if(l.beds!=null&&l.beds!=='')c.push(`🛏️ ${esc(l.beds)} ${tr('bdShort')}`);
    if(l.baths!=null&&l.baths!=='')c.push(`🛁 ${esc(l.baths)} ${tr('baShort')}`);
    if(l.sqft)c.push(`📐 ${(+l.sqft).toLocaleString()} ${tr('sqftUnit')}`);
  }
  if(l.city)c.push(`📍 ${esc(l.city)}`);
  return `<div class="lof-facts">${badge(l.status)}${c.map(x=>`<span class="lof-fact">${x}</span>`).join('')}</div>`;
}
function contactBar(l){
  const es=S.lang==='es';
  return `<div class="lof-contact-bar"><button type="button" class="btn-card primary" data-contact="${esc(l.id)}">📞 ${es?'Contactar':'Contact'}</button>${!S.user?`<button type="button" class="btn-card" data-register="1">${es?'Crear cuenta':'Create account'}</button>`:''}</div>`;
}
function openContactSheet(id,customMsg){
  const l=id?S.listing(id):null,es=S.lang==='es';
  const where=l?(()=>{const d=document.createElement('textarea');d.innerHTML=partialAddr(l);return d.value;})():'';
  const msg=customMsg||((es?'Hola, me interesa la casa en ':'Hi, I am interested in the home on ')+where+(l?' '+propertyShareUrl(l.id):''));
  const old=document.querySelector('.lof-sheet-bg');if(old)old.remove();
  const bg=document.createElement('div');bg.className='lof-sheet-bg';
  bg.innerHTML=`<div class="lof-sheet" role="dialog" aria-modal="true" aria-label="${es?'Contactar':'Contact'}"><h3>${es?'¿Cómo quieres contactarnos?':'How would you like to reach us?'}</h3>
   <a class="btn-card primary" href="tel:${CONTACT_TEL}">📞 ${es?'Llamar':'Call'} ${CONTACT_SHOW}</a>
   <a class="btn-card" href="sms:${CONTACT_TEL}?&body=${encodeURIComponent(msg)}">💬 ${es?'Mandar mensaje de texto':'Send a text message'}</a>
   <button type="button" class="btn-card" data-sheetclose="1">${es?'Cancelar':'Cancel'}</button></div>`;
  bg.onclick=e=>{if(e.target===bg||e.target.closest('[data-sheetclose]'))bg.remove();};
  document.body.appendChild(bg);
}
// ---- Offer / appointment popups (UI only: same S.submitOffer / S.requestShowing calls and data shapes as before) ----
const POP_TX={
  en:{offer:'Make an Offer',appt:'Request an Appointment',offerSub:'Tell us what you would like to offer. Your agent and our team review every offer.',apptSub:'Pick a day and time to see the home. We will confirm by phone or message.',
    allAsk:'Offer the full asking price, down and monthly',asking:'Asking',price:'Offer price',down:'Down payment',monthly:'Monthly payment',insp:'Do you plan to do inspections?',yes:'Yes',no:'No',closing:'Proposed closing date (optional)',notes:'Notes (optional)',
    date:'Preferred date',time:'Preferred time',alt:'Other times that work (optional)',altNone:'Only that time',altAM:'Mornings (9 AM–12 PM)',altPM:'Afternoons (12–5 PM)',altEve:'Evenings (5–7 PM)',altAny:'Any time that day',phone:'Phone to confirm',contactAs:'We will contact',
    send:'Send offer',sendAppt:'Request appointment',cancel:'Cancel',close:'Close',sentOffer:'Offer sent!',sentOfferB:'We received your offer. You can follow it under My Offers.',sentAppt:'Appointment requested!',sentApptB:'We will confirm the day and time with you. Questions? Call',
    req:'Required',num:'Enter an amount greater than 0',downBig:'The down payment cannot be more than the offer price',pickInsp:'Choose Yes or No',past:'Pick today or a later date',closePast:'Pick a future date',
    needAcct:'You need a free account',needOffer:'Create a free account or log in to make an offer on this home. It takes about a minute.',needAppt:'Create a free account or log in to request an appointment to see this home.',create:'Create account',login:'Log in',call:'Or call us'},
  es:{offer:'Hacer una oferta',appt:'Solicitar una cita',offerSub:'Dinos cuánto quieres ofrecer. Tu agente y nuestro equipo revisan cada oferta.',apptSub:'Escoge el día y la hora para ver la casa. Te confirmamos por teléfono o mensaje.',
    allAsk:'Ofrecer todo lo que pide (precio, enganche y mensualidad)',asking:'Pide',price:'Precio ofrecido',down:'Enganche',monthly:'Mensualidad',insp:'¿Piensas hacer inspecciones?',yes:'Sí',no:'No',closing:'Fecha de cierre propuesta (opcional)',notes:'Notas (opcional)',
    date:'Fecha preferida',time:'Hora preferida',alt:'Otros horarios que te sirven (opcional)',altNone:'Solo a esa hora',altAM:'Mañanas (9 AM–12 PM)',altPM:'Tardes (12–5 PM)',altEve:'Noches (5–7 PM)',altAny:'Cualquier hora ese día',phone:'Teléfono para confirmar',contactAs:'Te contactaremos',
    send:'Enviar oferta',sendAppt:'Solicitar cita',cancel:'Cancelar',close:'Cerrar',sentOffer:'¡Oferta enviada!',sentOfferB:'Recibimos tu oferta. Puedes seguirla en Mis Ofertas.',sentAppt:'¡Cita solicitada!',sentApptB:'Te confirmamos el día y la hora. ¿Preguntas? Llama al',
    req:'Obligatorio',num:'Escribe una cantidad mayor a 0',downBig:'El enganche no puede ser mayor que el precio ofrecido',pickInsp:'Escoge Sí o No',past:'Escoge hoy o una fecha después',closePast:'Escoge una fecha futura',
    needAcct:'Necesitas una cuenta gratis',needOffer:'Crea tu cuenta gratis o entra para hacer una oferta en esta casa. Toma como un minuto.',needAppt:'Crea tu cuenta gratis o entra para solicitar una cita y ver esta casa.',create:'Crear cuenta',login:'Entrar',call:'O llámanos'}};
const px=k=>(POP_TX[S.lang==='es'?'es':'en'][k]||k);
function actionRow(l){
  if(window.LegacyTours&&LegacyTours.clientMode())return LegacyTours.clientActionRow(l);
  const parts=window.LegacyTours&&LegacyTours.offerSentParts?LegacyTours.offerSentParts(l):null;
  const note=parts?`<div class="tour-done offer-sent-note">${parts.note}</div>`:'';
  const next=parts?`<button type="button" class="btn-card" data-tgo="1">${parts.nextLabel}</button>`:'';
  const offer=`<button type="button" class="btn-card primary" data-offerpop="${esc(l.id)}">💰 ${px('offer')}</button>`;
  const appt=`<button type="button" class="btn-card" data-showpop="${esc(l.id)}">📅 ${px('appt')}</button>`;
  return `<div class="detail-actions">${note}<div class="lof-act-row">${next||offer}${appt}</div></div>`;
}
function chicagoToday(){try{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const g={};p.forEach(x=>g[x.type]=x.value);return `${g.year}-${g.month}-${g.day}`;}catch(e){return new Date().toISOString().slice(0,10);}}
function closePop(){const o=document.querySelector('.lof-pop-bg');if(o)o.remove();document.removeEventListener('keydown',popKey);}
function popKey(e){if(e.key==='Escape')closePop();}
function openPop(kind,inner){
  closePop();
  const bg=document.createElement('div');bg.className='lof-pop-bg';bg.dataset.pop=kind;
  bg.innerHTML=`<div class="lof-pop" role="dialog" aria-modal="true" aria-labelledby="lofPopT">${inner}</div>`;
  bg.addEventListener('click',e=>{if(e.target===bg||e.target.closest('[data-popclose]')){e.preventDefault();e.stopPropagation();closePop();}});
  document.addEventListener('keydown',popKey);document.body.appendChild(bg);
  setTimeout(()=>{const f=bg.querySelector('input:not([type=checkbox]):not([readonly]),select,button.primary');if(f)try{f.focus({preventScroll:true});}catch(_){}},60);
  return bg;
}
const popHead=(t,sub)=>`<div class="lof-pop-head"><h3 id="lofPopT">${t}</h3><button type="button" class="lof-pop-x" data-popclose="1" aria-label="${px('close')}">✕</button></div>${sub?`<p class="lof-pop-sub">${sub}</p>`:''}`;
const fld=(name,label,input)=>`<label class="lof-fld" data-f="${name}"><span>${label}</span>${input}<small class="lof-err" aria-live="polite"></small></label>`;
function popDone(bg,title,body){
  bg.querySelector('.lof-pop').innerHTML=`${popHead('✅ '+title,'')}<p class="lof-pop-sub">${body}</p><div class="lof-pop-foot"><button type="button" class="btn-card primary" data-popdone="1">${px('close')}</button></div>`;
  const b=bg.querySelector('[data-popdone]');b.onclick=()=>{closePop();const d=document.querySelector('.modal-backdrop');if(d)d.remove();render();};try{b.focus();}catch(_){}
}
function popErr(f,name,msg){const w=f.querySelector(`[data-f="${name}"]`);if(!w)return;w.classList.toggle('bad',!!msg);w.querySelector('.lof-err').textContent=msg||'';}
function openAuthPop(kind){
  if(S.user){const es=S.lang==='es';openPop('auth',`${popHead('⏳ '+(es?'Cuenta pendiente':'Account pending'),es?'Tu cuenta está pendiente de aprobación. Te avisaremos cuando esté aprobada.':'Your account is pending approval. We will let you know once it is approved.')}<div class="lof-pop-foot lof-pop-stack"><a class="btn-card primary lof-pop-call" href="tel:${CONTACT_TEL}">📞 ${px('call')} ${CONTACT_SHOW}</a><button type="button" class="btn-card" data-popclose="1">${px('close')}</button></div>`);return;}
  const bg=openPop('auth',`${popHead('🔒 '+px('needAcct'),kind==='offer'?px('needOffer'):px('needAppt'))}
    <div class="lof-pop-foot lof-pop-stack"><button type="button" class="btn-card primary" data-popreg="1">${px('create')}</button><button type="button" class="btn-card" data-poplogin="1">${px('login')}</button>
    <a class="lof-pop-call" href="tel:${CONTACT_TEL}">📞 ${px('call')} ${CONTACT_SHOW}</a></div>`);
  const to=(sel)=>{closePop();const d=document.querySelector('.modal-backdrop');if(d)d.remove();go('auth',sel);};
  bg.querySelector('[data-popreg]').onclick=()=>to('#regF [name="name"]');
  bg.querySelector('[data-poplogin]').onclick=()=>to('#loginF [name="email"]');
}
function openOfferPop(id,tourId){
  const l=S.listing(id);if(!l)return;
  if(limited())return openAuthPop('offer');
  const d=v=>Math.round((+v||0)/100),hint=v=>v?`<em>${px('asking')}: ${S.money(v)}</em>`:'';
  const money=(n,v)=>`<div class="lof-money"><b>$</b><input name="${n}" type="number" inputmode="decimal" min="0" step="1" autocomplete="off"></div>${hint(v)}`;
  const bg=openPop('offer',`${popHead('💰 '+px('offer'),`<b>${title(l)}</b> ${mapsBtn(l,true)}<br>${px('offerSub')}`)}
   <form id="offerPopF" novalidate>
    <label class="lof-check"><input type="checkbox" id="popAllAsk"> ${px('allAsk')}</label>
    ${fld('offerPrice',px('price'),money('offerPrice',l.askingPrice))}
    <div class="lof-two">${fld('downPayment',px('down'),money('downPayment',l.downPayment))}${fld('monthlyPayment',px('monthly'),money('monthlyPayment',l.monthlyPayment))}</div>
    ${fld('inspections',px('insp'),`<div class="lof-seg"><label><input type="radio" name="inspections" value="YES"><span>${px('yes')}</span></label><label><input type="radio" name="inspections" value="NO"><span>${px('no')}</span></label></div>`)}
    ${fld('closingDate',px('closing'),`<input name="closingDate" type="date" min="${chicagoToday()}">`)}
    ${fld('notes',px('notes'),`<textarea name="notes" rows="3" maxlength="1000"></textarea>`)}
    <div class="lof-pop-foot"><button type="button" class="btn-card" data-popclose="1">${px('cancel')}</button><button class="btn-card primary">${px('send')}</button></div>
   </form>`);
  const f=bg.querySelector('#offerPopF'),aa=bg.querySelector('#popAllAsk');
  aa.onchange=()=>{const v={offerPrice:l.askingPrice,downPayment:l.downPayment,monthlyPayment:l.monthlyPayment};Object.keys(v).forEach(k=>{const i=f.elements[k];if(aa.checked){i.value=d(v[k]);i.readOnly=true;popErr(f,k,'');}else i.readOnly=false;});};
  f.onsubmit=e=>{e.preventDefault();const v=fd(f);let ok=true;const bad=(k,m)=>{popErr(f,k,m);if(m&&ok){ok=false;const el=f.elements[k];try{(el.length?el[0]:el).focus();}catch(_){}}};
    ['offerPrice','downPayment','monthlyPayment','inspections','closingDate'].forEach(k=>popErr(f,k,''));
    if(!(+v.offerPrice>0))bad('offerPrice',v.offerPrice===''?px('req'):px('num'));
    if(v.downPayment===''||!(+v.downPayment>=0))bad('downPayment',px('req'));else if(+v.offerPrice>0&&+v.downPayment>+v.offerPrice)bad('downPayment',px('downBig'));
    if(v.monthlyPayment===''||!(+v.monthlyPayment>=0))bad('monthlyPayment',px('req'));
    if(!v.inspections)bad('inspections',px('pickInsp'));
    if(v.closingDate&&v.closingDate<chicagoToday())bad('closingDate',px('closePast'));
    if(!ok)return;
    const parts=[];if(aa.checked)parts.push(tr('allAskingNote'));if(String(v.notes||'').trim())parts.push(String(v.notes).trim());
    if(v.closingDate)parts.push(`${S.lang==='es'?'Cierre propuesto':'Proposed closing'}: ${v.closingDate}`);
    try{S.submitOffer({listingId:id,tourId:tourId||null,offerPrice:v.offerPrice,downPayment:v.downPayment,monthlyPayment:v.monthlyPayment,inspections:v.inspections,notes:parts.join(' - ')});}
    catch(err){return bad('notes',err.message||String(err));}
    popDone(bg,px('sentOffer'),px('sentOfferB'));};
}
function openApptPop(id){
  const l=S.listing(id);if(!l)return;
  if(limited())return openAuthPop('appt');
  const slots=[];for(let h=9;h<=19;h++)for(const m of ['00','30']){if(h===19&&m==='30')continue;const hh=h%12||12;slots.push([`${String(h).padStart(2,'0')}:${m}`,`${hh}:${m} ${h>=12?'PM':'AM'}`]);}
  const u=S.user||{},hasPhone=String(u.phone||'').trim();
  const bg=openPop('appt',`${popHead('📅 '+px('appt'),`<b>${title(l)}</b> ${mapsBtn(l,true)}<br>${px('apptSub')}`)}
   <form id="apptPopF" novalidate>
    <div class="lof-two">${fld('date',px('date'),`<input name="date" type="date" min="${chicagoToday()}">`)}${fld('time',px('time'),`<select name="time"><option value="">—</option>${slots.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>`)}</div>
    ${fld('alt',px('alt'),`<select name="alt"><option value="">${px('altNone')}</option><option value="altAM">${px('altAM')}</option><option value="altPM">${px('altPM')}</option><option value="altEve">${px('altEve')}</option><option value="altAny">${px('altAny')}</option></select>`)}
    ${hasPhone?`<p class="lof-pop-me">👤 ${px('contactAs')}: <b>${esc(u.name||'')}</b> · ${esc(hasPhone)}</p>`:fld('phone',px('phone'),`<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20">`)}
    ${fld('notes',px('notes'),`<textarea name="notes" rows="3" maxlength="1000"></textarea>`)}
    <div class="lof-pop-foot"><button type="button" class="btn-card" data-popclose="1">${px('cancel')}</button><button class="btn-card primary">${px('sendAppt')}</button></div>
   </form>`);
  const f=bg.querySelector('#apptPopF');
  f.onsubmit=e=>{e.preventDefault();const v=fd(f);let ok=true;const bad=(k,m)=>{popErr(f,k,m);if(m&&ok){ok=false;try{f.elements[k].focus();}catch(_){}}};
    ['date','time','phone'].forEach(k=>popErr(f,k,''));
    if(!v.date)bad('date',px('req'));else if(v.date<chicagoToday())bad('date',px('past'));
    if(!v.time)bad('time',px('req'));
    if(!hasPhone&&String(v.phone||'').replace(/\D/g,'').length<10)bad('phone',px('req'));
    if(!ok)return;
    const parts=[];if(String(v.notes||'').trim())parts.push(String(v.notes).trim());
    if(v.alt)parts.push(`${S.lang==='es'?'También puede':'Also available'}: ${px(v.alt)}`);
    if(!hasPhone&&v.phone)parts.push(`Tel: ${String(v.phone).trim()}`);
    try{S.requestShowing({listingId:id,preferredAt:`${v.date}T${v.time}`,notes:parts.join(' - ')});}
    catch(err){return bad('notes',err.message||String(err));}
    popDone(bg,px('sentAppt'),`${px('sentApptB')} <a href="tel:${CONTACT_TEL}">${CONTACT_SHOW}</a>.`);};
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-offerpop],[data-showpop]');if(!t)return;e.preventDefault();e.stopPropagation();
  if(t.dataset.offerpop)return openOfferPop(t.dataset.offerpop,t.dataset.tofferfor||null);return openApptPop(t.dataset.showpop);});
function galStep(g,dir){const t=g&&g.querySelector('.lof-gal-track');if(t)t.scrollBy({left:dir*t.clientWidth,behavior:'smooth'});}
function galSync(t){const g=t.closest('.lof-gal');if(!g)return;const n=t.children.length,i=Math.min(n-1,Math.max(0,Math.round(t.scrollLeft/Math.max(1,t.clientWidth))));const b=g.querySelector('.lof-gal-count b');if(b)b.textContent=String(i+1);}
function scrollToResults(){const el=document.querySelector('.cards-toolbar');if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}
(function(){
  if(window.__lofMobileInit)return;window.__lofMobileInit=true;
  document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('lof-gal-track'))galSync(t);},true);
  document.addEventListener('click',e=>{
    const t=e.target.closest&&e.target.closest('[data-contact],[data-galstep],.drawer-panel [data-register],.drawer-panel [data-login]');if(!t)return;
    if(t.dataset.galstep){e.preventDefault();e.stopPropagation();return galStep(t.closest('.lof-gal'),+t.dataset.galstep);}
    if(t.dataset.contact){e.preventDefault();e.stopPropagation();return openContactSheet(t.dataset.contact);}
    const m=t.closest('.modal-backdrop');if(m)m.remove();e.preventDefault();
    return t.dataset.register?go('auth','#regF [name="name"]'):go('auth','#loginF [name="email"]');
  });
  // Swipe a card photo left/right on touch screens (same as tapping ‹ ›).
  let sx=null,sy=0,sid=null;
  document.addEventListener('touchstart',e=>{const m=e.target.closest&&e.target.closest('.card-media');if(!m||e.touches.length!==1){sx=null;return;}const b=m.querySelector('[data-next]');sid=b?b.dataset.next:null;sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:true});
  document.addEventListener('touchend',e=>{if(sx==null||!sid)return;const p=e.changedTouches[0],dx=p.clientX-sx,dy=p.clientY-sy;sx=null;if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy)*1.5)return;const b=document.querySelector(dx<0?`[data-next="${sid}"]`:`[data-prev="${sid}"]`);if(b)b.click();},{passive:true});
  const re=()=>{if(S.data&&tab==='inventory')render();};
  if(narrowMQ.addEventListener)narrowMQ.addEventListener('change',re);else if(narrowMQ.addListener)narrowMQ.addListener(re);
})();
function tabBar(){
  if(tab==='inventory'&&!S.user&&shareId()&&!resetQueryActive()&&S.listing(shareId()))return '';
  const es=S.lang==='es',mUnread=chatUnreadN();
  const agentDash=!!(S.user&&window.LegacyTours&&LegacyTours.agentDashVisible&&LegacyTours.agentDashVisible());
  const sellerDash=!agentDash&&!!(S.user&&(window.LegacyTours&&LegacyTours.sellerDashVisible&&LegacyTours.sellerDashVisible()&&!S.isAdmin()));
  const act=k=>k==='panel'?(tab==='agenthome'||tab==='sellerhome'):k==='home'?(tab==='inventory'&&!MAPOPEN):k==='map'?(tab==='map'||(tab==='inventory'&&MAPOPEN)):k==='favs'?tab==='favorites':k==='msgs'?msgOpen:k==='acct'?(tab==='dashboard'||tab==='auth'||tab==='myagent'):false;
  const it=[['home','🏠',es?'Casas':'Homes'],['map','🗺️',es?'Mapa':'Map'],(agentDash||sellerDash)?['panel','📊',es?'Panel':'Dashboard']:['favs','❤️',es?'Favoritas':'Favorites'],['msgs','💬',es?'Mensajes':'Messages'],['acct','👤',S.user?(es?'Cuenta':'Account'):(es?'Entrar':'Sign in')]];
  return `<nav class="tab-bar show-phone" aria-label="${es?'Navegación':'Navigation'}">${it.map(([k,i,t])=>`<button type="button" data-tabbar="${k}" class="${act(k)?'active':''}"${act(k)?' aria-current="page"':''}><span class="tb-i" aria-hidden="true">${i}</span><span class="tb-l">${esc(t)}</span>${k==='msgs'&&mUnread?`<span class="tb-badge">${mUnread>9?'9+':mUnread}</span>`:''}</button>`).join('')}</nav>`;
}
function tabBarGo(k){
  menuOpen=false;
  if(k==='home'){MAPOPEN=false;if(msgOpen)msgOpen=false;if(tab!=='inventory')go('inventory');else render();window.scrollTo({top:0,behavior:'smooth'});return;}
  if(k==='map'){MAPOPEN=false;msgOpen=false;return go('map');}
  if(!S.user)return go('auth','#loginF [name="email"]');
  if(k==='msgs'){if(S.msgEnabled&&S.msgEnabled()){msgOpen=!msgOpen;if(msgOpen){alertOpen=false;msgNew=false;if(msgPeer)S.markThreadRead(msgPeer);}return render();}return go('dashboard');}
  if(k==='favs'){msgOpen=false;window.scrollTo(0,0);return go('favorites');}
  if(k==='panel'){msgOpen=false;window.scrollTo(0,0);return go(window.LegacyTours&&LegacyTours.agentDashVisible&&LegacyTours.agentDashVisible()?'agenthome':'sellerhome');}
  if(k==='acct'){msgOpen=false;return go('dashboard');}
}
function modal(html){const m=document.createElement('div');m.className='modal-backdrop';m.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9999';
  m.style.justifyContent='flex-end';m.innerHTML=`<div class="drawer-panel"><button class="close nav-pill" style="float:right">✕</button>${html}</div>`;
  m.onclick=e=>{if(e.target===m||e.target.classList.contains('close'))m.remove();};document.body.appendChild(m);return m;}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-opendoc]');if(!a)return;e.preventDefault();S.openDocument(a.dataset.opendoc).catch(err=>alert(err.message||String(err)));});
const wrap=fn=>async e=>{e&&e.preventDefault&&e.preventDefault();try{await fn(e);}catch(err){alert(err.message);}};
const fd=f=>Object.fromEntries(new FormData(f));

function openForgotModal(prefillEmail=''){
  const loginEmailInput=$('#loginF [name="email"]');
  const initialEmail=prefillEmail||(loginEmailInput?loginEmailInput.value:'');
  const m=modal(`<h2>${tr('forgotModalTitle')}</h2>
    <p style="font-size:14px;color:#475569;margin-bottom:12px">${tr('forgotModalDesc')}</p>
    <form id="forgotSendF" style="display:grid;gap:10px">
      <input name="email" type="email" placeholder="${tr('email')}" value="${esc(initialEmail)}" required>
      <button type="submit" style="padding:10px 14px;font-weight:600">${tr('forgotSendBtn')}</button>
    </form>
    <form id="forgotModalF" style="display:none;gap:10px;margin-top:12px">
      <p style="font-size:13px;color:#475569">${tr('forgotCodeSent')}</p>
      <input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="${tr('evCode')}" required>
      <input name="pw" type="password" placeholder="${tr('newPw')}" minlength="8" required>
      <input name="pw2" type="password" placeholder="${tr('forgotConfirmPw')}" minlength="8" required>
      <button type="submit" style="padding:10px 14px;font-weight:600">${tr('forgotSubmitBtn')}</button>
    </form>`);
  const fs=m.querySelector('#forgotSendF'),f=m.querySelector('#forgotModalF');let email='';
  fs.onsubmit=wrap(async()=>{email=fd(fs).email;await S.forgotPassword(email);f.style.display='grid';fs.querySelector('button').textContent=tr('evResend');});
  f.onsubmit=wrap(async()=>{
    const v=fd(f);
    if(String(v.pw||'').trim()!==String(v.pw2||'').trim())throw new Error(tr('pwMismatch'));
    const u=await S.resetPassword(email,v.code,v.pw);
    m.remove();
    alert(tr('pwUpdatedAlert'));
    go(u&&u.role==='ADMIN'?'admin':'dashboard');
  });
}

function openAdminResetModal(userId){
  const u=S.data.users.find(x=>x.id===userId);
  if(!u)return;
  const resetUrl=`${(window.LegacyNative&&window.LegacyNative.isNative)?window.LegacyNative.origin+'/':location.origin+location.pathname}?reset=${encodeURIComponent(u.email)}#auth`;
  const m=modal(`<h2>${tr('colResetPw')}: ${esc(u.name)}</h2>
    <p style="font-size:14px;color:#475569">${esc(u.email)}</p>
    <form id="adminResetF" style="display:grid;gap:10px;margin-top:10px">
      <input name="pw" type="text" placeholder="${tr('newPw')}" value="LegacyClient2026" minlength="8" required>
      <button type="submit">${tr('save')}</button>
    </form>
    <div style="margin-top:14px;padding:10px;background:#f8fafc;border-radius:8px;font-size:12px">
      <b>${tr('selfServiceReset')}</b><br>
      <input type="text" readonly value="${esc(resetUrl)}" style="width:100%;margin-top:4px;font-size:12px" onclick="this.select()">
    </div>`);
  const f=m.querySelector('#adminResetF');
  f.onsubmit=wrap(async()=>{
    const v=fd(f);
    await S.adminResetPassword(userId,v.pw);
    m.remove();
    alert(tr('pwResetAlert'));
  });
}

const INTERESTS=['NOT_INTERESTED','SOMEWHAT','INTERESTED','VERY_INTERESTED','READY_TO_OFFER'];
const PRICE_OPINIONS=['LOW','FAIR','HIGH'];
function portalReady(){return !!(S.user&&S.caps&&S.caps.ready);}
function formatInstant(iso){
  const d=new Date(iso);
  if(!iso||isNaN(d.getTime()))return '—';
  try{return new Intl.DateTimeFormat(S.lang==='es'?'es-US':'en-US',{timeZone:'America/Chicago',dateStyle:'medium',timeStyle:'short'}).format(d);}catch(e){return d.toLocaleString();}
}
function formatCtDate(iso){
  const d=new Date(iso);
  if(!iso||isNaN(d.getTime()))return '—';
  try{return new Intl.DateTimeFormat(S.lang==='es'?'es-US':'en-US',{timeZone:'America/Chicago',dateStyle:'medium'}).format(d);}catch(e){return d.toLocaleDateString();}
}
function formatCtTime(iso){
  const d=new Date(iso);
  if(!iso||isNaN(d.getTime()))return '—';
  try{return new Intl.DateTimeFormat(S.lang==='es'?'es-US':'en-US',{timeZone:'America/Chicago',timeStyle:'short'}).format(d);}catch(e){return d.toLocaleTimeString();}
}
function durationText(mins){
  if(mins==null||mins==='')return '—';
  const n=Math.max(0,Math.round(Number(mins)));
  if(!isFinite(n))return '—';
  const h=Math.floor(n/60),m=n%60;
  if(h<=0)return S.t('activity.minutes',{count:n});
  return S.t('activity.hours',{hours:h,minutes:m});
}
function streetCity(street,city){
  const clean=String(street||'').replace(/^\s*\d+[A-Za-z\-]*\s+/,'').replace(/^\s*\d+[A-Za-z\-]*\s+/,'').trim();
  return [clean,String(city||'').trim()].filter(Boolean).join(', ');
}
function alertPlace(a){return esc(streetCity(a&&a.street,a&&a.city)||tr('alerts.home'));}
function showingPlace(sh){
  const l=S.listing(sh.listingId);
  if(l&&S.user&&(S.isAdmin()||S.isAgent()))return title(l);
  return esc(streetCity(sh.street,sh.city)||tr('alerts.home'));
}
function interestLabel(key){return tr('feedback.interest.'+key);}
function priceLabel(key){return tr('feedback.price.'+key);}
function readGeo(){
  return new Promise(resolve=>{
    if(!navigator.geolocation)return resolve(null);
    let done=false;
    const finish=v=>{if(done)return;done=true;resolve(v);};
    const timer=setTimeout(()=>finish(null),9000);
    navigator.geolocation.getCurrentPosition(
      p=>{clearTimeout(timer);finish({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy});},
      ()=>{clearTimeout(timer);finish(null);},
      {enableHighAccuracy:true,timeout:8000,maximumAge:0}
    );
  });
}
/* v40 (badges explained): every badge = the same list. Groups Mensajes / Citas / Ofertas / Cierres + home alerts.
   legacytest notices never count for real accounts; Admin can look at them behind the "Pruebas" filter. */
let NF_FILTER='ALL';
const NF_G=[['MSG','✉️','Mensajes','Messages'],['SHOW','📅','Citas','Showings'],['OFFER','💰','Ofertas','Offers'],['CLOSE','🏁','Cierres','Closings']];
const nfL=(es,en)=>S.lang==='es'?es:en;
function nfState(){
  const n=S.notif;if(!n||!Array.isArray(n.items))return null;
  const tv=!!n.testViewer,vis=n.items.filter(i=>!i.test||tv),test=tv?[]:n.items.filter(i=>i.test);
  const c={MSG:0,SHOW:0,OFFER:0,CLOSE:0};Object.keys(c).forEach(k=>c[k]=(n.counts&&n.counts[k])|0);
  const tc={MSG:0,SHOW:0,OFFER:0,CLOSE:0};Object.keys(tc).forEach(k=>tc[k]=(n.testCounts&&n.testCounts[k])|0);
  return {vis,test,c,tc,total:c.MSG+c.SHOW+c.OFFER+c.CLOSE,testTotal:tc.MSG+tc.SHOW+tc.OFFER+tc.CLOSE};
}
function alertsUnreadN(){return (S.alerts||[]).filter(a=>!a.readAt).length+(S.digests||[]).filter(d=>!d.readAt).length;}
function badgeTotal(){const s=nfState();return s?s.total+alertsUnreadN():alertsUnreadN()+(S.msgUnread|0);}
function chatUnreadN(){const s=nfState();return s?s.c.MSG:(S.msgUnread|0);}
function nfMenuBlock(){
  const s=nfState(),a=alertsUnreadN();if(!S.user||(!s&&!a))return '';
  const chips=(s?NF_G.filter(([k])=>s.c[k]).map(([k,i,es,en])=>`<button type="button" class="nf-chip" data-nfopen="${k}">${i} ${nfL(es,en)} <b>${s.c[k]}</b></button>`):[]).concat(a?[`<button type="button" class="nf-chip" data-nfopen="ALERT">🏠 ${nfL('Casas','Homes')} <b>${a}</b></button>`]:[]);
  const tot=badgeTotal();
  return `<div class="nf-menu"><button type="button" class="nav-pill nf-menu-main" data-nfopen="ALL" role="menuitem">🔔 ${nfL('Notificaciones','Notifications')}${tot?` <b class="nf-n">${tot}</b>`:''}</button>${chips.length?`<div class="nf-chips">${chips.join('')}</div>`:`<p class="nf-none">${nfL('Todo leído ✅','All caught up ✅')}</p>`}</div>`;
}
function nfWhen(at){const t=Date.parse(at||'');return t?new Date(t).toLocaleString(S.lang==='es'?'es-US':'en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';}
function nfAct(i,attrs,icon,label){return `<button type="button" class="nav-pill primary" data-nfread="${esc(i.id)}" ${attrs}>${icon} ${label}</button>`;}
function nfLink(i){
  const lid=i.listingId&&S.listing&&S.listing(i.listingId)?i.listingId:'';
  const home=lid?`<button type="button" class="nav-pill" data-nfread="${esc(i.id)}" data-open="${esc(lid)}">🏠 ${nfL('Ver casa','See home')}</button>`:'';
  const oid=String(i.offerId||'').trim();
  const tid=String(i.tourId||i.showingId||'').trim();
  const listId=String(i.listingId||'').trim();
  let main='';
  if(i.group==='MSG'&&i.peerId)main=`<button type="button" class="nav-pill primary" data-nfread="${esc(i.id)}" data-nfchat="${esc(i.peerId)}" data-nfname="${esc(i.peerName||'')}">💬 ${nfL('Abrir chat','Open chat')}</button>`;
  else if(i.group==='SHOW'){
    if(oid)main=nfAct(i,`data-nfdeal="${esc(oid)}"`, '📅', nfL('Ver cita','See showing'));
    else if(tid)main=nfAct(i,`data-nftour="${esc(tid)}"`, '📅', nfL('Ver cita','See showing'));
    else if(listId)main=nfAct(i,`data-nflisting="${esc(listId)}"`, '📅', nfL('Ver cita','See showing'));
    else main=`<button type="button" class="nav-pill primary" data-nfread="${esc(i.id)}" data-nfgo="tours">📅 ${nfL('Ver citas','See showings')}</button>`;
  }
  else if(i.group==='OFFER'||i.group==='CLOSE'){
    const icon=i.group==='CLOSE'?'🏁':'💰';
    const label=nfL('Ver oferta','See offer');
    if(oid)main=nfAct(i,`data-nfdeal="${esc(oid)}"`, icon, label);
    else if(listId)main=nfAct(i,`data-nflisting="${esc(listId)}"`, icon, label);
    else {const t=S.isAdmin()?'admin':(window.LegacyTours&&LegacyTours.agentDashVisible&&LegacyTours.agentDashVisible())?'agenthome':(window.LegacyTours&&LegacyTours.sellerDashVisible&&LegacyTours.sellerDashVisible())?'sellerhome':'dashboard';main=`<button type="button" class="nav-pill primary" data-nfread="${esc(i.id)}" data-nfgo="${t}">${icon} ${label}</button>`;}
  }
  return `<div class="nf-acts">${main}${home}<button type="button" class="nav-pill" data-nfread="${esc(i.id)}" data-nfonly="1">✓ ${nfL('Leído','Read')}</button></div>`;
}
function nfItem(i){
  const g=NF_G.find(x=>x[0]===i.group)||NF_G[0];
  const title=i.place||i.peerName||nfL(g[2],g[3]);
  return `<article class="alert-item is-unread nf-item${i.test?' nf-test':''}"><div class="alert-place">${g[1]} ${esc(title)}${i.test?` <span class="nf-tag">🧪 ${nfL('prueba','test')}</span>`:''}</div><div class="alert-meta">${esc(nfL(g[2],g[3]))} · ${esc(nfWhen(i.at))}${i.peerName&&i.place?' · '+esc(i.peerName):''}</div>${i.text?`<p class="nf-text">${esc(i.text)}</p>`:''}${nfLink(i)}</article>`;
}
function nfSection(){
  const s=nfState();if(!s)return '';
  const f=NF_FILTER,isAdm=S.isAdmin&&S.isAdmin();
  const tabs=[['ALL','🔔',nfL('Todo','All'),s.total+alertsUnreadN()]].concat(NF_G.map(([k,i,es,en])=>[k,i,nfL(es,en),s.c[k]]),[['ALERT','🏠',nfL('Casas','Homes'),alertsUnreadN()]]);
  if(isAdm&&s.testTotal)tabs.push(['TEST','🧪',nfL('Pruebas','Tests'),s.testTotal]);
  const bar=`<div class="nf-tabs" role="tablist">${tabs.filter(t=>t[0]==='ALL'||t[0]==='TEST'||t[3]||t[0]===f).map(([k,i,l,n])=>`<button type="button" role="tab" aria-selected="${f===k}" class="nf-tab${f===k?' on':''}" data-nffilter="${k}">${i} ${l}${n?` <b>${n}</b>`:''}</button>`).join('')}</div>`;
  if(f==='ALERT')return bar; // home alerts are listed below by the existing alert list
  const src=f==='TEST'?s.test:s.vis.filter(i=>f==='ALL'||i.group===f);
  const groups=(f==='ALL'||f==='TEST'?NF_G:NF_G.filter(g=>g[0]===f)).map(([k,ic,es,en])=>{const list=src.filter(i=>i.group===k);if(!list.length)return '';const total=f==='TEST'?s.tc[k]:s.c[k];return `<h4 class="nf-h">${ic} ${nfL(es,en)} <span class="ad-count">${total}</span></h4>${list.map(nfItem).join('')}${total>list.length?`<p class="ops-meta">+${total-list.length} ${nfL('más antiguas','older')}</p>`:''}`;}).join('');
  const testNote=f==='TEST'?`<p class="ops-meta nf-note">🧪 ${nfL('Avisos de cuentas/casas legacytest. No cuentan en los números rojos.','Notices from legacytest accounts/homes. They are not in the red numbers.')}</p>`:(isAdm&&s.testTotal?`<p class="ops-meta nf-note">🧪 ${s.testTotal} ${nfL('avisos de prueba ocultos (no cuentan).','test notices hidden (not counted).')}</p>`:'');
  return `${bar}${testNote}${groups||(f==='ALL'?'':`<p class="alert-empty">${nfL('Nada pendiente aquí.','Nothing pending here.')}</p>`)}`;
}
document.addEventListener('click',async e=>{
  const t=e.target.closest&&e.target.closest('[data-nfopen],[data-nffilter],[data-nfread],[data-nfall],[data-nfdeal],[data-nftour],[data-nflisting]');if(!t)return;
  const d=t.dataset;
  if(d.nfopen){e.preventDefault();e.stopPropagation();NF_FILTER=d.nfopen;menuOpen=false;msgOpen=false;alertOpen=true;render();S.markAlertsRead&&S.markAlertsRead();const p=document.querySelector('.alert-panel');if(p)p.scrollTop=0;return;}
  if(d.nffilter){e.preventDefault();e.stopPropagation();NF_FILTER=d.nffilter;return render();}
  if(d.nfall){e.preventDefault();e.stopPropagation();await S.markNotifRead([],true);if(S.markAlertsRead)await S.markAlertsRead();render();return;}
  if(d.nfread)S.markNotifRead([d.nfread],false).then(()=>{if(alertOpen)render();else paintMsgBadge();});
  if(d.nfdeal){e.preventDefault();e.stopPropagation();alertOpen=false;return openOfferLink(d.nfdeal);}
  if(d.nftour){e.preventDefault();e.stopPropagation();alertOpen=false;return openTourLink(d.nftour);}
  if(d.nflisting){e.preventDefault();e.stopPropagation();alertOpen=false;return openListingLink(d.nflisting);}
  if(d.nfread){ // mark this one read, then follow its link (the normal handlers still run for data-open)
    if(d.nfonly){e.preventDefault();e.stopPropagation();return render();}
    if(d.nfchat){e.preventDefault();e.stopPropagation();alertOpen=false;window.LegacyUI.openChat(d.nfchat,d.nfname||'');return;}
    if(d.nfgo){e.preventDefault();e.stopPropagation();alertOpen=false;return go(d.nfgo);}
    alertOpen=false; // data-open → home detail (main handler)
  }
},true);
function bellHtml(){
  if(!portalReady())return '';
  const n=badgeTotal();
  return `<div class="bell-wrap"><button type="button" class="nav-pill bell-btn" data-bell="1" aria-expanded="${alertOpen?'true':'false'}" aria-label="${esc(tr('alerts.bell'))}">🔔${n?`<span class="bell-count">${n>9?'9+':n}</span>`:''}</button></div>`;
}
function digestCards(){
  const ds=(S.digests||[]).slice(0,2);
  if(!ds.length)return '';
  return ds.map(d=>{
    const items=(d.items||[]).slice(0,20);
    const when=d.date||'';
    return `<article class="alert-item digest-card ${d.readAt?'':'is-unread'}">${alertDelBtn(d)}<div class="alert-place">📋 ${tr('digest.title')}${when?' · '+esc(String(when)):''}</div><div class="alert-meta">${(d.count|0)} ${tr((d.count|0)===1?'digest.change':'digest.changes')}</div><ul class="digest-list">${items.map(it=>`<li>${esc(streetCity(it.street,it.city)||tr('alerts.home'))}: ${esc(S.statusText(it.oldStatus))} → ${esc(S.statusText(it.newStatus))}</li>`).join('')}${(d.count|0)>items.length?`<li>… +${(d.count|0)-items.length}</li>`:''}</ul></article>`;
  }).join('');
}
/* v61: notification settings (account page). Categories apply to every device of this person; the device box turns this phone / browser on or off. */
const NP_LABELS={
  deals:[['Ofertas y compra','Plazos de documentos y depósito, aprobaciones del dueño, más tiempo, contraofertas y cada paso hasta el cierre. Al instante.'],['Offers and purchase','Document and deposit deadlines, owner approvals, more time, counteroffers and every step to closing. Instantly.']],
  showings:[['Citas','Solicitudes, confirmaciones, cambios y el recordatorio 30 minutos antes.'],['Showings','Requests, confirmations, changes and the 30-minute reminder.']],
  daily:[['Resumen diario de casas','Un solo aviso a las 9 AM: nuevas, pendientes, vendidas y bajas de precio.'],['Daily homes summary','One alert at 9 AM: new, pending, sold and price drops.']],
  weekly:[['Reporte semanal','Los lunes por correo y en la app: todos los cambios de estado de la semana.'],['Weekly report','Mondays by email and in the app: every status change of the week.']],
  account:[['Cuenta y familia','Invitaciones de familia y cambios en tu cuenta.'],['Account and family','Family invitations and changes to your account.']]
};
function notifSettingsBody(){
  const es=S.lang!=='en';
  const np=S.notifPrefs;
  if(!np&&!S._npLoading&&!S._npTried&&S.loadNotifPrefs){S._npLoading=true;S._npTried=true;S.loadNotifPrefs().then(()=>{S._npLoading=false;render();});}
  const daily=S.isAdmin&&S.isAdmin()||S.isAgent&&S.isAgent()?(es?'Todas las casas':'Every home'):S.isInvestor&&S.isInvestor()?(np&&np.prefs&&np.prefs.dailyScope==='mine'?(es?'Tus casas':'Your homes'):(es?'Todas las casas':'Every home')):(es?'Tus favoritas':'Your favorites');
  let rows='';
  if(np&&np.prefs){
    rows=(np.categories||[]).map(k=>{const L=(NP_LABELS[k]||[[k,''],[k,'']])[es?0:1];const sub=k==='daily'?`${L[1]} (${daily})`:L[1];
      return `<label class="np-row" style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid rgba(0,0,0,.06)"><input type="checkbox" data-npref="${esc(k)}" ${np.prefs[k]!==false?'checked':''} style="margin-top:4px;width:20px;height:20px"><span><b>${esc(L[0])}</b><br><small>${esc(sub)}</small></span></label>`;}).join('');
    if(np.scopeChoice)rows+=`<div class="np-row" style="padding:8px 0;border-top:1px solid rgba(0,0,0,.06)"><b>${es?'¿De qué casas el resumen diario?':'Which homes in the daily summary?'}</b><br><label><input type="radio" name="np-scope" data-npscope="all" ${np.prefs.dailyScope==='all'?'checked':''}> ${es?'Todas las casas':'Every home'}</label> &nbsp; <label><input type="radio" name="np-scope" data-npscope="mine" ${np.prefs.dailyScope!=='all'?'checked':''}> ${es?'Solo mis casas':'Only my homes'}</label></div>`;
  }else rows=`<p class="ad-empty">${S._npLoading?(es?'Cargando…':'Loading…'):(es?'Las preferencias estarán disponibles pronto.':'Settings will be available soon.')}</p>`;
  const note=`<p style="font-size:13px;opacity:.8;margin:8px 0 0">${es?'No enviamos avisos de 9 PM a 7 AM; los plazos se avisan antes. En la pantalla bloqueada solo se ve la calle de la casa, nunca nombres ni cantidades.':'We send nothing between 9 PM and 7 AM; deadlines are announced earlier. The lock screen only shows the home’s street, never names or amounts.'}</p>`;
  return `${pushBox()}${rows}${note}`;
}
document.addEventListener('change',async e=>{
  const t=e.target;if(!t||!t.getAttribute)return;
  const k=t.getAttribute('data-npref'),sc=t.getAttribute('data-npscope');
  if(!k&&!sc)return;
  try{await S.saveNotifPrefs(k?{[k]:!!t.checked}:{dailyScope:sc});}catch(err){alert(tr('push.err'));}
  render();
});
function pushBox(){
  if(!S.user)return '';
  const p=S.pushInfo||{};
  let body='';
  if(!p.eligible&&!p.iosNeedsInstall)return '';
  if(p.iosNeedsInstall&&!p.supported)body=`<p>${tr('push.iosHint')}</p>`;
  else if(!p.supported)return '';
  else if(p.permission==='denied')body=`<p>${tr('push.blocked')}</p>`;
  else if(p.subscribed)body=`<p>✅ ${tr('push.enabled')}</p><div class="push-actions"><button type="button" class="nav-pill" data-pushtest="1">${tr('push.test')}</button><button type="button" class="nav-pill" data-pushoff="1">${tr('push.off')}</button></div>`;
  else body=`<p>${tr('push.desc')}</p><div class="push-actions"><button type="button" class="btn" data-pushon="1" ${p.busy?'disabled':''}>🔔 ${tr('push.on')}</button></div>`;
  return `<div class="push-box"><b>${tr('push.title')}</b>${body}${p.error?`<p class="push-err">${esc(tr('push.err'))}</p>`:''}</div>`;
}
function alertDelBtn(item){
  if(!item||!item.readAt||!(S.canDeleteAlerts&&S.canDeleteAlerts()))return '';
  const lbl=S.lang==='es'?'Borrar notificación':'Delete notification';
  return `<button type="button" class="alert-del" data-alertdel="${esc(item.id)}" aria-label="${esc(lbl)}" title="${esc(lbl)}">✕</button>`;
}
function alertSheet(){
  if(!portalReady()||!alertOpen)return '';
  const items=(S.alerts||[]).slice(0,30);
  const anyRead=(S.alerts||[]).some(a=>a.readAt)||(S.digests||[]).some(d=>d.readAt);
  const clearBtn=anyRead&&S.canDeleteAlerts&&S.canDeleteAlerts()?`<button type="button" class="nav-pill alert-clear" data-alertclear="1">🗑 ${S.lang==='es'?'Borrar vistas':'Clear seen'}</button>`:'';
  return `<section class="alert-panel" role="region" aria-label="${esc(tr('alerts.title'))}"><div class="alert-panel-head"><b>${nfState()?nfL('Notificaciones','Notifications'):tr('alerts.title')}</b><span class="alert-head-actions">${clearBtn}<button type="button" class="nav-pill" data-alertclose="1" aria-label="✕">✕</button></span></div>
    ${nfState()?`<div class="nf-head-acts">${badgeTotal()||(nfState().test.length)?`<button type="button" class="nav-pill" data-nfall="1">✓ ${nfL('Marcar todo como leído','Mark all as read')}</button>`:''}</div>`:''}${nfSection()}${NF_FILTER!=='ALL'&&NF_FILTER!=='ALERT'&&nfState()?'':`${NF_FILTER==='ALL'&&nfState()?`<h4 class="nf-h">🏠 ${nfL('Casas (cambios de estado)','Homes (status changes)')} ${alertsUnreadN()?`<span class="ad-count">${alertsUnreadN()}</span>`:''}</h4>`:''}${pushBox()}${digestCards()}${items.length?items.map(a=>`<article class="alert-item ${a.readAt?'':'is-unread'}">${alertDelBtn(a)}<div class="alert-place">${alertPlace(a)}</div><div class="alert-meta">${a.oldStatus&&a.oldStatus!==a.newStatus?esc(S.statusText(a.oldStatus))+' → ':''}${esc(S.statusText(a.newStatus))} · ${esc(formatInstant(a.changedAt))}</div>${a.listingId?`<div class="nf-acts"><button type="button" class="nav-pill primary" data-nflisting="${esc(a.listingId)}">${nfL('Ver trato','See deal')}</button></div>`:''}</article>`).join(''):`<p class="alert-empty">${tr('alerts.empty')}</p>`}`}
  </section>`;
}
const MSG_SKIP_KIND={OFFER_CONFIRMATION:1,SHOWING_CONFIRMATION:1};
function msgCountLabel(n){
  n=n|0;
  if(n<=0)return '';
  return n>9?'9+':String(n);
}
function msgHtml(text){return esc(text).replace(/\r\n|\r|\n/g,'<br>');}
function msgWhen(iso){
  const d=new Date(iso);
  if(!iso||isNaN(d.getTime()))return '';
  try{return new Intl.DateTimeFormat(S.lang==='es'?'es-US':'en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(d);}catch(e){return '';}
}
function msgPeerName(peerId){
  const u=(S.data&&S.data.users||[]).find(x=>x&&x.id===peerId);
  if(u&&u.name)return String(u.name);
  const t=(S.msgThreads||[]).find(x=>x&&x.peerId===peerId);
  if(t&&t.peerName)return String(t.peerName);
  if(S.tourPeerNames&&S.tourPeerNames[peerId])return String(S.tourPeerNames[peerId]);
  // Names the server already returned for people you have a conversation with (no new data requested).
  const mp=(S.msgPeers||{})[peerId];
  if(mp&&mp.name)return String(mp.name);
  const rp=S.msgReceipts&&S.msgReceipts.peer;
  if(rp&&rp.id===peerId&&rp.name)return String(rp.name);
  return '…';
}
function msgUnreadOf(peerId){
  const t=(S.msgThreads||[]).find(x=>x&&x.peerId===peerId);
  return t?(t.unread|0):0;
}
function msgConversations(){
  const mine=S.user?S.user.id:'';
  const rows=(S.myMessages?S.myMessages():[]).filter(m=>{
    if(!m)return false;
    const from=String(m.fromUserId||'');
    const to=String(m.toUserId||'');
    if(from==='legacy-system'||to==='legacy-system')return false;
    if(MSG_SKIP_KIND[String(m.kind||'').toUpperCase()])return false;
    return true;
  });
  const map=new Map();
  rows.forEach(m=>{
    const peerId=m.fromUserId===mine?m.toUserId:m.fromUserId;
    if(!peerId||peerId===mine||String(peerId)==='legacy-system')return;
    let g=map.get(peerId);
    if(!g){g={peerId,messages:[]};map.set(peerId,g);}
    g.messages.push(m);
  });
  const list=[...map.values()];
  list.forEach(g=>{
    g.messages.sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||'')));
    g.last=g.messages[g.messages.length-1];
    g.lastAt=g.last?g.last.createdAt:'';
  });
  list.sort((a,b)=>String(b.lastAt||'').localeCompare(String(a.lastAt||'')));
  return list;
}
function messageContacts(){
  const u=S.user;
  if(!u||!S.data)return [];
  const seen=new Set();
  const out=[];
  const add=c=>{
    if(!c||!c.id||c.id===u.id||String(c.id)==='legacy-system')return;
    if(seen.has(c.id))return;
    seen.add(c.id);
    out.push(c);
  };
  if(S.isAdmin()){(S.data.users||[]).forEach(add);return out;}
  if(S.isInvestor()){
    const mine=new Set((S.data.listings||[]).filter(l=>l&&S.ownsListing(l)).map(l=>l.id));
    const ids=new Set();
    (S.data.showings||[]).forEach(sh=>{
      if(!sh||!mine.has(sh.listingId))return;
      if(sh.userId)ids.add(sh.userId);
      if(sh.agentId)ids.add(sh.agentId);
    });
    (S.data.users||[]).forEach(c=>{if(c&&ids.has(c.id)&&(c.role==='AGENT'||c.role==='ADMIN'))add(c);});
    return out;
  }
  const ap=S.agentProfile(u);
  if(ap){S.clientsOf(u).forEach(add);return out;}
  const ag=S.agentFor(u);
  if(ag)add(ag);
  return out;
}
function syncMsgTitle(){
  const n=badgeTotal();
  const base='Legacy - Owner Finance';
  document.title=n>0?`(${n}) ${base}`:base;
}
function paintMsgBadge(){
  const n=msgCountLabel(chatUnreadN());
  const btn=document.querySelector('[data-msgbubble]');
  if(btn){
    let badge=btn.querySelector('.msg-count');
    if(!n){if(badge)badge.remove();}
    else{
      if(!badge){badge=document.createElement('span');badge.className='msg-count';btn.appendChild(badge);}
      badge.textContent=n;
    }
  }
  syncMsgTitle();
}
window.__paintMsgBadge=paintMsgBadge;
function captureMsgScroll(){
  if(msgStickBottom)return;
  const sc=document.querySelector('.msg-log');
  msgScroll=sc?sc.scrollTop:null;
  if(sc&&sc.scrollHeight-sc.scrollTop-sc.clientHeight<80)msgStickBottom=true; // v51: at the bottom → follow the newest message
}
/* v51: on phones, size the chat to the visible area so the input stays above the keyboard. */
function msgFitViewport(){
  const p=document.querySelector('.msg-panel');const vv=window.visualViewport;
  if(!p)return;
  if(!vv||window.innerWidth>600){p.style.height='';p.style.top='';return;}
  p.style.height=Math.round(vv.height)+'px';p.style.top=Math.round(vv.offsetTop)+'px';
  const sc=document.querySelector('.msg-log');const a=document.activeElement;
  if(sc&&a&&a.matches&&a.matches('[data-msginput]'))sc.scrollTop=sc.scrollHeight;
}
if(window.visualViewport){window.visualViewport.addEventListener('resize',msgFitViewport);window.visualViewport.addEventListener('scroll',msgFitViewport);}
function applyMsgScroll(){
  const sc=document.querySelector('.msg-log');
  if(!sc)return;
  if(msgStickBottom){sc.scrollTop=sc.scrollHeight;msgStickBottom=false;return;}
  if(msgScroll!=null)sc.scrollTop=msgScroll;
}
/* v51: the draft survives re-renders; on phones the return key adds a new line (only Enviar sends). */
const msgDraft={};
let msgSending=0;
const msgTouch=()=>{try{return window.matchMedia('(pointer: coarse)').matches||window.matchMedia('(max-width: 600px)').matches;}catch(e){return false;}};
function submitMsgComposer(){
  if(!msgPeer||!S.user)return;
  const box=document.querySelector('[data-msginput]');
  const body=String(box&&box.value||'').trim();
  if(!body)return;
  if(Date.now()-msgSending<800)return; // double tap guard
  msgSending=Date.now();
  msgStickBottom=true;
  delete msgDraft[msgPeer];
  if(box)box.value='';
  const peer=msgPeer;
  S.sendMessage({toUserId:peer,kind:'MESSAGE',body});
  if(S.refreshReceipts)setTimeout(()=>S.refreshReceipts(peer).then(ch=>{if(ch&&msgOpen&&msgPeer===peer){const a=document.activeElement;if(a&&a.tagName==='TEXTAREA'&&a.value)return;msgStickBottom=true;render();}}),1500);
  setTimeout(()=>{const b=document.querySelector('[data-msginput]');if(b&&msgTouch())try{b.focus({preventScroll:true});}catch(e){}},60);
}
function msgInitials(name){const p=String(name||'').replace(/[^\p{L}\p{N} ]/gu,' ').trim().split(/\s+/).filter(Boolean);return ((p[0]||'?').charAt(0)+(p.length>1?p[p.length-1].charAt(0):'')).toUpperCase();}
function msgPeerAvatar(peerId,name,cls){
  const P=(S.msgPeers||{})[peerId]||(S.msgReceipts&&S.msgReceipts.peer&&S.msgReceipts.peer.id===peerId?S.msgReceipts.peer:null);
  if(P&&P.isAdmin)return `<span class="msg-av msg-av-logo${cls?' '+cls:''}" aria-hidden="true"><img src="legacy-logo.png" alt=""></span>`;
  return msgAvatar(name,P&&P.avatarUrl,cls);
}
function msgAvatar(name,url,cls){
  const ini=`<span class="msg-av msg-av-ini${cls?' '+cls:''}" aria-hidden="true">${esc(msgInitials(name))}</span>`;
  if(!url||!/^https:\/\//.test(String(url)))return ini;
  return `<span class="msg-av${cls?' '+cls:''}" aria-hidden="true"><img src="${esc(url)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('msg-av-ini');this.parentNode.textContent='${esc(msgInitials(name)).replace(/'/g,'')}'"></span>`;
}
function msgClock(iso){
  const d=new Date(iso);if(!iso||isNaN(d.getTime()))return '';
  const opt={timeZone:'America/Chicago',hour:'numeric',minute:'2-digit'};
  const day=x=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago'}).format(x);
  try{if(day(d)!==day(new Date())){opt.month='short';opt.day='numeric';}return new Intl.DateTimeFormat(S.lang==='es'?'es-US':'en-US',opt).format(d);}catch(e){return '';}
}
function msgReceipt(m){
  const R=S.msgReceipts&&S.msgReceipts.peerId===msgPeer?S.msgReceipts.map[m.id]:null;
  const es=S.lang==='es';
  if(R&&R.seenAt)return `<span class="msg-rc is-seen" title="${esc(es?'Visto':'Seen')}">✓✓ ${esc(es?'Visto':'Seen')} ${esc(msgClock(R.seenAt))}</span>`;
  if(R&&R.deliveredAt)return `<span class="msg-rc is-dlv">✓✓ ${esc(es?'Entregado':'Delivered')} ${esc(msgClock(R.deliveredAt))}</span>`;
  return `<span class="msg-rc">✓ ${esc(es?'Enviado':'Sent')}</span>`;
}
function msgBubble(){
  if(!(S.msgEnabled&&S.msgEnabled()))return '';
  const n=msgCountLabel(chatUnreadN());
  return `<button type="button" class="msg-bubble" data-msgbubble="1" aria-expanded="${msgOpen?'true':'false'}" aria-label="${esc(tr('msg.bubble'))}">💬${n?`<span class="msg-count">${esc(n)}</span>`:''}</button>`;
}
function msgThreadList(){
  const rows=msgConversations();
  const body=rows.length?rows.map(g=>{
    const n=msgUnreadOf(g.peerId);
    const mine=g.last&&S.user&&g.last.fromUserId===S.user.id;
    const preview=((mine?tr('msg.you')+': ':'')+String(g.last&&g.last.body||'')).replace(/\s+/g,' ').trim();
    const short=preview.length>90?preview.slice(0,89)+'…':preview;
    return `<button type="button" class="msg-row msg-row-av${n?' is-unread':''}" data-msgpeer="${esc(g.peerId)}">${msgPeerAvatar(g.peerId,msgPeerName(g.peerId),'msg-av-row')}<span class="msg-row-main"><span class="msg-row-top"><span class="msg-name">${n?'<i class="msg-dot" aria-hidden="true"></i>':''}${esc(msgPeerName(g.peerId))}</span><span class="msg-when">${esc(msgWhen(g.lastAt))}</span></span><span class="msg-row-bot"><span class="msg-preview">${esc(short)}</span>${n?`<span class="msg-chip">${esc(msgCountLabel(n))}</span>`:''}</span></span></button>`;
  }).join(''):`<p class="msg-empty">${esc(tr('msg.empty'))}</p>`;
  if(rows.length&&S.refreshMsgPeers)S.refreshMsgPeers(rows.map(g=>g.peerId)).then(ch=>{if(!ch||!msgOpen||msgPeer)return;const a=document.activeElement;if(a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT'))return;render();});
  return `<div class="msg-head"><b>${esc(tr('msg.title'))}</b><span class="msg-head-actions"><button type="button" class="btn-card" data-msgnew="1">${esc(tr('msg.new'))}</button><button type="button" class="nav-pill" data-msgclose="1" aria-label="✕">✕</button></span></div><div class="msg-list">${body}</div>`;
}
function msgNewList(){
  const contacts=messageContacts();
  const body=contacts.length?contacts.map(c=>`<button type="button" class="msg-row" data-msgpeer="${esc(c.id)}"><span class="msg-name">${esc(c.name||'…')}</span></button>`).join(''):`<p class="msg-empty">${esc(tr('noAgentLinked'))}</p>`;
  return `<div class="msg-head"><button type="button" class="nav-pill" data-msgback="1">${esc('← '+tr('msg.back'))}</button><b>${esc(tr('msg.new'))}</b><button type="button" class="nav-pill" data-msgclose="1" aria-label="✕">✕</button></div><div class="msg-list">${body}</div>`;
}
function msgChat(){
  const g=msgConversations().find(x=>x.peerId===msgPeer);
  const msgs=g?g.messages:[];
  const RC=S.msgReceipts&&S.msgReceipts.peerId===msgPeer?S.msgReceipts:{};
  const peerName=msgPeerName(msgPeer),peerAv=RC.peer&&RC.peer.avatarUrl,meAv=(S.user&&S.user.avatarUrl&&/^https:/.test(S.user.avatarUrl)?S.user.avatarUrl:RC.meAvatarUrl)||null;
  const bubbles=msgs.map((m,i)=>{
    const mine=S.user&&m.fromUserId===S.user.id;
    const next=msgs[i+1],endRun=!next||next.fromUserId!==m.fromUserId;
    const av=endRun?(mine?msgAvatar(S.user.name,meAv):msgPeerAvatar(msgPeer,peerName)):'<span class="msg-av msg-av-gap" aria-hidden="true"></span>';
    const rc=mine?msgReceipt(m):'';
    return `<div class="msg-line ${mine?'mine':'theirs'}${endRun?' run-end':''}">${mine?'':av}<div class="msg-col"><div class="msg-text">${msgHtml(m.body)}</div>${mine||endRun?`<div class="msg-meta"><time class="msg-time">${esc(msgWhen(m.createdAt))}</time>${rc}</div>`:''}</div>${mine?av:''}</div>`;
  }).join('')||`<p class="msg-empty">${esc(tr('msg.empty'))}</p>`;
  const draft=msgDraft[msgPeer]||'';
  return `<div class="msg-head msg-head-chat"><button type="button" class="nav-pill" data-msgback="1" aria-label="${esc(tr('msg.back'))}">←</button><span class="msg-peer">${msgPeerAvatar(msgPeer,peerName,'msg-av-head')}<b>${esc(peerName)}</b></span><button type="button" class="nav-pill" data-msgclose="1" aria-label="✕">✕</button></div><div class="msg-chat" data-peer="${esc(msgPeer)}"><div class="msg-log"><div class="msg-log-in">${bubbles}</div></div><form class="msg-compose"><textarea data-msginput="1" rows="1" maxlength="4000" enterkeyhint="${msgTouch()?'enter':'send'}" placeholder="${esc(tr('msg.placeholder'))}" aria-label="${esc(tr('msg.placeholder'))}">${esc(draft)}</textarea><button type="button" class="btn-card primary" data-msgsend="1">${esc(tr('msg.send'))}</button></form></div>`;
}
function msgPanel(){
  if(!(S.msgEnabled&&S.msgEnabled())||!msgOpen)return '';
  const body=msgPeer?msgChat():msgNew?msgNewList():msgThreadList();
  return `<div class="msg-backdrop" data-msgclose="1"></div><section class="msg-panel" role="dialog" aria-label="${esc(tr('msg.title'))}">${body}</section>`;
}
function alertsDash(){
  if(!portalReady())return '';
  const items=(S.alerts||[]).slice(0,8);
  return `<div class="card ops-card"><h2>🔔 ${tr('alerts.dash')}</h2>${items.length?`<ul class="ops-list">${items.map(a=>`<li><b>${alertPlace(a)}</b><span>${a.oldStatus&&a.oldStatus!==a.newStatus?esc(S.statusText(a.oldStatus))+' → ':''}${esc(S.statusText(a.newStatus))} · ${esc(formatInstant(a.changedAt))}</span></li>`).join('')}</ul>`:`<p>${tr('alerts.empty')}</p>`}${pushBox()}</div>`;
}
function sortedShowings(){
  const list=(S.myShowings||[]).slice();
  const today=list.filter(s=>s.today).sort((a,b)=>String(a.preferredAt).localeCompare(String(b.preferredAt)));
  const upcoming=list.filter(s=>!s.today&&!s.past).sort((a,b)=>String(a.preferredAt).localeCompare(String(b.preferredAt)));
  const past=list.filter(s=>!s.today&&s.past).sort((a,b)=>String(b.preferredAt).localeCompare(String(a.preferredAt)));
  return today.concat(upcoming,past);
}
function visitLine(v){
  if(!v||!v.checkedInAt)return '';
  const bits=[S.t('showings.checkedIn',{time:formatInstant(v.checkedInAt)})];
  if(v.checkedOutAt)bits.push(S.t('showings.checkedOut',{time:formatInstant(v.checkedOutAt)}));
  if(v.durationMinutes!=null)bits.push(S.t('showings.duration',{duration:durationText(v.durationMinutes)}));
  return bits.join(' · ');
}
function showingsDash(){
  if(!portalReady()||!(S.isAgent()||(S.myShowings||[]).length))return '';
  const list=sortedShowings();
  const isDone=sh=>!!(sh.past&&sh.feedback); // past + feedback sent: moves out of the active list (kept in a folded block)
  const card=sh=>{
    const buttons=[];
    if(sh.today&&!(sh.visit&&sh.visit.checkedInAt))buttons.push(`<button type="button" class="btn-card primary" data-checkin="${esc(sh.id)}">${tr('showings.checkIn')}</button>`);
    if(sh.visit&&sh.visit.checkedInAt&&!sh.visit.checkedOutAt)buttons.push(`<button type="button" class="btn-card primary" data-checkout="${esc(sh.id)}">${tr('showings.checkOut')}</button>`);
    if(sh.past)buttons.push(`<button type="button" class="btn-card" data-feedback="${esc(sh.id)}">${tr(sh.feedback?'showings.feedbackEdit':'showings.feedback')}</button>`);
    const summary=sh.feedback?`<p class="ops-meta">${esc(S.t('showings.feedbackSummary',{rating:sh.feedback.rating,interest:interestLabel(sh.feedback.interest),price:priceLabel(sh.feedback.priceOpinion)}))}</p>`:'';
    const when=esc(S.formatShowingWhen?S.formatShowingWhen(sh.preferredAt):sh.preferredAt);
    const times=visitLine(sh.visit);
    const future=!sh.today&&!sh.past?`<p class="ops-meta">${tr('showings.future')}</p>`:'';
    return `<article class="ops-showing"><div class="ops-showing-head"><b>${showingPlace(sh)}</b><span>${when}</span></div>
      ${times?`<p class="ops-meta">${esc(times)}</p>`:''}${summary}
      ${buttons.length?`<div class="ops-actions">${buttons.join('')}</div>`:''}${future}
      ${buttons.some(b=>b.indexOf('data-checkin')>=0||b.indexOf('data-checkout')>=0)?`<p class="ops-meta">${tr('showings.geoNote')}</p>`:''}
    </article>`;
  };
  const body=list.filter(sh=>!isDone(sh)).map(card).join('');
  const doneL=list.filter(isDone);
  const doneB=doneL.length?`<details class="adm-sub stage-closed" data-fold="shows-done"${foldOpen('shows-done')?' open':''}><summary>🗂 ${S.lang==='es'?'Citas ya hechas con comentarios':'Finished showings with feedback'} <span class="ad-count">${doneL.length}</span></summary>${doneL.map(card).join('')}</details>`:'';
  return `<div class="card ops-card"><h2>📅 ${tr('showings.mine')}</h2>${body||(doneL.length?'':`<p>${tr('showings.empty')}</p>`)}${doneB}</div>`;
}
function openFeedback(sh){
  const cur=sh.feedback||{};
  const opt=(group,key,selected)=>`<option value="${esc(key)}" ${selected===key?'selected':''}>${esc(tr('feedback.'+group+'.'+key))}</option>`;
  const m=modal(`<h2>${tr('feedback.title')}</h2><p>${showingPlace(sh)}</p>
    <form id="fbF" class="feedback-form">
      <label>${tr('feedback.rating')}<select name="rating" required><option value="">—</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${String(cur.rating)===String(n)?'selected':''}>${n}</option>`).join('')}</select></label>
      <label>${tr('feedback.interest')}<select name="interest" required><option value="">—</option>${INTERESTS.map(k=>opt('interest',k,cur.interest)).join('')}</select></label>
      <label>${tr('feedback.price')}<select name="priceOpinion" required><option value="">—</option>${PRICE_OPINIONS.map(k=>opt('price',k,cur.priceOpinion)).join('')}</select></label>
      <label>${tr('feedback.condition')}<textarea name="conditionNotes" maxlength="4000">${esc(cur.conditionNotes||'')}</textarea></label>
      <label>${tr('feedback.comments')}<textarea name="comments" maxlength="4000">${esc(cur.comments||'')}</textarea></label>
      <button class="btn-card primary" type="submit">${tr('feedback.submit')}</button>
    </form>`);
  const form=m.querySelector('#fbF');
  form.onsubmit=wrap(async()=>{
    const v=fd(form);
    if(!v.rating||!v.interest||!v.priceOpinion)throw new Error(tr('feedback.rating'));
    await S.saveFeedback(sh.id,{rating:+v.rating,interest:v.interest,priceOpinion:v.priceOpinion,conditionNotes:v.conditionNotes||'',comments:v.comments||''});
    m.remove();
    alert(tr('showings.feedbackSaved'));
    render();
  });
}
function coordText(lat,lng){
  if(lat==null||lng==null||lat===''||lng==='')return tr('activity.none');
  const n=Number(lat),g=Number(lng);
  if(!isFinite(n)||!isFinite(g))return tr('activity.none');
  return n.toFixed(5)+', '+g.toFixed(5);
}
function activityHtml(j){
  const views=j.views||{};
  const showings=j.showings||{};
  const events=views.events||[];
  const feedback=j.feedback||[];
  const visits=j.visits||[];
  const history=j.statusHistory||[];
  const viewRows=events.map(v=>`<tr><td>${esc(v.name||'—')}</td><td>${esc(roleLabel(v.role))}</td><td>${esc(formatInstant(v.viewedAt))}</td></tr>`).join('')||`<tr><td colspan="3">${tr('activity.none')}</td></tr>`;
  const fbRows=feedback.map(f=>`<article class="ops-showing"><b>${esc(f.agentName||'—')}</b> · ${esc(formatInstant(f.createdAt))}<p class="ops-meta">${esc(S.t('showings.feedbackSummary',{rating:f.rating,interest:interestLabel(f.interest),price:priceLabel(f.priceOpinion)}))}</p>${f.conditionNotes?`<p>${esc(f.conditionNotes)}</p>`:''}${f.comments?`<p>${esc(f.comments)}</p>`:''}</article>`).join('')||`<p>${tr('activity.noFeedback')}</p>`;
  const logRows=visits.map(v=>`<tr><td>${esc(v.agentName||'—')}</td><td>${esc(formatCtDate(v.checkedInAt))}</td><td>${esc(formatCtTime(v.checkedInAt))}</td><td>${v.checkedOutAt?esc(formatCtTime(v.checkedOutAt)):'—'}</td><td>${esc(durationText(v.durationMinutes))}</td><td>${esc(coordText(v.inLat,v.inLng))}</td></tr>`).join('')||`<tr><td colspan="6">${tr('activity.noLog')}</td></tr>`;
  const histRows=history.map(h=>`<tr><td>${esc(formatInstant(h.changedAt))}</td><td>${esc(h.oldStatus?S.statusText(h.oldStatus):'—')}</td><td>${esc(S.statusText(h.newStatus))}</td></tr>`).join('')||`<tr><td colspan="3">${tr('activity.noHistory')}</td></tr>`;
  return `<h2>${tr('activity.title')}</h2>
    <div class="ops-stats"><div><b>${views.total||0}</b><span>${tr('activity.views')}</span></div><div><b>${views.uniqueAgents||0}</b><span>${tr('activity.uniqueAgents')}</span></div><div><b>${showings.requested||0}</b><span>${tr('activity.requested')}</span></div><div><b>${showings.approved||0}</b><span>${tr('activity.approved')}</span></div><div><b>${showings.completed||0}</b><span>${tr('activity.completed')}</span></div></div>
    <p class="ops-meta">${tr('activity.completedNote')}</p>
    <h3>${tr('activity.viewedBy')}</h3>${views.truncated?`<p class="ops-meta">${tr('activity.truncated')}</p>`:''}<div class="table-scroll"><table class="ops-table"><tr><th>${tr('activity.who')}</th><th>${tr('activity.role')}</th><th>${tr('activity.when')}</th></tr>${viewRows}</table></div>
    <h3>${tr('activity.feedback')}</h3>${fbRows}
    <h3>${tr('activity.log')}</h3><div class="table-scroll"><table class="ops-table"><tr><th>${tr('activity.agent')}</th><th>${tr('activity.date')}</th><th>${tr('activity.timeIn')}</th><th>${tr('activity.timeOut')}</th><th>${tr('activity.duration')}</th><th>${tr('activity.location')}</th></tr>${logRows}</table></div>
    <h3>${tr('activity.history')}</h3><div class="table-scroll"><table class="ops-table"><tr><th>${tr('activity.when')}</th><th>${tr('activity.from')}</th><th>${tr('activity.to')}</th></tr>${histRows}</table></div>`;
}
async function openActivity(id){
  const l=S.listing(id);
  const m=modal(`<h2>${tr('activity.title')}</h2>${l?`<p>${title(l)} ${mapsBtn(l,true)}</p>`:''}<p>${tr('activity.loading')}</p>`);
  const panel=m.querySelector('.drawer-panel');
  try{
    const j=await S.loadActivity(id);
    panel.innerHTML=`<button type="button" class="close nav-pill" style="float:right">✕</button>${l?`<p>${title(l)} ${mapsBtn(l,true)}</p>`:''}${activityHtml(j)}`;
  }catch(err){
    panel.innerHTML=`<button type="button" class="close nav-pill" style="float:right">✕</button><p>${esc(err.message||tr('ops.unavailable'))}</p>`;
  }
}
let menuOpen=false,headerCompact=false;
function setHeaderCompact(v){if(v===headerCompact)return;headerCompact=v;const h=document.querySelector('.app-header');if(h)h.classList.toggle('is-compact',v);}
/* Collapsing header: compact (logo + name only) once the page scrolls; Esc closes the menu */
(function(){
  if(window.__hdrInit)return;window.__hdrInit=true;
  let ticking=false,lastY=0;
  function pos(t){return t&&t!==document&&t!==document.documentElement&&t!==document.body?(t.scrollTop||0):(window.scrollY||document.documentElement.scrollTop||0);}
  function onScroll(e){
    const t=e&&e.target;
    if(t&&t!==document&&!(t.classList&&(t.classList.contains('cards-pane')||t.classList.contains('main-scroll'))))return;
    if(ticking)return;ticking=true;
    requestAnimationFrame(()=>{ticking=false;const y=pos(t);if(y>80)setHeaderCompact(true);else if(y<10)setHeaderCompact(false);
      // Phones: slide the header away while scrolling down, bring it back on any scroll up.
      const h=document.querySelector('.app-header');if(h){const ph=window.matchMedia&&matchMedia('(max-width: 640px)').matches;const dy=y-lastY;
        if(!ph||menuOpen||y<160)h.classList.remove('is-hidden');else if(dy>6)h.classList.add('is-hidden');else if(dy<-6)h.classList.remove('is-hidden');}
      lastY=y;});
  }
  document.addEventListener('scroll',onScroll,true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuOpen){menuOpen=false;render();const mb=document.querySelector('.menu-btn');if(mb)mb.focus();}});
})();

function thanksBanner(){
  const s=window.__legacySeasonal;
  if(!s||!s.theme||(window.legacyThanksBannerDismissed&&window.legacyThanksBannerDismissed()))return '';
  const leaf='<svg class="lof-tg-banner-leaf" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2c.8 2.6 3.2 4.6 3.8 5 1.4-.4 3.8-.6 5.2 1.6-1.5.9-2.4 2.6-2.6 3.6 1.8.8 3.6 2.4 3.2 5.2-2.2-.6-4.2.2-5.2.8.2 1.6.2 3.8-2.8 6.8-3-3-2.8-5.2-2.6-6.8-1-.6-3-.1-5.2-.8-.4-2.8 1.4-4.4 3.2-5.2-.2-1-1.1-2.7-2.6-3.6 1.4-2.2 3.8-2 5.2-1.6C8.8 6.6 11.2 4.6 12 2z"/></svg>';
  return `<div class="lof-tg-banner" role="region" aria-label="${esc(tr('thanksBanner'))}">${leaf}<span><b>${tr('thanksBanner')}</b></span>${leaf}<button type="button" class="lof-tg-banner-dismiss" data-tgdismiss="1" aria-label="${esc(tr('thanksDismiss'))}">×</button></div>`;
}
function holidayBanner(){
  try{return window.legacyHolidayBannerHtml?window.legacyHolidayBannerHtml(S.lang):'';}catch(e){return '';}
}
function header(){
  const investorHome=S.isInvestor()&&S.caps&&S.caps.investor&&!S.isPendingApproval(S.user);
  const T=investorHome?[['dashboard',tr('navInvestorHome')],['investor-tx',tr('navTransactions')],['inventory',tr('navInventory')],['guides',tr('navGuides')]]:[['inventory',tr('navInventory')],['map','🗺️ '+(S.lang==='es'?'Mapa':'Map')]].concat(S.user?[['favorites','❤️ '+(S.lang==='es'?'Favoritas':'Favorites')]]:[]).concat([['guides',tr('navGuides')],['dashboard',tr('navDashboard')]]);
  if(!investorHome&&S.canSeeShowingCalendar&&S.canSeeShowingCalendar())T.push(['calendar',tr('navCalendar')]);
  if(S.user&&window.LegacyTours&&LegacyTours.agentDashVisible&&LegacyTours.agentDashVisible())T.unshift(['agenthome','📊 '+(S.lang==='es'?'Panel':'Dashboard')]);
  else if(S.user&&window.LegacyTours&&LegacyTours.sellerDashVisible&&LegacyTours.sellerDashVisible())T.unshift(['sellerhome','📊 '+(S.isAdmin()?(S.lang==='es'?'Panel de compañía':'Company dashboard'):(S.lang==='es'?'Panel':'Dashboard'))]);
  if(S.isAdmin()&&window.LegacyTours&&LegacyTours.sellerDashVisible&&LegacyTours.sellerDashVisible()&&!T.some(x=>x[0]==='sellerhome'))T.splice(Math.min(1,T.length),0,['sellerhome','📊 '+(S.lang==='es'?'Panel de compañía':'Company dashboard')]);
  if(S.user&&window.LegacyTours&&LegacyTours.navVisible())T.push(['tours',LegacyTours.navLabel()]);
  if(S.user&&window.LegacyTours&&LegacyTours.agentNavVisible&&LegacyTours.agentNavVisible())T.push(['myagent',LegacyTours.agentNavLabel()]);
  if(S.isAdmin()&&!T.some(x=>x[0]==='investor-tx'))T.push(['investor-tx',tr('navTransactions')]);
  if(S.isAdmin())T.push(['admin',tr('navAdmin')]);
  if(!S.user)T.push(['auth',tr('navAuth')]);
  const unread=badgeTotal();
  const menuItems=`${nfMenuBlock()}${T.map(([k,v])=>`<button data-tab="${k}" class="nav-pill ${tab===k?'active':''}" role="menuitem">${v}</button>`).join('')}
   ${investorHome?`<button type="button" class="nav-pill" data-openmap="1" role="menuitem">${tr('openMap')}</button>`:''}
   ${S.user?`<button id="logout" class="nav-pill" role="menuitem">${tr('logout')} (${esc(S.user.name)})</button>`:''}
   <div class="nav-drawer-lang"><button data-lang="en" class="nav-pill lang-btn ${S.lang==='en'?'active':''}">EN</button><button data-lang="es" class="nav-pill lang-btn ${S.lang==='es'?'active':''}">ES</button></div>`;
  return `<header class="app-header${headerCompact?' is-compact':''}">
   <button type="button" class="menu-btn" data-menu="1" aria-haspopup="true" aria-expanded="${menuOpen?'true':'false'}" aria-controls="nav-drawer" aria-label="${esc(tr('menu.label'))}"><span class="menu-bars" aria-hidden="true"></span>${unread?`<span class="menu-badge" data-nfopen="ALL" title="${esc(nfL('Ver notificaciones','See notifications'))}">${unread>9?'9+':unread}</span>`:''}</button>
   <div class="brand-wrap" data-tab="inventory"><img src="legacy-logo.png" alt="Legacy" class="main-logo"><div class="brand-text"><h1 class="brand-title">Legacy - Owner Finance</h1>
   <div class="brand-sub"><span>Brokerage By: KLC Real Estate, LLC</span><img src="klc-logo.png" alt="KLC"></div></div></div>
   <div class="header-actions">${window.LegacyTours?LegacyTours.headerButton():''}${bellHtml()}</div>
   ${menuOpen?`<div class="nav-drawer-bg" data-menuclose="1"></div>`:''}
   <nav id="nav-drawer" class="nav-drawer${menuOpen?' open':''}" role="menu" aria-label="${esc(tr('menu.label'))}" ${menuOpen?'':'aria-hidden="true" inert'}><div class="nav-drawer-head"><b>${tr('menu.label')}</b><button type="button" class="nav-pill" data-menuclose="1" aria-label="${esc(tr('menu.close'))}">✕</button></div>${menuItems}</nav></header>
   ${thanksBanner()}${holidayBanner()}<div class="guide-banner hide-phone"><span>${tr('newHere')} <a href="#guides" data-tab="guides">${tr('guideLink')}</a></span></div>${alertSheet()}${msgBubble()}${msgPanel()}`;
}

/* 'Cómo Funciona / Guías': list of educational guides (guides.js). The previous account/navigation how-to text is in git history. */
function guides(){return window.LegacyGuides?LegacyGuides.view():'';}


function filtered(){let L=S.data.listings.filter(l=>{const q=F.q.toLowerCase();
  const searchable=!limited()?(l.address+' '+(l.publicTitle||'')+' '+l.city+' '+l.zip):(partialAddr(l)+' '+l.city);
  if(q&&!searchable.toLowerCase().includes(q))return false;
  if(F.city&&String(l.city||'')!==F.city)return false;
  if(F.area&&!(l.areas||[]).includes(F.area))return false;
  if(CHIP==='AVAILABLE'&&l.status!=='AVAILABLE')return false;if(CHIP==='COMING_SOON'&&l.status!=='COMING_SOON')return false;
  if(F.beds&&(l.beds||0)<+F.beds)return false;if(F.baths&&(l.baths||0)<+F.baths)return false;
  if(F.status&&l.status!==F.status)return false;
  if(!limited()){
    if(CHIP==='LOW_DOWN'&&(l.downPayment||1e9)>1000000)return false;if(CHIP==='LOW_MONTHLY'&&(l.monthlyPayment||1e9)>150000)return false;if(CHIP==='BEDS_3'&&(l.beds||0)<3)return false;
    if(F.maxDown&&l.downPayment>F.maxDown*100)return false;if(F.maxMonthly&&l.monthlyPayment>F.maxMonthly*100)return false;
    if(F.maxPrice&&l.askingPrice>F.maxPrice*100)return false;
  }
  if((tab==='inventory'||tab==='map')&&AREA.client){
    const pin=listingPin(l);
    if(!pin||!window.LegacyMapFeatures||!LegacyMapFeatures.inBounds(pin.lat,pin.lng,AREA.client))return false;
  }
  return true;});
  const PRIV=['priceAsc','priceDesc','downAsc','monthlyAsc','bedsDesc'];let so=F.sort||'newest';if(limited()&&PRIV.includes(so))so='newest';
  const tms=v=>{const t=Date.parse(v||'');return isNaN(t)?0:t;};const ts=l=>tms(l.listedAt);const ts2=l=>tms(l.rowCreatedAt);
  const idx=new Map(S.data.listings.map((l,i)=>[l.id,i]));
  if(so==='newest')return L.sort((a,b)=>(ts(b)-ts(a))||(ts2(b)-ts2(a))||(idx.get(b.id)-idx.get(a.id)));
  if(so==='cityAz')return L.sort((a,b)=>(a.city||'').localeCompare(b.city||'')||partialAddr(a).localeCompare(partialAddr(b)));
  const k={priceAsc:['askingPrice',1],priceDesc:['askingPrice',-1],downAsc:['downPayment',1],monthlyAsc:['monthlyPayment',1],bedsDesc:['beds',-1]}[so];
  return L.sort((a,b)=>((a[k[0]]||0)-(b[k[0]]||0))*k[1]);}

// ===== Client search criteria ("What are you looking for?") =====
let VIEW='REC';
const SC_TXT={
 en:{title:'What are you looking for?',sub:'Answer a few quick questions and we will put the homes that fit you first. You can still see every home.',
  step:'Step',of:'of',next:'Next',back:'Back',skip:'Skip for now',saveBtn:'Show my matches',any:'Any',
  qBeds:'How many bedrooms do you need (minimum)?',qBaths:'How many bathrooms (minimum)?',qCities:'Which cities or areas? (pick any)',
  qBudget:'What fits your budget?',qPrice:'Max price $',qDown:'Max down payment $',qMonthly:'Max monthly payment $',qMore:'Anything else?',qSqft:'Minimum square feet (optional)',
  rec:'Recommended for you',all:'All properties',edit:'Edit my search',great:'Great match',close:'Close match',others:'Other homes',
  noMatch:'No close matches yet — try widening your search. All homes are listed below.',setPrompt:'Tell us what you are looking for and we will show the best matches first.',setBtn:'Set my search',
  mySearch:'My Search',noCrit:'No search saved yet.',clientCrit:'Saved search (read-only)',bedsL:'Beds',bathsL:'Baths',citiesL:'Cities',priceL:'Max price',downL:'Max down',monthlyL:'Max monthly',sqftL:'Min sq ft'},
 es:{title:'¿Qué estás buscando?',sub:'Contesta unas preguntas rápidas y te mostraremos primero las casas que te quedan. Siempre podrás ver todas las casas.',
  step:'Paso',of:'de',next:'Siguiente',back:'Atrás',skip:'Omitir por ahora',saveBtn:'Ver mis casas ideales',any:'Cualquiera',
  qBeds:'¿Cuántas recámaras necesitas (mínimo)?',qBaths:'¿Cuántos baños (mínimo)?',qCities:'¿En qué ciudades o zonas? (elige las que quieras)',
  qBudget:'¿Qué se ajusta a tu presupuesto?',qPrice:'Precio máximo $',qDown:'Enganche máximo $',qMonthly:'Mensualidad máxima $',qMore:'¿Algo más?',qSqft:'Pies cuadrados mínimos (opcional)',
  rec:'Recomendadas para ti',all:'Todas las casas',edit:'Editar mi búsqueda',great:'Excelente opción',close:'Opción cercana',others:'Otras casas',
  noMatch:'Aún no hay opciones cercanas — amplía tu búsqueda. Todas las casas aparecen abajo.',setPrompt:'Dinos qué buscas y te mostraremos primero las mejores opciones.',setBtn:'Definir mi búsqueda',
  mySearch:'Mi Búsqueda',noCrit:'Aún no hay búsqueda guardada.',clientCrit:'Búsqueda guardada (solo lectura)',bedsL:'Recámaras',bathsL:'Baños',citiesL:'Ciudades',priceL:'Precio máx',downL:'Enganche máx',monthlyL:'Mensualidad máx',sqftL:'Pies² mín'}};
const st=k=>(SC_TXT[S.lang]||SC_TXT.en)[k];
const isClient=()=>Boolean(S.user&&S.user.role==='BUYER'&&!S.isAdmin());
const critOf=u=>{const bp=S.buyerProfile(u);const c=bp&&bp.searchCriteria;return c&&Object.keys(c).some(k=>k!=='updatedAt'&&c[k]!==''&&c[k]!=null&&!(Array.isArray(c[k])&&!c[k].length))?c:null;};
// Weights: down, monthly and cities matter most for owner-finance buyers, with beds/baths close behind.
const W={maxDown:25,maxMonthly:25,cities:20,beds:15,baths:12,maxPrice:5,minSqft:3};
function matchScore(l,c){if(!c)return null;let tot=0,got=0,fails=0;
 const add=(k,s)=>{tot+=W[k];got+=W[k]*s;if(s===0)fails++;};
 const money=(k,val)=>{const cap=+c[k];if(!cap)return;const v=(val||0)/100;if(!v){add(k,.5);return;}add(k,v<=cap?1:v<=cap*1.15?.5:0);};
 money('maxDown',l.downPayment);money('maxMonthly',l.monthlyPayment);money('maxPrice',l.askingPrice);
 if(c.cities&&c.cities.length)add('cities',c.cities.includes(l.city)?1:0);
 if(+c.beds){const b=l.beds;add('beds',b==null?.5:b>=+c.beds?1:b>=+c.beds-1?.5:0);}
 if(+c.baths){const b=l.baths;add('baths',b==null?.5:b>=+c.baths?1:b>=+c.baths-1?.5:0);}
 if(+c.minSqft){const q=l.sqft;add('minSqft',q==null?.5:q>=+c.minSqft?1:q>=+c.minSqft*.85?.5:0);}
 if(!tot)return null;const score=got/tot;
 return {score,level:score>=0.999?'GREAT':(score>=0.7&&fails<=1)?'CLOSE':null};}
const matchBadge=m=>m&&m.level?`<span class="match-badge ${m.level==='GREAT'?'great':'close'}">${m.level==='GREAT'?'⭐ '+st('great'):'👍 '+st('close')}</span>`:'';
function critSummary(c){if(!c)return `<p style="color:var(--muted)">${st('noCrit')}</p>`;const m=v=>'$'+(+v).toLocaleString();const r=[];
 if(+c.beds)r.push([st('bedsL'),c.beds+'+']);if(+c.baths)r.push([st('bathsL'),c.baths+'+']);if(c.cities&&c.cities.length)r.push([st('citiesL'),c.cities.join(', ')]);
 if(+c.maxPrice)r.push([st('priceL'),m(c.maxPrice)]);if(+c.maxDown)r.push([st('downL'),m(c.maxDown)]);if(+c.maxMonthly)r.push([st('monthlyL'),m(c.maxMonthly)]);if(+c.minSqft)r.push([st('sqftL'),(+c.minSqft).toLocaleString()]);
 return `<ul class="crit-list">${r.map(([a,b])=>`<li><span>${esc(a)}</span><b>${esc(b)}</b></li>`).join('')}</ul>`;}
function openCriteriaWizard(){if(!isClient())return;const cur=Object.assign({beds:'',baths:'',cities:[],maxPrice:'',maxDown:'',maxMonthly:'',minSqft:''},critOf(S.user)||{});
 const cities=[...new Set(S.data.listings.map(l=>l.city).filter(Boolean))].sort();let step=0;const N=5;
 const opt=(name,vals)=>`<div class="sc-opts">${vals.map(([v,lab])=>`<label class="sc-opt"><input type="radio" name="${name}" value="${v}" ${String(cur[name])===String(v)?'checked':''}><span>${lab}</span></label>`).join('')}</div>`;
 const steps=[
  ()=>`<h3>${st('qBeds')}</h3>${opt('beds',[['',st('any')],[1,'1+'],[2,'2+'],[3,'3+'],[4,'4+'],[5,'5+']])}`,
  ()=>`<h3>${st('qBaths')}</h3>${opt('baths',[['',st('any')],[1,'1+'],[1.5,'1.5+'],[2,'2+'],[3,'3+']])}`,
  ()=>`<h3>${st('qCities')}</h3><div class="sc-opts">${cities.map(c=>`<label class="sc-opt"><input type="checkbox" name="cities" value="${esc(c)}" ${cur.cities.includes(c)?'checked':''}><span>${esc(c)}</span></label>`).join('')}</div>`,
  ()=>`<h3>${st('qBudget')}</h3><label>${st('qDown')}<input name="maxDown" type="number" min="0" step="500" value="${esc(cur.maxDown)}" placeholder="${st('any')}"></label><label>${st('qMonthly')}<input name="maxMonthly" type="number" min="0" step="50" value="${esc(cur.maxMonthly)}" placeholder="${st('any')}"></label><label>${st('qPrice')}<input name="maxPrice" type="number" min="0" step="1000" value="${esc(cur.maxPrice)}" placeholder="${st('any')}"></label>`,
  ()=>`<h3>${st('qMore')}</h3><label>${st('qSqft')}<input name="minSqft" type="number" min="0" step="50" value="${esc(cur.minSqft)}" placeholder="${st('any')}"></label>`];
 const m=modal(`<div id="scWiz"></div>`);m.classList.add('sc-modal');
 const collect=()=>{const f=m.querySelector('#scF');if(!f)return;if(step===2){cur.cities=[...f.querySelectorAll('[name=cities]:checked')].map(i=>i.value);return;}const v=fd(f);Object.keys(v).forEach(k=>cur[k]=v[k]);};
 const draw=()=>{m.querySelector('#scWiz').innerHTML=`<h2>🏡 ${st('title')}</h2><p style="color:var(--muted);font-size:14px">${st('sub')}</p>
  <div class="sc-progress"><div style="width:${(step+1)/N*100}%"></div></div><div style="font-size:12px;color:var(--muted)">${st('step')} ${step+1} ${st('of')} ${N}</div>
  <form id="scF" class="sc-form" onsubmit="return false">${steps[step]()}</form>
  <div class="sc-nav"><button type="button" class="btn-card" id="scSkip">${st('skip')}</button><span style="flex:1"></span>${step?`<button type="button" class="btn-card" id="scBack">${st('back')}</button>`:''}<button type="button" class="btn-card primary" id="scNext">${step===N-1?st('saveBtn'):st('next')}</button></div>`;
  m.querySelector('#scSkip').onclick=()=>{S.markCriteriaPrompted();m.remove();};
  const b=m.querySelector('#scBack');if(b)b.onclick=()=>{collect();step--;draw();};
  m.querySelector('#scNext').onclick=()=>{collect();if(step<N-1){step++;draw();return;}S.saveSearchCriteria(cur);VIEW='REC';m.remove();if(tab!=='inventory')go('inventory');else render();};};
 draw();}
function maybePromptCriteria(){if(isClient()&&!critOf(S.user)){const bp=S.buyerProfile(S.user);if(!(bp&&bp.criteriaPrompted))setTimeout(openCriteriaWizard,120);}}
function cardsSection(L){
 if(!isClient())return `<div class="cards-grid">${L.map(l=>card(l)).join('')}</div>`;
 const c=critOf(S.user);
 const tog=`<div class="sc-toolbar"><div class="sc-toggle"><button type="button" data-view="REC" class="${VIEW==='REC'?'active':''}">⭐ ${st('rec')}</button><button type="button" data-view="ALL" class="${VIEW==='ALL'?'active':''}">${st('all')}</button></div><button type="button" class="btn-card" data-editsearch="1">✏️ ${st('edit')}</button></div>`;
 if(!c)return `${tog}<div class="sc-cta">🏡 ${st('setPrompt')} <button type="button" class="btn-card primary" data-editsearch="1">${st('setBtn')}</button></div><div class="cards-grid">${L.map(l=>card(l)).join('')}</div>`;
 const sc=L.map(l=>({l,m:matchScore(l,c)}));
 if(VIEW==='ALL')return `${tog}<div class="cards-grid">${sc.map(x=>card(x.l,x.m)).join('')}</div>`;
 const rec=sc.filter(x=>x.m&&x.m.level).sort((a,b)=>b.m.score-a.m.score),rest=sc.filter(x=>!(x.m&&x.m.level));
 return `${tog}<h3 class="sc-h">⭐ ${st('rec')} (${rec.length})</h3>${rec.length?`<div class="cards-grid">${rec.map(x=>card(x.l,x.m)).join('')}</div>`:`<p class="sc-cta">${st('noMatch')}</p>`}
  <h3 class="sc-h">${st('others')} (${rest.length})</h3><div class="cards-grid">${rest.map(x=>card(x.l,x.m)).join('')}</div>`;}
window.__sc={matchScore,critOf};


// Optional bilingual hook: public_title written as "English hook | Spanish hook" shows a highlight line. Plain titles ("Home on X St") show nothing.
function hookText(l){const t=String((l&&l.publicTitle)||'');if(t.indexOf(' | ')<0)return '';const [en,es]=t.split(' | ');let h=(S.lang==='es'?(es||en):en)||'';h=h.trim();const num=String((l&&l.address)||'').match(/^\s*(\d+)/);if(num&&new RegExp('\\b'+num[1]+'\\b').test(h))return '';return h.slice(0,80);}
const hookHtml=l=>{const h=hookText(l);return h?`<p class="hook-line" style="margin:4px 0 6px;font-weight:700;color:#b45309">✨ ${esc(h)}</p>`:'';};
function guestShare(l){
  const ph=(l.photoUrls&&l.photoUrls.length)?l.photoUrls:[l.photoUrl||'listing-placeholder.svg'];
  const alt=partialAddr(l);
  return `<section class="share-view">
    <div class="share-toolbar"><button type="button" class="btn-card" data-shareclear="1">${tr('share.back')}</button></div>
    <article class="card share-card">
      ${galleryHtml(ph,alt)}
      <div class="share-head"><h2 class="share-addr">📍 ${alt}</h2></div>${factChips(l)}${hookHtml(l)}
      ${streetHtml(l)}${nearHtml(l)}
      ${actionRow(l)}
      <div class="share-cta">
        <h3>${tr('guestModalTitle')}</h3>
        <p>${tr('guestModalBody')}</p>
        <div class="share-cta-actions">
          <button type="button" class="btn-card primary" data-register="1">${tr('guestCreateBtn')}</button>
          <button type="button" class="btn-card" data-login="1">${tr('guestLoginBtn')}</button>
        </div>
      </div>
    </article>
    ${contactBar(l)}
  </section>`;
}
function shareMissingNotice(){
  const id=shareId();
  if(!id||resetQueryActive()||S.listing(id))return '';
  return `<div class="share-notice" role="status">${tr('share.missing')}</div>`;
}
function inventory(){
  const sid=shareId();
  if(sid&&!S.user&&!resetQueryActive()){
    const shared=S.listing(sid);
    if(shared)return guestShare(shared);
  }
  const all=S.data.listings,L=filtered();
  const es=S.lang==='es';
  const sel=(n,opts,lab)=>`<select name="${n}" class="filter-select"><option value="">${lab}</option>${opts.map(o=>`<option value="${esc(o[0]??o)}" ${F[n]==(o[0]??o)?'selected':''}>${esc(o[1]??o)}</option>`).join('')}</select>`;
  const nAv=all.filter(l=>l.status==='AVAILABLE').length,nCs=all.filter(l=>l.status==='COMING_SOON').length;
  const downs=all.map(l=>l.downPayment).filter(x=>x>0),minDown=downs.length?Math.min(...downs):0;
  const dv=F.maxDown||40000,mv=F.maxMonthly||3000;
  const chips=[['ALL',(es?'Todas':'All Active Homes')+` (${all.length})`],['AVAILABLE',`✅ ${es?'Disponibles':'Available Only'} (${nAv})`]]
    .concat(!limited()?[['LOW_DOWN',`🔥 ${es?'Enganche':'Down'} ≤ $10,000`],['LOW_MONTHLY',`💳 ${es?'Mensualidad':'Monthly'} ≤ $1,500`],['BEDS_3',`🛏️ 3+ ${es?'Recámaras':'Bedrooms'}`]]:[])
    .concat([['COMING_SOON',`⏳ ${es?'Próximamente':'Coming Soon'} (${nCs})`]]);
  const guestNotice=!S.user?`<div class="guest-notice-compact show-phone" role="note"><span>🔒 ${es?'Crea tu cuenta gratis para ver precios y direcciones':'Create a free account to see prices and addresses'}</span><button type="button" class="btn-card primary" data-login="1">${es?'Entrar':'Sign in'}</button></div><div class="card guest-notice hide-phone" style="padding:12px 16px;margin-bottom:14px;background:linear-gradient(135deg,#1e293b,#0f172a);color:#fff;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
    <div style="max-width:560px"><div style="font-weight:700;color:#f8d57e;margin-bottom:3px">🔒 ${tr('guestBannerTitle')}</div><div style="font-size:12.5px;color:#e2e8f0">${tr('guestBannerBody')}</div></div>
    <button data-register="1" class="btn-card primary" style="flex:0 0 auto">${tr('guestBannerBtn')}</button></div>`:'';
  return `<section class="hero-banner hide-phone"><div class="hero-inner"><div class="hero-copy"><h2>${es?'El Portafolio Premier de Owner-Finance en Oklahoma':"Oklahoma's Premier Owner-Finance Portfolio"}</h2>
    <p>${es?'Casas con financiamiento del dueño en Oklahoma City, Del City, Midwest City, Yukon y alrededores.':'Owner-financed homes across Oklahoma City, Del City, Midwest City, Yukon, and surrounding communities.'}</p></div>
    <div class="hero-stats"><div class="stat-box"><div class="stat-num">${all.length}</div><div class="stat-lbl">${es?'Casas Activas':'Active Homes'}</div></div>
    <div class="stat-box"><div class="stat-num">${nAv}</div><div class="stat-lbl">${es?'Disponibles':'Available Now'}</div></div>
    ${!limited()&&minDown?`<div class="stat-box"><div class="stat-num">$${(minDown/100000).toFixed(1)}k+</div><div class="stat-lbl">${es?'Enganche Mín':'Min Down'}</div></div>`:''}</div></div></section>
  <form id="filters" class="interactive-controls" onsubmit="return false"><div class="filter-row">
   <div class="search-box"><input name="q" enterkeyhint="search" autocomplete="off" placeholder="${!limited()?tr('searchPlaceholder'):tr('searchPlaceholderGuest')}" value="${esc(F.q)}"></div>${(()=>{const o=[['newest',tr('sortNewest')],['cityAz',tr('sortCityAz')]].concat(!limited()?[['priceAsc',tr('sortPriceAscL')],['priceDesc',tr('sortPriceDescL')],['downAsc',tr('sortDownAscL')],['monthlyAsc',tr('sortMonthlyAscL')]]:[]);const cur=o.some(x=>x[0]===F.sort)?F.sort:'newest';return `<select name="sort" class="filter-select sort-select" aria-label="${tr('sortBy')}" title="${tr('sortBy')}">${o.map(([v,t])=>`<option value="${v}" ${cur===v?'selected':''}>${esc(tr('sortBy'))}: ${esc(t)}</option>`).join('')}</select>`})()}
   ${!limited()?`<div class="slider-group">${tr('maxDown').replace(' $','')}: <b>${dv>=40000?(es?'Cualquiera':'Any'):'$'+(+dv).toLocaleString()}</b><input type="range" name="maxDownR" min="3000" max="40000" step="500" value="${dv}"></div>
   <div class="slider-group">${tr('maxMonthly').replace(' $','')}: <b>${mv>=3000?(es?'Cualquiera':'Any'):'$'+(+mv).toLocaleString()}</b><input type="range" name="maxMonthlyR" min="800" max="3000" step="50" value="${mv}"></div>
   ${sel('beds',[1,2,3,4,5].map(n=>[n,n+tr('bedsPlus')]),tr('beds'))}${sel('status',S.STATUSES.map(s=>[s,S.statusText(s)]),tr('status'))}`:''}</div>
   <div class="quick-chips">${chips.map(([k,v])=>`<button type="button" class="chip ${CHIP===k?'active':''}" data-chip="${k}">${v}</button>`).join('')}</div></form>
  <div class="workspace-split${MAPOPEN?' map-open':''}"><div class="map-pane"><div id="inventory-map"></div>${areaBar()}</div>
   <div class="cards-pane">${shareMissingNotice()}${guestNotice}<div class="cards-toolbar"><b style="font-size:14px">${L.length} ${tr('homesCount')}</b>${AREA.client?`<button type="button" class="btn-card" data-resetarea="1">${esc(tr('map.resetArea'))}</button>`:''}<span class="tip-mouse" style="font-size:12px;color:var(--muted)">💡 ${es?'Usa ‹ › en la foto para ver la galería':'Click ‹ › on any photo to swipe the gallery'}</span><span class="tip-touch" style="font-size:12px;color:var(--muted)">👆 ${es?'Desliza la foto para ver más':'Swipe a photo to see more'}</span><button type="button" class="map-toggle" data-maptoggle="1" aria-expanded="${MAPOPEN?'true':'false'}">🗺️ ${MAPOPEN?(es?'Ocultar mapa':'Hide map'):(es?'Ver mapa':'Show map')}</button></div>
   ${cardsSection(L)}</div></div>
  ${S.user?`<div class="compare-tray ${CMP.size?'show':''}"><span>⚖️ <b>${CMP.size}</b> ${es?'casas para comparar':'homes selected to compare'}</span><button type="button" class="btn-card primary" data-cmpopen="1">${es?'Comparar':'Compare Side-by-Side'}</button><button type="button" class="btn-card" data-cmpclear="1">${es?'Limpiar':'Clear'}</button></div>`:''}`;}


function todayApptHtml(listingId){
  const times=(S.todayApprovedForListing?S.todayApprovedForListing(listingId):[])||[];
  if(!times.length)return '';
  const label=S.lang==='es'?'Citas de hoy (aprobadas)':"Today's approved showings";
  const bits=times.map(t=>esc(S.formatShowingTimeOnly?S.formatShowingTimeOnly(t):t));
  const dayLabel=esc(S.chicagoYmd?S.chicagoYmd():'');
  return `<div class="appt-today" title="${label}"><span class="appt-today-label">📅 ${label}</span><span class="appt-today-day">${dayLabel}</span><span class="appt-today-times">${bits.join(' · ')}</span></div>`;
}

function tenureHtml(l){
  if(!S.user||!l||typeof S.listingTenure!=='function')return '';
  const info=S.listingTenure(l);
  if(!info||!info.text)return '';
  const kind=info.kind==='active'||info.kind==='pending'||info.kind==='sold'?info.kind:'sold';
  const sub=info.sub?`<span class="tenure-sub">${esc(info.sub)}</span>`:'';
  return `<div class="tenure-note tenure-${kind}"><span class="tenure-main">${esc(info.text)}</span>${sub}</div>`;
}

// Short "days active" pill for cards (replaces the long "Activo desde …" note on cards; the detail view keeps the full note).
function daysPill(l){
  if(!l||typeof S.listingTenureDays!=='function')return '';
  const t=S.listingTenureDays(l);if(!t||t.days==null||t.days<0)return '';
  const es=S.lang==='es',d=Math.round(t.days);
  const txt=t.kind==='pending'?(es?(d===0?'Pendiente hoy':`Pendiente ${d} ${d===1?'día':'días'}`):(d===0?'Pending today':`Pending ${d} ${d===1?'day':'days'}`))
    :(es?(d===0?'Activa hoy':`Activa ${d} ${d===1?'día':'días'}`):(d===0?'Active today':`Active ${d} ${d===1?'day':'days'}`));
  return `<span class="days-pill days-${t.kind}">⏱ ${esc(txt)}</span>`;
}
/* v41 (share): "Compartir" on every card and home detail, for every role (guests too). Opaque link only, guest-safe text. */
const SHARE_BASE='https://legacyownerfinance.net/?p=';
function shareLinkOf(id){return SHARE_BASE+encodeURIComponent(String(id||''));}
function shareTextOf(l){ // city/area + bd/ba + Owner finance. Never a price or a house number.
  const es=S.lang==='es',place=[l.area||l.neighborhood||'',l.city||''].map(x=>String(x||'').trim()).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(', ');
  const bb=[l.beds!=null&&l.beds!==''?`${l.beds} ${es?'rec':'bd'}`:'',l.baths!=null&&l.baths!==''?`${l.baths} ${es?'baños':'ba'}`:''].filter(Boolean).join(' / ');
  return `🏡 ${es?'Casa':'Home'}${place?(es?' en ':' in ')+place:''}${bb?' · '+bb:''} · Owner finance${es?' (financiamiento del dueño)':''}`;
}
const shareBtn=(id,cls)=>`<button type="button" class="${cls||'btn-card'} share-btn" data-sharehome="${esc(id)}" title="${S.lang==='es'?'Compartir':'Share'}" aria-label="${S.lang==='es'?'Compartir esta casa':'Share this home'}">📤${cls&&cls.indexOf('icon-circle-btn')>=0?'':' '+(S.lang==='es'?'Compartir':'Share')}</button>`;
const isPhoneShare=()=>{try{return matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);}catch(e){return false;}};
let qrLoading=null;
function loadQr(){if(window.qrcode)return Promise.resolve();if(!qrLoading)qrLoading=new Promise((res,rej)=>{const s=document.createElement('script');s.src='qrcode.min.js?v=20261125share1';s.onload=()=>res();s.onerror=()=>{qrLoading=null;rej(new Error('qr'));};document.head.appendChild(s);});return qrLoading;}
function openShareSheet(l){
  const es=S.lang==='es',url=shareLinkOf(l.id),text=shareTextOf(l),full=`${text}\n${url}`,enc=encodeURIComponent;
  const subj=es?'Mira esta casa · Legacy Owner Finance':'Check out this home · Legacy Owner Finance';
  const links=[
    ['wa','🟢','WhatsApp',`https://wa.me/?text=${enc(full)}`],
    ['sms','💬',es?'Mensaje de texto':'Text message',`sms:?&body=${enc(full)}`],
    ['mail','✉️',es?'Correo':'Email',`mailto:?subject=${enc(subj)}&body=${enc(full)}`],
    ['fb','📘','Facebook',`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
  ];
  const m=modal(`<div class="share-sheet" role="dialog" aria-label="${es?'Compartir casa':'Share home'}"><h2>📤 ${es?'Compartir esta casa':'Share this home'}</h2>
    <p class="share-text">${esc(text)}</p>
    <div class="share-link-row"><input type="text" readonly value="${esc(url)}" aria-label="${es?'Enlace':'Link'}" class="share-url"><button type="button" class="btn-card primary" data-sharecopy="1">🔗 ${es?'Copiar enlace':'Copy link'}</button></div>
    <div class="share-grid">${links.map(([k,i,lb,h])=>`<a class="btn-card share-opt" data-shareopt="${k}" href="${esc(h)}" ${k==='sms'||k==='mail'?'':'target="_blank" rel="noopener"'}>${i} ${esc(lb)}</a>`).join('')}${navigator.share?`<button type="button" class="btn-card share-opt" data-sharenative="1">📱 ${es?'Más opciones…':'More options…'}</button>`:''}</div>
    <div class="share-qr"><div class="share-qr-box" aria-label="QR">…</div><small>${es?'Escanea con otro teléfono para abrir la casa.':'Scan with another phone to open the home.'}</small></div></div>`);
  const box=m.querySelector('.share-qr-box');
  loadQr().then(()=>{try{const q=window.qrcode(0,'M');q.addData(url);q.make();box.innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true,alt:'QR',title:url});}catch(e){box.textContent='';}}).catch(()=>{box.closest('.share-qr').remove();});
  m.addEventListener('click',async e=>{
    const c=e.target.closest('[data-sharecopy]');if(c){e.preventDefault();try{await copyText(url);c.textContent=es?'✅ Copiado':'✅ Copied';setTimeout(()=>{if(c.isConnected)c.textContent='🔗 '+(es?'Copiar enlace':'Copy link');},1600);}catch(_){const i=m.querySelector('.share-url');if(i){i.focus();i.select();}}return;}
    const n=e.target.closest('[data-sharenative]');if(n){e.preventDefault();try{await navigator.share({title:subj,text,url});}catch(_){}return;}
  });
  const inp=m.querySelector('.share-url');if(inp)inp.addEventListener('focus',()=>inp.select());
}
async function shareHome(id){
  const l=S.listing&&S.listing(id);if(!l)return;
  const url=shareLinkOf(l.id),text=shareTextOf(l);
  if(navigator.share&&isPhoneShare()){try{await navigator.share({title:'Legacy Owner Finance',text,url});return;}catch(e){if(e&&e.name==='AbortError')return;}}
  openShareSheet(l);
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-sharehome]');if(!b)return;e.preventDefault();e.stopPropagation();shareHome(b.dataset.sharehome);},true);
function card(l,mt){
  const ph=(l.photoUrls&&l.photoUrls.length)?l.photoUrls:[l.photoUrl||'listing-placeholder.svg'],i=(PIDX[l.id]||0)%ph.length,multi=ph.length>1;
  const media=badgeHtml=>`<div class="card-media">${badgeHtml}<img src="${esc(cardImg(ph[i]))}" data-img="${l.id}" referrerpolicy="no-referrer" loading="lazy" onerror="window.imgFallback&&window.imgFallback(this)" data-open="${l.id}" style="cursor:pointer">
    ${multi?`<button type="button" class="carousel-btn prev" data-prev="${l.id}">‹</button><button type="button" class="carousel-btn next" data-next="${l.id}">›</button>`:''}<span class="photo-counter" data-cnt="${l.id}">📷 ${i+1} / ${ph.length}</span>`;
  if(limited()){
    return `<article class="prop-card" data-card="${l.id}">${media(`<span class="badge-top-left" style="background:#0f172a">🔒 ${S.lang==='es'?'Vista Previa':'Guest Preview'}</span>`)}</div>
      <div class="card-body"><p class="addr-line">📍 ${partialAddr(l)}</p>${daysPill(l)?`<div class="guest-pill-row">${daysPill(l)}</div>`:''}${hookHtml(l)}
      ${todayApptHtml(l.id)}
      <div class="card-actions"><button type="button" class="btn-card primary" data-open="${l.id}">${S.lang==='es'?'Ver casa':'View home'}<span class="btn-extra"> · ${ph.length} ${tr('photosCount')}</span></button>${shareBtn(l.id,'btn-card share-card-btn')}</div></div></article>`;
  }
  const col=({AVAILABLE:'#16a34a',COMING_SOON:'#2563eb',SOLD:'#475569',CLOSED:'#475569'})[l.status]||'#d97706';
  return `<article class="prop-card" data-card="${l.id}">${media(`<span class="badge-top-left" style="background:${col}">${esc(S.statusText?S.statusText(l.status):l.status)}</span>`)}
    <div class="card-top-actions"><button type="button" class="icon-circle-btn" title="${esc(tr('compare'))}" data-compare="${l.id}">${CMP.has(l.id)?'✅':'⚖️'}</button><button type="button" class="icon-circle-btn" title="${esc(tr('favorite'))}" data-fav="${l.id}">${S.isFavorite(l.id)?'❤️':'🤍'}</button>${shareBtn(l.id,'icon-circle-btn')}</div></div>
    <div class="card-body">${matchBadge(mt)}${hookHtml(l)}<div class="price-strip">${daysPill(l)}<span class="main-price">${S.money(l.askingPrice)}</span><span class="monthly-pill">${S.money(l.monthlyPayment)}${tr('perMo')}</span></div>
    <p class="addr-line">${title(l)}</p>
    <div class="down-box down-only"><span>${tr('down')}</span><b>${S.money(l.downPayment)}</b></div>
    <div class="card-facts"><span>🛏️ <b>${esc(l.beds??'—')}</b> ${tr('bdShort')}</span><span>🛁 <b>${esc(l.baths??'—')}</b> ${tr('baShort')}</span>${l.sqft?`<span>📐 <b>${(+l.sqft).toLocaleString()}</b> ${tr('sqftUnit')}</span>`:''}</div>
    ${listingTracker(l)}
    ${todayApptHtml(l.id)}
    <div class="card-actions"><button type="button" class="btn-card primary" data-open="${l.id}">${S.lang==='es'?'Ver Detalles':'View Details'}</button>${mapsBtn(l)}${S.isAdmin()&&S.caps&&S.caps.ready?`<button type="button" class="btn-card" data-activity="${esc(l.id)}">${tr('activity.button')}</button>`:''}</div></div></article>`;
}

/* ---- Favoritas view (UI only: reads S.data.favorites, removes with the same S.toggleFavorite) ---- */
function favRow(l){
  const es=S.lang==='es',lim=limited(),ph=(l.photoUrls&&l.photoUrls.length)?l.photoUrls[0]:(l.photoUrl||'listing-placeholder.svg');
  return `<article class="fav-row" data-card="${l.id}"><button type="button" class="fav-thumb" data-open="${l.id}" aria-label="${es?'Ver casa':'View home'}"><img src="${esc(cardImg(ph))}" alt="" referrerpolicy="no-referrer" loading="lazy" onerror="window.imgFallback&&window.imgFallback(this)"></button>
   <div class="fav-info" data-open="${l.id}" role="button" tabindex="0">${badge(l.status)}<p class="fav-addr">${lim?'📍 '+partialAddr(l):title(l)}</p>${lim?daysPill(l):''}${!lim?`<p class="fav-price">${daysPill(l)}<b>${S.money(l.askingPrice)}</b> · ${S.money(l.monthlyPayment)}${tr('perMo')}</p><p class="fav-facts">${esc(l.beds??'—')} ${tr('bdShort')} · ${esc(l.baths??'—')} ${tr('baShort')} · ${tr('down')} ${S.money(l.downPayment)}</p>`:''}</div>
   ${lim?'':mapsBtn(l,true)}
   <button type="button" class="fav-heart" data-fav="${l.id}" aria-label="${es?'Quitar de favoritas':'Remove from favorites'}" title="${es?'Quitar de favoritas':'Remove from favorites'}">❤️</button></article>`;
}
function favoritesView(){
  const es=S.lang==='es';
  if(!S.user)return `<section class="fav-view"><div class="card fav-empty"><div class="fav-empty-i" aria-hidden="true">❤️</div><h2>${es?'Tus casas favoritas':'Your favorite homes'}</h2><p>${es?'Entra o crea tu cuenta gratis para guardar casas y verlas aquí.':'Sign in or create a free account to save homes and see them here.'}</p><div class="fav-empty-acts"><button type="button" class="btn-card primary" data-login="1">${es?'Entrar':'Sign in'}</button><button type="button" class="btn-card" data-register="1">${es?'Crear cuenta':'Create account'}</button></div></div></section>`;
  const seen=new Set(),L=S.data.favorites.filter(f=>f.userId===S.user.id).slice().sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||''))).map(f=>S.listing(f.listingId)).filter(l=>l&&!seen.has(l.id)&&seen.add(l.id));
  const modes=[['list','☰',es?'Lista':'List'],['g2','▦',es?'Cuadrícula 2':'Grid 2'],['g1','▭',es?'Cuadrícula 1':'Grid 1']];
  const seg=`<div class="fav-seg" role="group" aria-label="${es?'Cómo ver':'View as'}">${modes.map(([k,i,t])=>`<button type="button" data-favmode="${k}" class="${FAVMODE===k?'active':''}" aria-pressed="${FAVMODE===k?'true':'false'}"><span aria-hidden="true">${i}</span> ${esc(t)}</button>`).join('')}</div>`;
  const head=`<div class="fav-head"><h2>❤️ ${es?'Mis Favoritas':'My Favorites'} <span class="fav-n">(${L.length})</span></h2>${L.length?seg:''}</div>`;
  if(!L.length)return `<section class="fav-view">${head}<div class="card fav-empty"><div class="fav-empty-i" aria-hidden="true">🤍</div><h3>${es?'Aún no tienes casas favoritas':"You don't have any favorite homes yet"}</h3><p>${es?'Toca 🤍 en cualquier casa para guardarla aquí y encontrarla rápido.':'Tap 🤍 on any home to save it here and find it fast.'}</p><div class="fav-empty-acts"><button type="button" class="btn-card primary" data-tabbar="home">🏠 ${es?'Ver casas':'Browse homes'}</button></div></div></section>`;
  const body=FAVMODE==='list'?`<div class="fav-list">${L.map(favRow).join('')}</div>`:`<div class="cards-grid">${L.map(l=>card(l)).join('')}</div>`;
  return `<section class="fav-view fav-${FAVMODE}">${head}${body}</section>`;
}

/* ---- Mapa view: full-screen map only; tapping a pin opens a small card over the map (UI only) ---- */
function activeFilterCount(){
  let n=0;
  if(F.q)n++;if(F.city)n++;if(F.area)n++;if(F.beds)n++;if(F.baths)n++;if(F.status)n++;
  if(!limited()){if(F.maxDown)n++;if(F.maxMonthly)n++;if(F.maxPrice)n++;if(CHIP==='LOW_DOWN'||CHIP==='LOW_MONTHLY'||CHIP==='BEDS_3')n++;}
  if(!F.status&&CHIP&&CHIP!=='AVAILABLE'&&CHIP!=='LOW_DOWN'&&CHIP!=='LOW_MONTHLY'&&CHIP!=='BEDS_3')n++;
  return n;
}
function listingCities(){const s=new Set();(S.data.listings||[]).forEach(l=>{const c=String(l.city||'').trim();if(c)s.add(c);});return[...s].sort((a,b)=>a.localeCompare(b,'es'));}
function listingAreas(){
  const known=['N','S','E','W'],have=new Set();
  (S.data.listings||[]).forEach(l=>(l.areas||[]).forEach(a=>{if(a)have.add(String(a));}));
  const fromData=known.filter(a=>have.has(a)).concat([...have].filter(a=>!known.includes(a)).sort((a,b)=>a.localeCompare(b,'es')));
  return fromData.length?fromData:known;
}
function areaLabel(a){return tr('area.'+String(a).toLowerCase())!==('area.'+String(a).toLowerCase())?tr('area.'+String(a).toLowerCase()):a;}
function mapFiltStatusValue(){if(F.status)return F.status;if(CHIP==='AVAILABLE'||CHIP==='COMING_SOON')return CHIP;return '';}
function clearMapFilters(){F.q='';F.city='';F.area='';F.beds='';F.baths='';F.maxDown='';F.maxMonthly='';F.maxPrice='';F.status='';CHIP='AVAILABLE';}
function applyMapFiltForm(form){
  if(!form)return;
  const v=fd(form);
  if('maxDownR' in v){v.maxDown=+v.maxDownR>=40000?'':v.maxDownR;delete v.maxDownR;}
  if('maxMonthlyR' in v){v.maxMonthly=+v.maxMonthlyR>=3000?'':v.maxMonthlyR;delete v.maxMonthlyR;}
  if('maxPriceR' in v){v.maxPrice=+v.maxPriceR>=500000?'':v.maxPriceR;delete v.maxPriceR;}
  if('status' in v){
    if(v.status==='AVAILABLE'){F.status='';CHIP='AVAILABLE';}
    else if(v.status==='COMING_SOON'){F.status='';CHIP='COMING_SOON';}
    else if(v.status){F.status=v.status;CHIP='ALL';}
    else{F.status='';CHIP='ALL';}
  }
  ['city','area','beds','baths','maxDown','maxMonthly','maxPrice'].forEach(k=>{if(k in v)F[k]=v[k];});
}
function updateMapChrome(){
  const n=filtered().length,nFilt=activeFilterCount(),es=S.lang==='es';
  const count=document.querySelector('.lof-map-count');if(count)count.textContent='🏠 '+n+' '+tr('homesCount');
  const btn=document.querySelector('.lof-map-filt');
  if(btn){let b=btn.querySelector('.lof-mf-badge');if(nFilt){if(!b){b=document.createElement('span');b.className='lof-mf-badge';btn.appendChild(b);}b.textContent=nFilt>9?'9+':String(nFilt);}else if(b)b.remove();}
  const empty=document.querySelector('.lof-map-empty');if(empty)empty.hidden=n>0;
}
function refreshFullMapPins(fit){
  closeMapPop();
  if(!map||tab!=='map'){updateMapChrome();return;}
  if(map.__lofCluster){try{map.removeLayer(map.__lofCluster);}catch(e){}map.__lofCluster=null;}
  Object.values(window.__lofFullMarks||{}).forEach(m=>{try{map.removeLayer(m);}catch(e){}});
  clearSchoolLayer(map);
  const built=listingMarkers(filtered(),{onClick:l=>showMapPop(l.id)});
  window.__lofFullMarks=built.marks;
  mountMarkers(map,built);
  if(fit&&built.pts.length)map.fitBounds(built.pts,{padding:[40,40],maxZoom:18,animate:false});
  if(map){const c=map.getCenter();MAPVIEW={c:[c.lat,c.lng],z:map.getZoom()};}
  updateMapChrome();
}
function mapFiltPanel(){
  const es=S.lang==='es',sel=(n,opts,cur,lab)=>`<label class="lof-mf-field"><span>${lab}</span><select name="${n}">${opts.map(o=>`<option value="${esc(o[0])}" ${String(cur)===String(o[0])?'selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`;
  const any=tr('filter.any');
  const cities=[['',tr('filter.allCities')]].concat(listingCities().map(c=>[c,c]));
  const areas=[['',tr('filter.allAreas')]].concat(listingAreas().map(a=>[a,areaLabel(a)]));
  const beds=[['',any]].concat([1,2,3,4,5].map(n=>[n,n+tr('bedsPlus')]));
  const baths=[['',any]].concat([[1,'1'+tr('bathsPlus')],[1.5,'1.5'+tr('bathsPlus')],[2,'2'+tr('bathsPlus')],[3,'3'+tr('bathsPlus')]]);
  const guest=limited();
  const statuses=[['',tr('filter.allStatuses')]].concat((guest?['AVAILABLE','COMING_SOON']:S.STATUSES).map(s=>[s,S.statusText(s)]));
  let money='';
  if(!guest){
    const pv=F.maxPrice||500000,dv=F.maxDown||40000,mv=F.maxMonthly||3000;
    const lab=(kind,v,cap,esAny=es?'Cualquiera':'Any')=>`${kind}: <b>${+v>=cap?esAny:'$'+(+v).toLocaleString()}</b>`;
    money=`<label class="lof-mf-field lof-mf-span">${lab(tr('maxPrice').replace(' $',''),pv,500000)}<input type="range" name="maxPriceR" min="25000" max="500000" step="5000" value="${pv}"></label>
      <label class="lof-mf-field lof-mf-span">${lab(tr('maxDown').replace(' $',''),dv,40000)}<input type="range" name="maxDownR" min="3000" max="40000" step="500" value="${dv}"></label>
      <label class="lof-mf-field lof-mf-span">${lab(tr('maxMonthly').replace(' $',''),mv,3000)}<input type="range" name="maxMonthlyR" min="800" max="3000" step="50" value="${mv}"></label>`;
  }
  return `<div class="lof-mf-bg" data-mapfiltclose="1"></div>
    <form id="mapFilt" class="lof-mf-sheet" onsubmit="return false" aria-label="${esc(tr('filter.filters'))}">
      <div class="lof-mf-head"><b>${tr('filter.filters')}</b><button type="button" class="lof-mf-x" data-mapfiltclose="1" aria-label="${esc(tr('menu.close'))}">✕</button></div>
      <div class="lof-mf-grid">${sel('city',cities,F.city,tr('city'))}${sel('area',areas,F.area,tr('area'))}${sel('beds',beds,F.beds,tr('beds'))}${sel('baths',baths,F.baths,tr('baths'))}${sel('status',statuses,mapFiltStatusValue(),tr('status'))}${money}</div>
      <div class="lof-mf-acts"><button type="button" class="btn-card" data-mapfiltclear="1">${tr('filter.clear')}</button><button type="submit" class="btn-card primary" data-mapfiltapply="1">${tr('filter.apply')}</button></div>
    </form>`;
}
function mapEmptyNote(){
  const es=S.lang==='es';
  return `<div class="lof-map-empty" ${filtered().length?'hidden':''}><div class="lof-map-empty-card"><p>${tr('filter.noMatch')}</p><button type="button" class="btn-card primary" data-mapfiltclear="1">${tr('filter.clear')}</button></div></div>`;
}
function mapView(){
  const es=S.lang==='es',n=filtered().length,nFilt=activeFilterCount();
  const badge=nFilt?`<span class="lof-mf-badge">${nFilt>9?'9+':nFilt}</span>`:'';
  return `<section class="lof-mapview" aria-label="${es?'Mapa de casas':'Homes map'}"><div id="full-map"></div>${areaBar()}
   <div class="lof-map-top"><span class="lof-map-count">🏠 ${n} ${tr('homesCount')}</span><button type="button" class="lof-map-filt" data-mapfilt="1" aria-expanded="${MAPFILT?'true':'false'}" aria-controls="mapFilt">${tr('filter.filters')}${badge}</button><button type="button" class="lof-map-list" data-tabbar="home">☰ ${es?'Ver lista':'List view'}</button></div>
   <div class="lof-mappop" aria-live="polite"></div>${mapEmptyNote()}${MAPFILT?mapFiltPanel():''}</section>`;
}
function mapPopHtml(l){
  const es=S.lang==='es',lim=limited(),ph=(l.photoUrls&&l.photoUrls.length)?l.photoUrls[0]:(l.photoUrl||'listing-placeholder.svg');
  const n=(l.photoUrls&&l.photoUrls.length)||0;
  return `<div class="lof-mappop-card" role="dialog" aria-label="${es?'Casa seleccionada':'Selected home'}">
   <div class="lof-mappop-hero"><button type="button" class="lof-mappop-img" data-open="${l.id}" aria-label="${es?'Ver casa':'View home'}"><img src="${esc(cardImg(ph))}" alt="" referrerpolicy="no-referrer" onerror="window.imgFallback&&window.imgFallback(this)">${n?`<span class="lof-mappop-n">📷 ${n}</span>`:''}</button>
   <button type="button" class="lof-mappop-x" data-mappopclose="1" aria-label="${es?'Cerrar':'Close'}">✕</button></div>
   <div class="lof-mappop-body">${badge(l.status)}<p class="lof-mappop-addr">${lim?'📍 '+partialAddr(l):title(l)}</p>
    ${!lim?`<p class="lof-mappop-price"><b>${S.money(l.askingPrice)}</b> · ${S.money(l.monthlyPayment)}${tr('perMo')}</p><p class="lof-mappop-facts">${tr('down')} ${S.money(l.downPayment)} · ${esc(l.beds??'—')} ${tr('bdShort')} · ${esc(l.baths??'—')} ${tr('baShort')}</p>`:`<p class="lof-mappop-lock">🔒 ${es?'Crea tu cuenta gratis para ver precio y dirección':'Create a free account to see price and address'}</p>`}
    <div class="lof-mappop-acts"><button type="button" class="btn-card primary" data-open="${l.id}">🏠 ${es?'Ver casa':'View home'}</button>${lim?'':mapsBtn(l,true)}${!S.user?`<button type="button" class="btn-card" data-register="1">${es?'Crear cuenta':'Create account'}</button>`:''}</div>${streetHtml(l)}${nearHtml(l)}</div></div>`;
}
function markPin(id){
  const v=document.querySelector('.lof-mapview');if(!v)return;
  v.querySelectorAll('.leaflet-marker-icon.lof-pin-on').forEach(x=>x.classList.remove('lof-pin-on'));
  if(!id)return;
  const m=window.__lofFullMarks&&window.__lofFullMarks[id];if(!m)return;
  const paint=()=>{const el=m.getElement&&m.getElement();if(el)el.classList.add('lof-pin-on');};
  const cluster=map&&map.__lofCluster;
  if(cluster&&cluster.zoomToShowLayer){try{cluster.zoomToShowLayer(m,paint);}catch(e){paint();}}
  paint();
  setTimeout(paint, 280);
}
function showMapPop(id){const l=S.listing(id),box=document.querySelector('.lof-mappop');if(!l||!box)return;MAPPOP=id;box.innerHTML=mapPopHtml(l);markPin(id);mountAllNear(box);}
function closeMapPop(){MAPPOP='';const box=document.querySelector('.lof-mappop');if(box)box.innerHTML='';markPin('');}
function sizeMapView(){
  const v=document.querySelector('.lof-mapview');if(!v)return;
  const m=document.querySelector('#app-root main'),tb=document.querySelector('.tab-bar');
  const top=m?Math.max(0,Math.round(m.getBoundingClientRect().top+(window.scrollY||0))):0;
  const bot=tb&&getComputedStyle(tb).display!=='none'?Math.round(tb.getBoundingClientRect().height):0;
  v.style.top=top+'px';v.style.bottom=bot+'px';if(map)map.invalidateSize({pan:false});
}
function drawFullMap(){
  const el=$('#full-map');if(!window.L||!el)return;
  const hd=document.querySelector('.app-header');if(hd)hd.classList.remove('is-hidden','is-compact');
  sizeMapView();
  map=L.map(el,{zoomControl:true,maxZoom:19});mountBasemap(map);
  const built=listingMarkers(filtered(),{onClick:l=>showMapPop(l.id)});
  window.__lofFullMarks=built.marks;
  mountMarkers(map,built);
  if(MAPVIEW)map.setView(MAPVIEW.c,MAPVIEW.z,{animate:false});else if(built.pts.length)map.fitBounds(built.pts,{padding:[40,40],maxZoom:18,animate:false});else map.setView([35.47,-97.52],11);
  const keep=()=>{if(!map)return;const c=map.getCenter();MAPVIEW={c:[c.lat,c.lng],z:map.getZoom()};};keep();
  map.on('moveend',keep);map.on('click',closeMapPop);
  if(MAPPOP&&built.marks[MAPPOP])showMapPop(MAPPOP);else MAPPOP='';
  if(MAPRO){try{MAPRO.disconnect();}catch(_){}MAPRO=null;}
  if(window.ResizeObserver){MAPRO=new ResizeObserver(()=>sizeMapView());if(hd)MAPRO.observe(hd);const tb=document.querySelector('.tab-bar');if(tb)MAPRO.observe(tb);}
  setTimeout(sizeMapView,150);
}
(function(){
  if(window.__lofMapViewInit)return;window.__lofMapViewInit=true;
  window.addEventListener('resize',()=>{if(tab==='map')sizeMapView();});
  document.addEventListener('keydown',e=>{if(e.key!=='Escape'||tab!=='map')return;if(MAPFILT){MAPFILT=false;render();return;}if(MAPPOP&&!document.querySelector('.modal-backdrop,.lof-pop-bg,.lof-sheet-bg'))closeMapPop();});
  document.addEventListener('keydown',e=>{const t=e.target;if((e.key==='Enter'||e.key===' ')&&t&&t.classList&&t.classList.contains('fav-info')){e.preventDefault();t.click();}});
  document.addEventListener('submit',e=>{const f=e.target&&e.target.closest&&e.target.closest('form.lof-drive');if(!f)return;e.preventDefault();startDrive(f);},true);
  document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-drivego]');if(!b)return;e.preventDefault();startDrive(b.closest('form'));},true);
  document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-streetload]');if(!b)return;e.preventDefault();loadStreet(b.closest('[data-street]'), b.dataset.streetload);},true);
})();

function drawMap(){if(!window.L||!$('#inventory-map'))return;if(map){map.remove();map=null;}MARK={};
  map=L.map('inventory-map',{maxZoom:19}).setView([35.47,-97.52],11);mountBasemap(map);
  const built=listingMarkers(filtered(),{
    popup:l=>!limited()
      ?`<b>${title(l)}</b><br>${mapsBtn(l,true)}<br>${S.money(l.askingPrice)} · ${tr('down')} ${S.money(l.downPayment)} · ${S.money(l.monthlyPayment)}${tr('perMo')}<br><a href="#" data-open="${l.id}">${tr('viewDetails')}</a>${streetHtml(l)}${nearHtml(l)}`
      :`<b>📍 ${partialAddr(l)}</b><br><a href="#" data-open="${l.id}">${tr('viewPhotos')}</a> · <a href="#auth" data-register="1">${tr('loginPromptLink')}</a>${streetHtml(l)}${nearHtml(l)}`,
    onClick:l=>{const c=document.querySelector(`[data-card="${l.id}"]`);if(c){c.scrollIntoView({behavior:'smooth',block:'center'});c.style.borderColor='var(--accent)';setTimeout(()=>c.style.borderColor='',1500);}}
  });
  MARK=built.marks;
  mountMarkers(map,built);
  applyHeldView(map,built.pts,'client');
  map.on('popupopen',ev=>{const el=ev.popup&&ev.popup.getElement();if(el)mountAllNear(el);});
  document.querySelectorAll('[data-card]').forEach(c=>{c.onmouseenter=()=>{const m=MARK[c.dataset.card];if(m&&m.getElement&&m.getElement())m.openPopup();};});
  setTimeout(()=>map&&map.invalidateSize(),150);}

function openListing(id){const l=S.listing(id);if(!l)return;if(!(S.isInvestor()&&S.ownsListing(l)))S.recordView(id);const ph=(l.photoUrls&&l.photoUrls.length?l.photoUrls:[l.photoUrl||'listing-placeholder.svg']);
  if(S.isInvestor()&&S.caps&&S.caps.investor&&!S.isPendingApproval(S.user))return S.ownsListing(l)?openOwnEditor(l):openInvestorReadonly(l);
  if(limited()){
    const m=modal(`<h2>📍 ${partialAddr(l)}</h2><div class="share-detail-row">${shareBtn(l.id)}</div>${factChips(l)}${hookHtml(l)}
      ${galleryHtml(ph,partialAddr(l))}
      ${actionRow(l)}
      <div style="background:#f8fafc;border:2px solid #d4af37;border-radius:12px;padding:16px;margin-top:12px;text-align:center">
        <h3 style="margin:0 0 8px 0;color:#0f172a">${tr('guestModalTitle')}</h3>
        <p style="margin:0 0 14px 0;font-size:14px;color:#334155">${tr('guestModalBody')}</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">
          <button type="button" id="modalRegBtn" style="background:#d4af37;color:#0f172a;font-weight:700;border:0;padding:10px 18px;border-radius:8px;cursor:pointer">${tr('guestCreateBtn')}</button>
          <button type="button" id="modalLoginBtn" style="background:#0f172a;color:#fff;font-weight:600;border:0;padding:10px 18px;border-radius:8px;cursor:pointer">${tr('guestLoginBtn')}</button>
        </div>
      </div>${streetHtml(l)}${nearHtml(l)}${contactBar(l)}`);
    const rb=m.querySelector('#modalRegBtn'),lb=m.querySelector('#modalLoginBtn');
    if(rb)rb.onclick=()=>{m.remove();go('auth','#regF [name="name"]');};
    if(lb)lb.onclick=()=>{m.remove();go('auth','#loginF [name="email"]');};
    mountAllNear(m);
    return;
  }
  const ag=S.user&&S.agentFor(S.user);
  const m=modal(`<h2>${title(l)}</h2><div class="share-detail-row">${mapsBtn(l)}${shareBtn(l.id)}</div>${factChips(l)}${hookHtml(l)}${tenureHtml(l)}${galleryHtml(ph,esc(l.city||''))}
   ${l.photosUrl?`<a href="${esc(l.photosUrl)}" target="_blank" rel="noopener">${tr('morePhotos')}</a>`:''}
   <p>${tr('price')} <b>${S.money(l.askingPrice)}</b> · ${tr('down')} <b>${S.money(l.downPayment)}</b> · ${tr('monthly')} <b>${S.money(l.monthlyPayment)}</b> · ${l.termYears||'—'} ${tr('yrs')}</p>
   <p style="font-size:14px;color:#475569">${l.beds??'—'} ${tr('bdShort')} · ${l.baths??'—'} ${tr('baShort')} · ${l.sqft?l.sqft+' '+tr('sqftUnit'):''}</p>
   ${streetHtml(l)}${nearHtml(l)}
   <p>${esc(l.description)}</p>
   ${actionRow(l)}
   ${ag&&!isClient()?`<h3>${tr('shareHouse')}</h3><form id="shareF"><textarea name="body" placeholder="${tr('msgToAgent')}">${tr('defaultShareMsg')}</textarea><button>${tr('shareHouse')}</button> <button type="button" id="reqAcc">${tr('requestAccess')}</button></form>`:''}${contactBar(l)}`);
  const on=(s,f)=>{const el=m.querySelector(s);if(el)el.onsubmit=wrap(()=>{f(fd(el));alert(tr('sentAlert'));m.remove();render();});};
  on('#shareF',v=>S.sendMessage({toUserId:ag.id,listingId:id,kind:'SHARE_HOUSE',body:v.body}));
  const ra=m.querySelector('#reqAcc');if(ra)ra.onclick=wrap(()=>{S.sendMessage({toUserId:ag.id,listingId:id,kind:'REQUEST_ACCESS',body:tr('requestAccess')});alert(tr('requestedAlert'));});
  mountAllNear(m);}


let INV={status:'idle',token:'',email:'',welcome:null,error:''};
function adminInviteToken(){
  const h=String(location.hash||'').replace(/^#/,'').trim();
  const parts=h.split(/[&?]/);
  if(parts[0]!=='admin-invite')return '';
  for(let i=1;i<parts.length;i++){
    const p=parts[i];
    if(p.slice(0,2)==='t='){try{return decodeURIComponent(p.slice(2));}catch(e){return p.slice(2);}}
  }
  return '';
}
function resetAdminInvite(){INV={status:'idle',token:'',email:'',welcome:null,error:''};}
function welcomeText(w){
  if(!w)return '';
  const primary=S.lang==='es'?(w.es||w.en):(w.en||w.es);
  const other=S.lang==='es'?(w.en||''):(w.es||'');
  let html=`<p style="font-size:15px;color:#0f172a;margin:0 0 10px 0">${esc(primary)}</p>`;
  if(other&&other!==primary)html+=`<p style="font-size:13px;color:#475569;margin:0 0 12px 0">${esc(other)}</p>`;
  return html;
}
async function startAdminInvitePreview(){
  const token=adminInviteToken();
  INV={status:'loading',token,email:'',welcome:null,error:''};
  if(!token){INV={status:'bad',token:'',email:'',welcome:null,error:tr('adminInviteInvalid')};return;}
  try{
    const j=await S.previewAdminInvite(token);
    if(adminInviteToken()!==token)return;
    INV={status:'ok',token,email:j.email||'',welcome:j.welcome||null,kind:j.kind||'ADMIN',error:''};
  }catch(e){
    if(adminInviteToken()!==token)return;
    INV={status:'bad',token,email:'',welcome:null,error:(e&&e.message)||tr('adminInviteInvalid')};
  }
  render();
}
function adminInvite(){
  const token=adminInviteToken();
  if(!token)return `<section class="card" style="padding:20px;margin:24px auto;max-width:520px"><h2>${tr('adminInviteTitle')}</h2><p style="color:#b91c1c">${tr('adminInviteInvalid')}</p></section>`;
  if(INV.status==='idle'||INV.token!==token){startAdminInvitePreview();return `<section class="card" style="padding:20px;margin:24px auto;max-width:520px"><h2>${tr('adminInviteTitle')}</h2><p style="color:#475569">${tr('adminInviteLoading')}</p></section>`;}
  if(INV.status==='loading')return `<section class="card" style="padding:20px;margin:24px auto;max-width:520px"><h2>${tr('adminInviteTitle')}</h2><p style="color:#475569">${tr('adminInviteLoading')}</p></section>`;
  if(INV.status!=='ok')return `<section class="card" style="padding:20px;margin:24px auto;max-width:520px"><h2>${tr('adminInviteTitle')}</h2><p style="color:#b91c1c">${esc(INV.error||tr('adminInviteInvalid'))}</p></section>`;
  return `<section class="card" style="padding:20px;margin:24px auto;max-width:520px"><h2>${tr(INV.kind==='INVESTOR'?'sellerInviteTitle':'adminInviteTitle')}</h2>
    ${welcomeText(INV.welcome)}
    <p style="font-size:14px;color:#334155;margin:0 0 14px 0">${tr('adminInviteEmail')} <b>${esc(INV.email)}</b></p>
    <form id="adminInviteF" style="display:grid;gap:10px">
      <input name="pw" type="password" placeholder="${tr('adminInvitePw')}" minlength="8" required autocomplete="new-password">
      <input name="pw2" type="password" placeholder="${tr('adminInviteConfirm')}" minlength="8" required autocomplete="new-password">
      <button type="submit" style="padding:10px 14px;font-weight:600">${tr('adminInviteSubmit')}</button>
    </form></section>`;
}
function auth(){return `<section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px;padding:18px">
 <form id="loginF" class="card" style="padding:16px"><h2>${tr('loginTitle')}</h2><input name="email" type="email" placeholder="${tr('email')}" required><input name="password" type="password" placeholder="${tr('password')}" required><button>${tr('loginTitle')}</button>
 <p style="margin-top:10px"><a href="#" id="forgot" style="font-weight:600">${tr('forgotPw')}</a></p></form>
 <form id="regF" class="card" style="padding:16px"><h2>${tr('registerTitle')}</h2><select name="role" id="roleSel"><option value="BUYER">${tr('roleBuyer')}</option><option value="AGENT">${tr('roleAgent')}</option>${S.caps&&S.caps.investor?`<option value="INVESTOR">${tr('roleInvestor')}</option>`:''}</select>
 <input name="name" placeholder="${tr('fullName')}" required><input name="email" type="email" placeholder="${tr('email')}" required><input name="phone" placeholder="${tr('phone')}"><input name="password" type="password" placeholder="${tr('passwordMin')}" minlength="8" required>
 <div id="buyerFields"><input name="inviteCode" id="inv" placeholder="${tr('inviteCode')}" autocapitalize="characters" autocomplete="off" spellcheck="false"><p class="reg-hint">${tr('inviteHint')}</p></div>
 <div id="agentFields" style="display:none"><input name="licenseNumber" placeholder="${tr('orecLicense')}"><input name="brokerage" placeholder="${tr('brokerage')}"><textarea name="bio" maxlength="600" rows="3" placeholder="${S.lang==='es'?'Bio corta (opcional): experiencia, zonas, idiomas…':'Short bio (optional): experience, areas, languages…'}"></textarea><input name="referralCode" id="refCode" value="${esc(window.LegacyBilling&&LegacyBilling.savedRef?LegacyBilling.savedRef():'')}" placeholder="${tr('sub.signupLabel')}" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="32"><p class="reg-hint">${tr('sub.signupHint')}</p></div>
 <div id="investorFields" style="display:none"><input name="businessName" placeholder="${tr('businessName')}"><select name="contactMethod"><option value="">${tr('contactMethod')}</option><option value="PHONE">${tr('contactPhone')}</option><option value="EMAIL">${tr('contactEmail')}</option><option value="WHATSAPP">${tr('contactWhatsApp')}</option><option value="TEXT">${tr('contactText')}</option></select><input name="contactValue" placeholder="${tr('contactValue')}"><input name="representativeName" placeholder="${tr('representativeName')}"></div>
 <button>${tr('createAccount')}</button></form></section>`;}

function investorThanks(){const p=S.user&&S.user.investorProfile||{};return `<section class="inv-banner" id="investor-thanks"><h2>${tr('investorThanksTitle')}</h2><p>${tr('investorThanks')}</p>${p.contactMethod?`<p class="ops-meta">${esc(p.businessName||'')} · ${esc(p.representativeName||'')} · ${esc(p.contactMethod)}: ${esc(p.contactValue||'')}</p>`:''}</section>`;}
function investorGate(){
  if(!S.user)return auth();
  if(!(S.isInvestor()||(S.isAdmin&&S.isAdmin())))return `<p style="padding:18px">${tr('adminsOnly')}</p>`;
  if(!(S.caps&&S.caps.investor))return `<section class="inv-banner"><h2>${tr('roleInvestor')}</h2><p>${tr('investorNotReady')}</p></section>`;
  if(S.isPendingApproval(S.user)&&!(S.isAdmin&&S.isAdmin()))return investorThanks();
  return '';
}
function footerLinks(){
  const P=window.LegacyPwa;if(!P)return '';
  const canDelete=S.user&&S.user.role!=='ADMIN';
  return `<div class="pwa-foot" style="margin-top:6px"><a href="/privacy.html" target="_blank" rel="noopener">${esc(P.t('privacyLink'))}</a> · <a href="/terms.html" target="_blank" rel="noopener">${esc(P.t('termsLink'))}</a> · <button type="button" data-install-app>${esc(P.t('installLink'))}</button>${canDelete?` · <button type="button" data-delete-account>${esc(P.t('deleteLink'))}</button>`:''}</div>`;
}
function accountDeleteCard(){
  const P=window.LegacyPwa;if(!P||!S.user||S.user.role==='ADMIN')return '';
  return `<div style="margin-top:16px"><button type="button" class="btn-card" data-delete-account style="color:#b91c1c;border-color:#b91c1c">${esc(P.t('deleteLink'))}</button></div>`;
}
function investorDash(){return investorGate()||investorHomeHtml();}
function feedKind(k){return tr({SHOWING:'feedShowing',OFFER:'feedOffer',CONTRACT:'feedContract',CLOSED:'feedClosed'}[k]||'notifications');}
function highlightClosedDeal(){
  if(tab!=='dashboard'||!S.user||!(S.isInvestor&&S.isInvestor()))return;
  const id=peekDeal();
  if(!id)return;
  const known=((S.investorTx&&S.investorTx.closed)||[]).some(c=>c&&String(c.id)===String(id));
  let el=null;
  try{el=document.querySelector('[data-deal="'+CSS.escape(id)+'"]');}catch(e){el=null;}
  if(!el&&!known)return;
  const target=el||document.getElementById('investor-closed-deals');
  if(!target)return;
  document.querySelectorAll('.inv-deal-highlight').forEach(n=>n.classList.remove('inv-deal-highlight'));
  target.classList.add('inv-deal-highlight');
  try{target.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){}
}
function investorGreetingHtml(){
  const u=S.user||{},prof=u.investorProfile||{};
  const name=String(u.name||'').trim()||String(prof.representativeName||'').trim()||tr('roleInvestor');
  const cos=S.myCompanies?S.myCompanies():[];const act=S.activeCompanyId?S.activeCompanyId():'';
  // Company model: the company line shows the selected company, or every company the person belongs to.
  const biz=cos.length?(act?S.companyName(act):cos.map(c=>c.name).join(' · ')):String(prof.businessName||'').trim();
  return `<div class="inv-greet" id="investor-greeting"><div class="inv-greet-text"><span class="inv-greet-kicker">${tr('invGreetKicker')}</span><h2 class="inv-greet-title">${tr('invGreetHello')}, <span class="inv-greet-name">${esc(name)}</span></h2>${biz?`<p class="inv-greet-biz">${esc(biz)}</p>`:''}<p class="inv-greet-brand">Legacy - Owner Finance · Brokerage By: KLC Real Estate, LLC</p></div><img src="legacy-logo.png" alt="" class="inv-greet-logo" aria-hidden="true"></div>`;
}
// Permanent list of the investor's closed deals and their documents. Purged (archived) deals come from the
// api's private closed-deal snapshot, so they stay here after the home leaves the public inventory.
function investorClosedDealsHtml(){
  // A deep-linked deal (email/push notice) always shows, even when another company is selected in the switcher.
  const closed=((S.investorTx&&S.investorTx.closed)||[]).filter(c=>coKeep(c)||peekDeal()===String(c&&c.id));
  const closingOf=c=>{if(c.closingDate)return c.closingDate;const cl=Object.values(S.closings||{}).find(x=>x.listingId===c.id&&x.outcome==='CLOSED');return cl&&cl.closingDate||'';};
  const itemHtml=c=>{const cd=closingOf(c);const price=c.soldPrice!=null?c.soldPrice:c.askingPrice;
    const on=peekDeal()===String(c.id);return `<article class="inv-deal${on?' inv-deal-highlight':''}" data-deal="${esc(c.id)}" id="${on?'investor-deal-focus':''}"><div class="inv-deal-head"><b>${esc(c.address)}${c.city?', '+esc(c.city):''}</b> ${mapsBtn(c,true)}${c.archived?`<span class="inv-deal-tag">${tr('dealArchived')}</span>`:''}</div>
    <div class="inv-deal-meta"><span>🏁 ${tr('closingDateL')}: <b>${cd?esc(fmtYmd(cd)):(c.soldAt?esc(formatInstant(c.soldAt)):'—')}</b></span><span>${tr(c.soldPrice!=null?'soldPriceL':'price')} <b>${price!=null?S.money(price):'—'}</b></span></div>
    <ul class="inv-deal-docs">${(c.documents||[]).map(d=>`<li><a href="#" data-opendoc="${esc(d.id)}">📄 ${esc(d.name||tr('documents'))}</a>${docDescHtml(d)} <i>${esc(d.docType||'')}</i></li>`).join('')||`<li>${tr('noDocs')}</li>`}</ul>
    <label class="ops-meta">${cx('uploadFinal')} <input type="file" accept="${S.UPLOAD_ACCEPT}" data-invcontract="${esc(c.id)}"></label></article>`;};
  const items=closed.map(itemHtml).join('');
  const cos=S.myCompanies?S.myCompanies():[];
  let body=items;
  if(cos.length>1&&!coActive()&&closed.length){
    // Grouped by company, in the order of the person's companies; deals without a company last.
    const html=c=>itemHtml(c);
    const groups=cos.map(co=>({co,list:closed.filter(c=>c.companyId===co.id)})).filter(g=>g.list.length);
    const rest=closed.filter(c=>!cos.some(co=>co.id===c.companyId));
    body=groups.map(g=>`<section class="inv-co-group" data-cogroup="${esc(g.co.id)}"><h3>${esc(g.co.name)}</h3>${g.list.map(html).join('')}</section>`).join('')+(rest.length?`<section class="inv-co-group">${rest.map(html).join('')}</section>`:'');
  }
  return `<div class="card inv-closed" id="investor-closed-deals" style="padding:16px"><h2>${tr('myClosedDeals')}</h2><p class="ops-meta">${tr('myClosedDealsHint')}</p>${body||`<p>${tr('noneYet')}</p>`}</div>`;
}
// Company model: when a person belongs to several companies, a simple switcher filters Mis casas and the closed deals.
const coActive=()=>(S.activeCompanyId?S.activeCompanyId():'');
const coKeep=r=>{const a=coActive();return !a||!r||!r.companyId||r.companyId===a;};
function companySwitcherHtml(){
  const cos=S.myCompanies?S.myCompanies():[];if(cos.length<2)return '';
  const a=coActive();
  const b=(id,label)=>`<button type="button" class="btn-card${a===id?' primary':''}" data-cosel="${esc(id||'all')}" aria-pressed="${a===id}">${esc(label)}</button>`;
  return `<div class="inv-co-switch" id="company-switcher" role="group" aria-label="${esc(tr('companyL'))}"><span class="ops-meta">${tr('companyL')}:</span> ${b('',tr('allCompanies'))}${cos.map(c=>b(c.id,c.name)).join('')}</div>`;
}
function investorHomeHtml(){
  const home0=S.investorHome||{homes:[],totals:{},feed:[]};
  const homes0=(home0.homes||[]).filter(coKeep);
  const home=Object.assign({},home0,{homes:homes0,feed:(home0.feed||[]).filter(coKeep)});
  const t=coActive()?{views:homes0.reduce((n,h)=>n+(h.views||0),0),favorites:homes0.reduce((n,h)=>n+(h.favorites||0),0),closedYtd:(home0.closedYtd||[]).filter(coKeep).length,underContract:(home0.underContract||[]).filter(coKeep).length}:(home0.totals||{});
  const tile=(key,n,label)=>`<button type="button" class="inv-tile" data-metric="${key}"><b>${n||0}</b><span>${label}</span></button>`;
  const multiCo=(S.myCompanies?S.myCompanies():[]).length>1&&!coActive();
  const rows=(home.homes||[]).map(h=>`<tr><td><button type="button" class="btn-card" data-editown="${esc(h.id)}">${esc(h.address)}, ${esc(h.city)}</button> ${mapsBtn(h,true)}${multiCo&&h.companyId?`<div class="ops-meta">${esc(S.companyName(h.companyId))}</div>`:''}</td><td>${esc(S.statusText?S.statusText(h.status):h.status)}</td><td><button type="button" class="btn-card" data-views="${esc(h.id)}">${h.views||0}</button></td><td><button type="button" class="btn-card" data-favs="${esc(h.id)}">${h.favorites||0}</button></td></tr>`).join('');
  const feed=(home.feed||[]).map(it=>{const detail=it.kind==='SHOWING'&&it.detail&&S.formatShowingWhen?S.formatShowingWhen(it.detail):(it.detail&&it.detail!==it.status?it.detail:'');return `<article class="ops-showing"><div class="ops-showing-head"><b>${esc(feedKind(it.kind))}</b><span>${esc(formatInstant(it.at)||'')}</span></div><div>${esc(it.address||'')}${it.city?', '+esc(it.city):''} ${mapsBtn(it,true)}</div><p class="ops-meta">${esc(it.status||'')} ${esc(detail||'')}</p></article>`;}).join('');
  const prof=S.user.investorProfile||{};
  return `<section id="investor-home" style="padding:18px;display:grid;gap:16px">
    ${investorGreetingHtml()}
    <div class="card" style="padding:16px"><h2>${tr('navInvestorHome')}</h2>${companySwitcherHtml()}<p class="ops-meta">${esc((coActive()&&S.companyName(coActive()))||((S.myCompanies&&S.myCompanies().length)?S.myCompanies().map(c=>c.name).join(' · '):(prof.businessName||S.user.name||'')))} · ${esc(S.user.name||prof.representativeName||'')}</p>
    <div class="inv-tiles">${tile('views',t.views,tr('totalViews'))}${tile('favorites',t.favorites,tr('totalFavorites'))}${tile('closed',t.closedYtd,tr('closedYtd'))}${tile('contract',t.underContract,tr('underContract'))}</div>
    <div class="table-scroll"><table><tr><th>${tr('colAddress')}</th><th>${tr('colStatus')}</th><th>${tr('totalViews')}</th><th>${tr('totalFavorites')}</th></tr>${rows||`<tr><td colspan="4">${tr('noneYet')}</td></tr>`}</table></div></div>
    ${investorClosedDealsHtml()}
    <div class="card ops-card"><h2>${tr('notifications')}</h2>${feed||`<p>${tr('noneYet')}</p>`}</div>
    <div class="card inv-profile" id="investor-profile" style="padding:16px"><h3>${tr('myProfile')}</h3><p class="ops-meta">${tr('invProfileHint')}</p><form id="invProfF"><label>${tr('fullName')}<input name="name" value="${esc(S.user.name||'')}" maxlength="80" required autocomplete="name"></label><label>${tr('phone')}<input name="phone" value="${esc(S.user.phone||'')}" maxlength="30" autocomplete="tel"></label><button>${tr('save')}</button></form>
    <h3>${tr('changePw')}</h3><form id="pwF"><input name="cur" type="password" placeholder="${tr('currentPw')}" required><input name="pw" type="password" placeholder="${tr('newPw')}" minlength="8" required><button>${tr('updatePw')}</button></form></div>
  </section>`;
}
function openMetric(kind){
  const home=S.investorHome||{};
  const rows=kind==='views'?(home.homes||[]).filter(h=>h.views>0):kind==='favorites'?(home.homes||[]).filter(h=>h.favorites>0):kind==='closed'?(home.closedYtd||[]):(home.underContract||[]);
  const label=tr(kind==='views'?'totalViews':kind==='favorites'?'totalFavorites':kind==='closed'?'closedYtd':'underContract');
  const m=modal(`<h2>${label}</h2><ul class="ops-list">${rows.map(r=>`<li><button type="button" class="btn-card" data-jump="${esc(r.id)}">${esc(r.address)}, ${esc(r.city)}</button> ${mapsBtn(r,true)}${r.views!=null?`<span>${r.views}</span>`:''}</li>`).join('')||`<li>${tr('noneYet')}</li>`}</ul>`);
  m.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{m.remove();openListing(b.dataset.jump);});
}
function openPeople(id,kind){
  const h=((S.investorHome&&S.investorHome.homes)||[]).find(x=>x.id===id);if(!h)return;
  const list=kind==='favs'?h.favoriters||[]:h.viewers||[];
  modal(`<h2>${esc(h.address)} ${mapsBtn(h,true)}</h2><p>${kind==='favs'?tr('favoritedBy'):tr('viewedBy')}</p><ul class="ops-list">${list.map(v=>`<li><b>${esc(v.name||'—')}</b><span>${esc(v.role||'')} ${v.count!=null?'· '+v.count:''}</span></li>`).join('')||`<li>${tr('noneYet')}</li>`}</ul>`);
}
function txShowingActs(sh){
  const st=String(sh.status||'REQUESTED').toUpperCase();
  if(st==='REQUESTED')return `<button type="button" data-showacc="${esc(sh.id)}" style="background:#16a34a;color:#fff">${S.lang==='es'?'Aprobar':'Approve'}</button> <button type="button" data-showden="${esc(sh.id)}" style="background:#dc2626;color:#fff">${S.lang==='es'?'Rechazar':'Deny'}</button>`;
  if(st==='APPROVED')return `<button type="button" data-showcan="${esc(sh.id)}">${tr('cancelShowing')}</button> <button type="button" data-showmsg="${esc(sh.id)}">${tr('messageAgent')}</button>`;
  return '—';
}
function invDocsHtml(r){
  const docs=(r.documents||[]).map(d=>`<li><a href="#" data-opendoc="${esc(d.id)}">${esc(d.name||tr('documents'))}</a>${docDescHtml(d)} <i>${esc(d.docType||'')}</i></li>`).join('')||`<li>${tr('noDocs')}</li>`;
  return `<ul style="margin:4px 0">${docs}</ul><label>${cx('uploadFinal')} <input type="file" accept="${S.UPLOAD_ACCEPT}" data-invcontract="${esc(r.id)}"></label>`;
}
function investorTxHtml(){
  const tx0=S.investorTx||{offers:[],approvedShowings:[],underContract:[],inspectionsThisWeek:[],closed:[]};
  const tx=Object.assign({},tx0);['offers','approvedShowings','showings','underContract','inspectionsThisWeek','closed'].forEach(k=>{if(Array.isArray(tx0[k]))tx[k]=tx0[k].filter(coKeep);});
  const line=(r,extra)=>`<tr><td>${esc(r.address||'')}${r.city?', '+esc(r.city):''} ${mapsBtn(r,true)}</td><td>${extra}</td></tr>`;
  const offerRows=(tx.offers||[]).filter(o=>!S.isDeadOffer(o));
  const offerSt=o=>{const id=o.id||o.offerId;return ST()?ST().offerStage(o,(window.LegacyTours&&LegacyTours.tourOfferInfo&&id?LegacyTours.tourOfferInfo(id):null),(S.closings||{})[id]):'OFFER';};
  const offers=offerRows.filter(o=>offerSt(o)==='OFFER').map(o=>line(o,`${esc(o.buyerName||'—')} · ${S.money(o.offerPrice)} ${offerBadge(o.status)}`)).join('');
  const showPast=sh=>ST()?ST().showingStage(sh)==='PAST':false;
  const showRow=sh=>`<tr><td>${esc(sh.address||'')}${sh.city?', '+esc(sh.city):''} ${mapsBtn(sh,true)}</td><td>${esc(S.formatShowingWhen?S.formatShowingWhen(sh.preferredAt):sh.preferredAt)}</td><td>${esc(sh.requester||'—')}</td><td>${txShowingActs(sh)}</td></tr>`;
  const shows=(tx.approvedShowings||[]).filter(sh=>!showPast(sh)).map(showRow).join('');
  const showsPast=(tx.approvedShowings||[]).filter(showPast).map(showRow).join('');
  const req=(tx.showings||[]).filter(sh=>sh.status==='REQUESTED').map(sh=>`<tr><td>${esc(sh.address||'')} ${mapsBtn(sh,true)}</td><td>${esc(S.formatShowingWhen?S.formatShowingWhen(sh.preferredAt):sh.preferredAt)}</td><td>${esc(sh.requester||'—')}</td><td>${txShowingActs(sh)}</td></tr>`).join('');
  const closingOfHome=id=>Object.values(S.closings||{}).find(c=>c.listingId===id&&c.outcome==='PENDING'&&c.closingDate);
  const under=(tx.underContract||[]).map(r=>{const c=closingOfHome(r.id);return line(r,esc(S.statusText(r.status))+(c?` · 🏁 ${cx('closingDate')}: <b>${esc(fmtYmd(c.closingDate))}</b>${c.inspectionsWaived?' · '+cx('waived'):''}`:''))+`<tr><td colspan="2">${dealTracker(progOfListing(r.id))}${invDocsHtml(r)}</td></tr>`;}).join('');
  const insp=(tx.inspectionsThisWeek||[]).map(r=>line(r,esc(formatInstant(r.inspectionAt)||r.inspectionAt||''))).join('');
  return `<section id="investor-tx" style="padding:18px;display:grid;gap:16px">
    <div class="card" style="padding:16px"><h2>${tr('offersReceived')}</h2><table><tr><th>${tr('colProperty')}</th><th>${tr('colOffer')}</th></tr>${offers||`<tr><td colspan="2">${tr('noneYet')}</td></tr>`}</table></div>
    <div class="card" style="padding:16px"><h2>${S.lang==='es'?'Solicitudes de visita':'Showing requests'}</h2><table><tr><th>${tr('colProperty')}</th><th>${S.lang==='es'?'Fecha/hora':'Date/time'}</th><th>${S.lang==='es'?'Agente':'Agent'}</th><th>${tr('colActions')}</th></tr>${req||`<tr><td colspan="4">${tr('noneYet')}</td></tr>`}</table></div>
    <div class="card" style="padding:16px"><h2>${tr('approvedShowings')}</h2><table><tr><th>${tr('colProperty')}</th><th>${S.lang==='es'?'Fecha/hora':'Date/time'}</th><th>${S.lang==='es'?'Agente':'Agent'}</th><th>${tr('colActions')}</th></tr>${shows||`<tr><td colspan="4">${tr('noneYet')}</td></tr>`}</table>${showsPast?`<details class="adm-sub stage-closed" data-fold="invtx-past-shows"${foldOpen('invtx-past-shows')?' open':''}><summary>🗂 ${S.lang==='es'?'Citas pasadas':'Past showings'}</summary><table>${showsPast}</table></details>`:''}</div>
    <div class="card" style="padding:16px"><h2>${tr('underContract')}</h2><table>${under||`<tr><td>${tr('noneYet')}</td></tr>`}</table></div>
    <div class="card" style="padding:16px"><h2>${tr('inspectionsWeek')}</h2><table>${insp||`<tr><td>${tr('noneYet')}</td></tr>`}</table><p><button type="button" class="btn-card primary" data-closed="1">${tr('closedDeals')}</button></p></div>
  </section>`;
}
async function investorContractUpload(t,m){
  const up=await S.uploadDocument(t.files[0],{docType:'FINAL_CONTRACT',listingId:t.dataset.invcontract});
  if(!up){t.value='';return;} // cancelled in the description dialog
  await S.refreshInvestor();alert(cx('contractAdded'));
  if(m){m.remove();render();return openClosedDeals();}
  return render();
}
function openClosedDeals(){
  const closed=(S.investorTx&&S.investorTx.closed)||[];
  const body=closed.map(c=>`<article class="ops-showing"><b>${esc(c.address)}, ${esc(c.city)}</b> ${mapsBtn(c,true)}<p class="ops-meta">${esc(S.statusText(c.status))} ${c.soldAt?esc(formatInstant(c.soldAt)):''}${(()=>{const cl=Object.values(S.closings||{}).find(x=>x.listingId===c.id&&x.outcome==='CLOSED');return cl&&cl.closingDate?' · 🏁 '+cx('closingDate')+': '+esc(fmtYmd(cl.closingDate)):'';})()}</p><ul>${(c.documents||[]).map(d=>`<li><a href="#" data-opendoc="${esc(d.id)}">${esc(d.name||tr('documents'))}</a>${docDescHtml(d)} <i>${esc(d.docType||'')}</i></li>`).join('')||`<li>${tr('noDocs')}</li>`}</ul><label>${cx('uploadFinal')} <input type="file" accept="${S.UPLOAD_ACCEPT}" data-invcontract="${esc(c.id)}"></label></article>`).join('');
  const m=modal(`<h2>${tr('closedDeals')}</h2>${body||`<p>${tr('noneYet')}</p>`}`);
  m.onchange=async e=>{const t=e.target;try{if(t.dataset&&t.dataset.invcontract&&t.files&&t.files[0])await investorContractUpload(t,m);}catch(err){alert(err.message);}};
}
function investorTx(){return investorGate()||investorTxHtml();}
let MAPSCOPE='mine';
function investorMap(){
  const blocked=investorGate();if(blocked)return blocked;
  return `<section class="inv-map-page" id="investor-map-page"><div class="inv-tiles" style="grid-template-columns:auto auto 1fr"><button type="button" class="btn-card ${MAPSCOPE==='mine'?'primary':''}" data-mapscope="mine">${tr('mapMine')}</button><button type="button" class="btn-card ${MAPSCOPE==='all'?'primary':''}" data-mapscope="all">${tr('mapAll')}</button><span class="ops-meta">${tr('viewOnly')}</span></div><div class="inv-map-wrap"><div id="investor-map"></div>${areaBar()}</div></section>`;
}
function drawInvestorMap(){
  const el=$('#investor-map');if(!window.L||!el)return;if(map){try{map.remove();}catch(e){}map=null;}
  map=L.map(el,{maxZoom:19}).setView([35.47,-97.52],11);mountBasemap(map);
  let rows=(S.data.listings||[]).filter(l=>MAPSCOPE==='all'||S.ownsListing(l));
  if(AREA.investor)rows=rows.filter(l=>{const p=listingPin(l);return !!(p&&window.LegacyMapFeatures&&LegacyMapFeatures.inBounds(p.lat,p.lng,AREA.investor));});
  const built=listingMarkers(rows,{
    own:l=>S.ownsListing(l),
    popup:l=>S.ownsListing(l)
      ?`<b>${esc(l.address)}</b><br>${mapsBtn(l,true)}<br><a href="#" data-editown="${esc(l.id)}">${tr('editHome')}</a>${streetHtml(l)}${nearHtml(l)}`
      :`<b>${esc(l.address)}</b><br>${mapsBtn(l,true)}<br>${tr('viewOnly')}<br><a href="#" data-open="${esc(l.id)}">${tr('viewDetails')}</a>${streetHtml(l)}${nearHtml(l)}`
  });
  mountMarkers(map,built);
  applyHeldView(map,built.pts,'investor');
  map.on('popupopen',ev=>{const elp=ev.popup&&ev.popup.getElement();if(elp)mountAllNear(elp);});
  setTimeout(()=>map&&map.invalidateSize(),180);
}
function openOwnEditor(l){
  const dollars=v=>v==null||v===''?'':String(Math.round(Number(v)/100));
  const m=modal(`<h2>${tr('editHome')}</h2><p>${esc(l.address||'')} ${mapsBtn(l,true)}</p><form id="invEdit" class="feedback-form">
    <label>${tr('colAddress')}<input name="address" value="${esc(l.address||'')}" required></label>
    <label>${tr('city')}<input name="city" value="${esc(l.city||'')}"></label>
    <label>${tr('status')}<select name="status">${S.STATUSES.map(s=>`<option value="${s}" ${l.status===s?'selected':''}>${esc(S.statusText(s))}</option>`).join('')}</select></label>
    <label>${tr('price')} $<input name="askingPrice" type="number" min="0" step="1" value="${dollars(l.askingPrice)}"></label>
    <label>${tr('down')} $<input name="downPayment" type="number" min="0" step="1" value="${dollars(l.downPayment)}"></label>
    <label>${tr('monthly')} $<input name="monthlyPayment" type="number" min="0" step="1" value="${dollars(l.monthlyPayment)}"></label>
    <label>${tr('beds')}<input name="beds" type="number" min="0" step="1" value="${l.beds??''}"></label>
    <label>${tr('baths')}<input name="baths" type="number" min="0" step="0.5" value="${l.baths??''}"></label>
    <label>${tr('sqft')}<input name="sqft" type="number" min="0" step="1" value="${l.sqft??''}"></label>
    <label>${tr('notes')}<textarea name="description">${esc(l.description||'')}</textarea></label>
    <label>${tr('inspectionDate')}<input name="inspectionAt" type="datetime-local" value="${esc(toLocalInput(l.inspectionAt))}"></label>
    <button class="btn-card primary">${tr('save')}</button></form>`);
  const form=m.querySelector('#invEdit');
  form.onsubmit=wrap(async()=>{
    const v=fd(form);
    await S.saveOwnListing(l.id,{address:v.address,city:v.city,status:v.status,description:v.description,askingPrice:Math.round(Number(v.askingPrice||0)*100),downPayment:Math.round(Number(v.downPayment||0)*100),monthlyPayment:Math.round(Number(v.monthlyPayment||0)*100),beds:v.beds===''?null:Number(v.beds),baths:v.baths===''?null:Number(v.baths),sqft:v.sqft===''?null:Number(v.sqft),inspectionAt:v.inspectionAt||''});
    alert(tr('savedAlert'));m.remove();render();
  });
}
function openInvestorReadonly(l){
  const m=modal(`<h2>${title(l)}</h2><div class="share-detail-row">${mapsBtn(l)}</div><p class="ops-meta">${tr('viewOnly')}</p>${badge(l.status)}${tenureHtml(l)}
   <p>${tr('price')} <b>${S.money(l.askingPrice)}</b> · ${tr('down')} <b>${S.money(l.downPayment)}</b> · ${tr('monthly')} <b>${S.money(l.monthlyPayment)}</b></p>
   <p>${l.beds??'—'} ${tr('bdShort')} · ${l.baths??'—'} ${tr('baShort')} · ${l.sqft?l.sqft+' '+tr('sqftUnit'):''}</p>
   ${streetHtml(l)}${nearHtml(l)}
   <p>${esc(l.description||'')}</p>`);
  mountAllNear(m);
}
function companiesAdminCard(){
  const pack=S.companyAdmin;
  if(!pack)return `<div id="company-admin"><p class="adm-empty">${tr('activity.loading')}</p></div>`;
  const acct=pack.accounts||[],AL=(es,en)=>S.lang==='es'?es:en;
  const label=a=>a.isMe?`${esc(a.name||a.email)} — ${tr('myAdminAccount')}`:`${esc(a.name||a.email)} · ${esc(a.email)}${a.businessName?' · '+esc(a.businessName):''}${a.approvalStatus!=='APPROVED'?' ('+tr('pendingL')+')':''}`;
  const acctOpts=excl=>acct.filter(a=>!excl.includes(a.userId)).map(a=>`<option value="${esc(a.userId)}">${label(a)}</option>`).join('');
  const stTxt=s=>S.statusText?S.statusText(s):s;
  const stCls=s=>({AVAILABLE:'av',COMING_SOON:'cs',SOLD:'sd',CLOSED:'sd'})[s]||'pd';
  const blocks=(pack.companies||[]).map(c=>{
    const ids=(c.members||[]).map(m=>m.userId),hs=c.homes||[];
    const byS={};hs.forEach(h=>byS[h.status]=(byS[h.status]||0)+1);
    const members=(c.members||[]).map(m=>`<li><span class="adm-av" aria-hidden="true">${esc(String(m.name||m.email||'?').trim().charAt(0).toUpperCase())}</span><div class="adm-pbody"><b>${esc(m.name||m.email)}</b><small>${esc(m.email)}${m.isMe?' · Admin':''}${m.approvalStatus!=='APPROVED'?' · '+tr('pendingL'):''}</small></div><button type="button" class="adm-x" data-coremove="${esc(c.id)}|${esc(m.userId)}" title="${esc(tr('removeMember'))}" aria-label="${esc(tr('removeMember'))}: ${esc(m.name||m.email)}">✕</button></li>`).join('');
    const homes=hs.map(h=>`<li data-q="${esc((h.address+' '+h.city).toLowerCase())}" data-st="${esc(h.status)}"><span class="adm-st ${stCls(h.status)}">${esc(stTxt(h.status))}</span><span class="adm-haddr">${esc(h.address)}<small>${esc(h.city)}</small></span> ${mapsBtn(h,true)}<button type="button" class="adm-x" data-counassign="${esc(c.id)}|${esc(h.id)}" title="${esc(tr('unassign'))}" aria-label="${esc(tr('unassign'))}: ${esc(h.address)}">✕</button></li>`).join('');
    const arch=(c.archivedDeals||[]).map(d=>`<li>${esc(d.address)}, ${esc(d.city)} ${mapsBtn(d,true)} · ${tr('dealArchived')}${d.closingDate?' · '+esc(d.closingDate):''}</li>`).join('');
    const opts=(pack.catalog||[]).filter(l=>l.companyId!==c.id).map(l=>`<option value="${esc(l.id)}">${esc(l.address)}, ${esc(l.city)}${l.companyId?' · '+esc(((pack.companies||[]).find(x=>x.id===l.companyId)||{}).name||''):''}</option>`).join('');
    const sheets=(c.sheets||[]).map(s=>s.url||s.spreadsheetId).join('\n');
    const empty=!(c.members||[]).length&&!hs.length&&!(c.sheets||[]).length&&!(c.archivedDeals||[]).length;
    const key='co-'+c.id,hk='coh-'+c.id;if(!(key in ADM_OPEN))ADM_OPEN[key]=false;
    const listId='co-homes-'+String(c.id).replace(/[^a-z0-9_-]/gi,'');
    return `<details class="adm-card co-admin" data-company="${esc(c.id)}" data-acct="${esc(key)}" ${ADM_OPEN[key]?'open':''}><summary class="co-sum"><span class="co-logo" aria-hidden="true">🏢</span><span class="co-head"><b>${esc(c.name)}</b><span class="co-stats"><span>👥 ${(c.members||[]).length}</span><span>🏠 ${hs.length}</span>${Object.keys(byS).map(s=>`<span class="adm-st ${stCls(s)}">${esc(stTxt(s))} ${byS[s]}</span>`).join('')}${(c.archivedDeals||[]).length?`<span>🗄️ ${(c.archivedDeals||[]).length}</span>`:''}</span></span><span class="adm-chev" aria-hidden="true">⌄</span></summary>
      <div class="co-body">
      <form data-corename="${esc(c.id)}" class="co-rename adm-inline"><input name="name" value="${esc(c.name)}" maxlength="160" aria-label="${esc(tr('companyNameL'))}" required><button class="adm-b">✏️ ${tr('renameCompany')}</button></form>
      <h4>👥 ${tr('membersL')} <span class="acct-count">${(c.members||[]).length}</span></h4><ul class="adm-people">${members||`<li class="adm-empty">${tr('noneYet')}</li>`}</ul>
      <form data-coadd="${esc(c.id)}" class="adm-inline"><select name="userId" required aria-label="${esc(tr('addPartner'))}"><option value="">${tr('addPartner')} — ${tr('addPartnerHint')}</option>${acctOpts(ids)}</select><button class="adm-b ok">＋ ${tr('addPartner')}</button></form>
      <details class="adm-sub" data-acct="${esc(hk)}" ${ADM_OPEN[hk]?'open':''}><summary>🏠 ${tr('companyHomesL')} <span class="acct-count">${hs.length}</span></summary>
        ${hs.length>6?`<input type="search" class="adm-search" data-admfilter="${listId}" placeholder="🔎 ${esc(AL('Buscar en las casas de esta compañía','Search this company’s homes'))}">`:''}
        <ul class="co-homes" id="${listId}">${homes||`<li class="adm-empty">${tr('noneYet')}</li>`}</ul></details>
      <form data-coassign="${esc(c.id)}" class="adm-inline"><select name="listingId" aria-label="${esc(tr('assignHome'))}"><option value="">${tr('assignHome')}…</option>${opts}</select><button class="adm-b">＋ ${tr('assignHome')}</button></form>
      ${arch?`<details class="adm-sub"><summary>🗄️ ${tr('companyArchivedL')} <span class="acct-count">${(c.archivedDeals||[]).length}</span></summary><ul>${arch}</ul></details>`:''}
      <details class="adm-sub"><summary>📄 ${tr('sheetsLabel')} <span class="acct-count">${(c.sheets||[]).length}</span></summary><form data-cosheets="${esc(c.id)}"><textarea name="sheets" rows="2" aria-label="${esc(tr('sheetsLabel'))}">${esc(sheets)}</textarea><button class="adm-b">💾 ${tr('save')}</button></form></details>
      ${empty?`<p><button type="button" class="adm-b no" data-codelete="${esc(c.id)}">🗑 ${tr('deleteCompany')}</button></p>`:''}</div></details>`;
  }).join('');
  const inCo=new Set((pack.companies||[]).flatMap(c=>(c.members||[]).map(m=>m.userId)));
  const people=acct.filter(a=>!a.isMe).map(a=>`<li>${label(a)}${inCo.has(a.userId)?'':' · <i>'+tr('noCompanyYet')+'</i>'}</li>`).join('');
  return `<div id="company-admin">
    <details class="adm-sub adm-new" data-acct="co-new" ${ADM_OPEN['co-new']?'open':''}><summary>＋ ${tr('newCompany')}</summary><form id="coNewF" class="co-new"><label>${tr('companyNameL')}<input name="name" maxlength="160" required></label><label>${tr('firstMember')}<select name="userId" required><option value="">—</option>${acctOpts([])}</select></label><button class="adm-b ok">${tr('newCompany')}</button></form></details>
    ${(pack.companies||[]).length>3?`<input type="search" class="adm-search" data-admfilter="co-list" data-admfilterattr="name" placeholder="🔎 ${esc(AL('Buscar compañía','Search companies'))}">`:''}
    <div class="co-list" id="co-list">${blocks||`<p class="adm-empty">${tr('noneYet')}</p>`}</div>
    <details class="adm-sub" data-acct="co-people" ${ADM_OPEN['co-people']?'open':''}><summary>🧑‍💼 ${tr('investorAccountsL')} <span class="acct-count">${acct.filter(a=>!a.isMe).length}</span></summary><ul>${people||`<li>${tr('noneYet')}</li>`}</ul></details></div>`;
}
function investorAdminCard(){
  if(!(S.caps&&S.caps.investor))return '';
  if(S.caps.companies)return companiesAdminCard();
  const pack=S.investorAdmin||{investors:[],catalog:[]};
  if(!S.investorAdmin)return `<div class="card" style="padding:16px"><h2>${tr('investorsTitle')}</h2><p>${tr('activity.loading')}</p></div>`;
  const blocks=(pack.investors||[]).map(inv=>{
    const sheets=(inv.sheets||[]).map(s=>s.url||s.spreadsheetId).join('\n');
    const owned=(inv.listings||[]).map(l=>`<li>${esc(l.address)}, ${esc(l.city)} ${mapsBtn(l,true)} <button type="button" data-unassign="${esc(inv.userId)}|${esc(l.id)}">${tr('unassign')}</button></li>`).join('');
    const options=(pack.catalog||[]).filter(l=>l.investorId!==inv.userId).map(l=>`<option value="${esc(l.id)}">${esc(l.address)}, ${esc(l.city)}</option>`).join('');
    return `<article class="ops-showing"><b>${esc(inv.businessName||inv.name)}</b> · ${esc(inv.approvalStatus||'')} · ${esc(inv.email||'')}<p class="ops-meta">${esc(inv.representativeName||'')} · ${esc(inv.contactMethod||'')}: ${esc(inv.contactValue||'')}</p>
      <form data-sheets="${esc(inv.userId)}"><label>${tr('sheetsLabel')}<textarea name="sheets" rows="3">${esc(sheets)}</textarea></label><button class="btn-card primary">${tr('save')}</button></form>
      <p class="ops-meta">${tr('sheetNote')}</p>
      <form data-assign="${esc(inv.userId)}"><label>${tr('assignHome')}<select name="listingId"><option value="">—</option>${options}</select></label><button class="btn-card">${tr('assignHome')}</button></form>
      <ul>${owned||`<li>${tr('noneYet')}</li>`}</ul></article>`;
  }).join('');
  return `<div id="investor-admin">${blocks||`<p>${tr('noneYet')}</p>`}</div>`;
}
function dashboard(){if(S.user&&isClient()&&window.LegacyTours&&LegacyTours.clientPanel)return LegacyTours.clientPanel(dashboardFull({embed:true}));return dashboardFull();} // v40 (profile redesign): one clean profile page for agents/Admin; clients keep "Mi panel" with the same cards folded inside
/* v40 (profile redesign): hero + KPI chips, sticky section nav, folded cards. Same fields, forms, ids and handlers as before (UI only). */
const pfL=(es,en)=>S.lang==='es'?es:en;
const pfOpen=(k,def)=>{try{const m=JSON.parse(sessionStorage.getItem('lof_fold')||'{}');return k in m?!!m[k]:!!def;}catch(e){return !!def;}};
function pfUnwrap(html){ // take an old ".card" block, drop its outer box and first heading, keep everything else as-is
  if(!html)return '';try{const t=document.createElement('template');t.innerHTML=html;const c=t.content.firstElementChild;if(!c)return html;const h=c.querySelector(':scope>h2,:scope>h3');if(h)h.remove();return c.innerHTML;}catch(e){return html;}
}
function pfCard(id,icon,title,count,body,opts={}){
  const key='pf-'+id;
  return `<details class="card lf-fold pf-card${opts.cls?' '+opts.cls:''}" id="${key}" data-fold="${key}"${pfOpen(key,opts.open)?' open':''}><summary class="lf-sum pf-sum"><span class="lf-ico" aria-hidden="true">${icon}</span><span class="lf-main"><b>${title}</b>${opts.sub?`<small>${opts.sub}</small>`:''}</span>${count!=null?`<span class="ad-count${opts.hot?' on':''}">${count}</span>`:''}<span class="lf-chev" aria-hidden="true">⌄</span></summary><div class="lf-body">${body}</div></details>`;
}
function pfMore(items,n,emptyHtml){ // first n rows, the rest behind "Ver más"
  if(!items.length)return emptyHtml||'';
  const head=items.slice(0,n).join(''),rest=items.slice(n);
  return `<ul class="pf-list">${head}</ul>${rest.length?`<details class="pf-morebox"><summary class="btn-card pf-morebtn"><span class="pf-m-o">${pfL('Ver más','See more')} (${rest.length})</span><span class="pf-m-c">${pfL('Ver menos','See less')}</span></summary><ul class="pf-list">${rest.join('')}</ul></details>`:''}`;
}
function dashboardFull(opts={}){if(!S.user)return auth();if(S.isInvestor())return investorDash();const u=S.user,ap=S.agentProfile(u),ag=S.agentFor(u),D=S.data;
  const favs=D.favorites.filter(f=>f.userId===u.id).map(f=>S.listing(f.listingId)).filter(Boolean);
  const views=D.propertyViews.filter(v=>v.userId===u.id).slice(-10).reverse().map(v=>S.listing(v.listingId)).filter(Boolean);
  const clientIds=ap?new Set(S.clientsOf(u).map(c=>c.id)):new Set();
  const offers=D.offers.filter(o=>(o.userId===u.id||clientIds.has(o.userId))&&!S.isDeadOffer(o)),docs=D.documents.filter(d=>d.userId===u.id),msgs=S.myMessages().slice().reverse();
  const contacts=ap?S.clientsOf(u):(ag?[ag]:[]),nm=id=>id==='legacy-system'?pfL('Avisos de Legacy','Legacy notices'):(D.users.find(x=>x.id===id)||{}).name||((S.msgThreads||[]).find(t=>t&&t.peerId===id)||{}).peerName||'—';
  const gO=ST()?ST().group(offers,offerStageOf):{OFFER:offers,PENDING:[],CLOSED:[]};
  const activeO=gO.OFFER,pendO=gO.PENDING,closedO=gO.CLOSED; // Offer -> Pending -> Closed (display only)
  const ph=l=>(Array.isArray(l.photoUrls)&&l.photoUrls[0])||l.photoUrl||'listing-placeholder.svg';
  const homeRow=l=>`<li class="with-maps"><button type="button" class="pf-row" data-open="${esc(l.id)}"><img src="${esc(ph(l))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='listing-placeholder.svg'"><span class="lf-main"><b>${title(l)}</b></span>${badge(l.status)}</button>${mapsBtn(l,true)}</li>`;
  // ----- offers (same content as before: tx docs, inspections, tracker, closing box with commission/final contract) -----
  const offerLi=o=>{const l=S.listing(o.listingId)||{};const mine=o.userId===u.id;return `<li class="lf-li"><details class="lf-fold" id="offer-${esc(o.id)}" data-fold="myo-${esc(o.id)}"${(foldOpen('myo-'+o.id)||dealWants(o.id))?' open':''}><summary class="lf-sum"><span class="lf-main"><b>${esc(l.address||'—')}</b>${mapsBtn(l,true)}<small>${S.money(o.offerPrice)}${mine?'':` · ${esc(nm(o.userId))}`}</small></span>${offerBadge(o.status)}<span class="lf-chev" aria-hidden="true">⌄</span></summary><div class="lf-body">${mine?'':` <small>· ${cx('clientOffer')}: ${esc(nm(o.userId))}</small>`}${(()=>{/* v54: agent/Admin see the deal here (never an empty body) */const db=window.LegacyTours&&LegacyTours.dealBox?LegacyTours.dealBox(o.id):'';return db||`<p class="ops-meta">${S.money(o.offerPrice)}${o.downPayment!=null?` · ${tr('down')} ${S.money(o.downPayment)}`:''}${o.monthlyPayment!=null?` · ${S.money(o.monthlyPayment)}${tr('perMo')}`:''}${o.createdAt?` · ${esc(new Date(o.createdAt).toLocaleDateString(S.lang==='es'?'es-US':'en-US'))}`:''}</p>`;})()}
   ${o.status==='COUNTERED'?`<div style="color:#d97706">${tr('counterLabel')}: ${S.money(o.counterPrice)} / ${tr('down')} ${S.money(o.counterDown)} / ${S.money(o.counterMonthly)}${tr('perMo')}. ${esc(o.adminNotes)}</div>`:''}
   ${o.status==='ACCEPTED'&&mine?`<div class="tx-box" style="border:2px solid #16a34a;padding:8px;border-radius:8px;margin:6px 0"><b>${tr('txDocs')}</b>${S.TX_DOCS.map(t=>{const has=docs.find(d=>d.offerId===o.id&&d.docType===t.type);
     const docLabel=S.lang==='es'?(t.labelEs||t.label):t.label;
     return `<div>${docLabel}: ${has?'✅ '+esc(has.name)+docDescHtml(has):`<input type="file" accept="${S.UPLOAD_ACCEPT}" data-txdoc="${t.type}" data-offer="${o.id}" data-listing="${o.listingId}">`}</div>`;}).join('')}${(o.inspections&&!(S.closings[o.id]&&S.closings[o.id].inspectionsWaived))?(()=>{const rep=docs.find(d=>d.offerId===o.id&&d.docType==='INSPECTION_REPORT');return `<div style="margin-top:8px;padding:8px;border:1px dashed #0284c7;border-radius:8px"><b>🔍 ${S.lang==='es'?'Inspecciones':'Inspections'}</b><br>${o.inspectionStatus==='SCHEDULED'?`${S.lang==='es'?'Programada':'Scheduled'}: <b>${esc(new Date(o.inspectionAt).toLocaleString())}</b> <button type="button" data-inspcancel="${o.id}" style="background:#dc2626;color:#fff">${S.lang==='es'?'Cancelar inspección':'Cancel inspection'}</button>`:`${o.inspectionStatus==='CANCELLED'?`<i>${S.lang==='es'?'Inspección cancelada':'Inspection cancelled'}</i><br>`:''}${S.lang==='es'?'Fecha y hora':'Date & time'}: <input type="datetime-local" id="insp-${o.id}"> <button type="button" data-inspsched="${o.id}">${S.lang==='es'?'Programar':'Schedule'}</button>`}<div style="margin-top:6px">${S.lang==='es'?'Reporte de inspección':'Inspection report'}: ${rep?'✅ '+esc(rep.name)+docDescHtml(rep):`<input type="file" accept="${S.UPLOAD_ACCEPT}" data-txdoc="INSPECTION_REPORT" data-offer="${o.id}" data-listing="${o.listingId}">`}</div></div>`;})():''}</div>`:''}${dealTracker(progOfOffer(o))}${closingPanel(o)}${mine&&S.isAgent&&S.isAgent()&&window.LegacyTours&&LegacyTours.offerClientsBox?LegacyTours.offerClientsBox(o.id):''}</div></details></li>`;};
  const stL2=(k)=>ST()?ST().label(k,S.lang):k;
  const offB=offers.length?`${activeO.length?`<ul class="pf-offers">${activeO.map(offerLi).join('')}</ul>`:`<p class="ad-empty">${pfL('No tienes ofertas nuevas.','No new offers.')}</p>`}${pendO.length?`<h4 class="oc-h stage-h">📝 ${stL2('PENDING')} <span class="ad-count">${pendO.length}</span></h4><ul class="pf-offers">${pendO.map(offerLi).join('')}</ul>`:''}${closedO.length?`<details class="lf-fold pf-sub" data-fold="pf-offers-closed"${(foldOpen('pf-offers-closed')||closedO.some(o=>dealWants(o.id)))?' open':''}><summary class="lf-sum"><span class="lf-ico" aria-hidden="true">🏁</span><span class="lf-main"><b>${stL2('CLOSED')}</b></span><span class="ad-count">${closedO.length}</span><span class="lf-chev" aria-hidden="true">⌄</span></summary><div class="lf-body"><ul class="pf-offers">${closedO.map(offerLi).join('')}</ul></div></details>`:''}`:`<p class="ad-empty">${tr('noneYet')}</p>`;
  // ----- messages: grouped by conversation, newest first; 5 per conversation and 3 conversations, the rest behind "Ver más" -----
  const conv=new Map();msgs.forEach(m=>{const peer=m.fromUserId===u.id?m.toUserId:m.fromUserId;const k=peer||'—';if(!conv.has(k))conv.set(k,[]);conv.get(k).push(m);});
  const when=m=>{const t=Date.parse(m.createdAt||'');return t?new Date(t).toLocaleString(S.lang==='es'?'es-US':'en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';};
  const msgLi=m=>`<li class="pf-msg${m.fromUserId===u.id?' me':''}"><div class="pf-msg-h"><b>${esc(nm(m.fromUserId))}</b> → ${esc(nm(m.toUserId))}<small>${esc(when(m))}</small></div>${m.listingId?`<small class="pf-msg-home">🏠 ${esc((S.listing(m.listingId)||{}).address||'')} ${mapsBtn(S.listing(m.listingId),true)}</small>`:''}<div class="pf-msg-b"><i>${esc(kindLabel(m.kind))}</i>: ${esc(m.body)}</div></li>`;
  const convItems=[...conv.entries()].map(([peer,list])=>{const last=list[0];return `<li class="lf-li pf-conv"><details class="lf-fold" data-fold="pf-conv-${esc(peer)}"${foldOpen('pf-conv-'+peer)?' open':''}><summary class="lf-sum"><span class="ad-av" aria-hidden="true">${esc(String(nm(peer)).trim().charAt(0).toUpperCase()||'?')}</span><span class="lf-main"><b>${esc(nm(peer))}</b><small>${esc(String(last.body||'').slice(0,90))}</small></span><span class="ad-count">${list.length}</span><span class="lf-chev" aria-hidden="true">⌄</span></summary><div class="lf-body">${pfMore(list.map(msgLi),5,'')}</div></details></li>`;});
  const msgForm=contacts.length?`<details class="lf-fold pf-sub pf-newmsg" data-fold="pf-newmsg"${pfOpen('pf-newmsg',false)?' open':''}><summary class="lf-sum"><span class="lf-ico" aria-hidden="true">✏️</span><span class="lf-main"><b>${pfL('Escribir mensaje','Write a message')}</b></span><span class="lf-chev" aria-hidden="true">⌄</span></summary><div class="lf-body"><form id="msgF" class="pf-form"><select name="toUserId">${contacts.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
   <select name="listingId"><option value="">${tr('propAddress')}</option>${D.listings.map(l=>`<option value="${l.id}">${esc(l.address)}, ${esc(l.city)}</option>`).join('')}</select>
   <select name="kind"><option value="MESSAGE">${tr('kindMsg')}</option><option value="REQUEST_ACCESS">${tr('requestAccess')}</option><option value="SHARE_HOUSE">${tr('shareHouse')}</option></select><textarea name="body" placeholder="${tr('kindMsg')}" required></textarea><button>${tr('send')}</button></form></div></details>`:`<p class="ad-empty">${tr('noAgentLinked')}</p>`;
  const msgB=`${msgForm}${pfMore(convItems,3,`<p class="ad-empty">${tr('noneYet')}</p>`)}`;
  // ----- profile edit (same form ids/fields) -----
  const profB=`<div class="pf-avatar-edit"><img src="${esc(u.avatarUrl||'listing-placeholder.svg')}" alt="" class="pf-av-img"><label class="btn-card pf-upbtn">📷 ${pfL('Cambiar foto','Change photo')}<input type="file" id="avatar" hidden accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif"></label></div>
   <form id="profF" class="pf-form"><label>${pfL('Nombre','Name')}<input name="name" value="${esc(u.name)}"></label><label>${pfL('Teléfono','Phone')}<input name="phone" value="${esc(u.phone)}"></label>${ap?`<label>${tr('orecLicense')}<input name="licenseNumber" value="${esc(ap.licenseNumber)}"></label><label>${tr('brokerage')}<input name="brokerage" value="${esc(ap.brokerage)}"></label><label>${S.lang==='es'?'Bio corta (la ven tus clientes)':'Short bio (your clients see it)'}<textarea name="bio" maxlength="600" rows="3">${esc(ap.bio||'')}</textarea></label><p>${tr('yourInviteCode')} <b>${esc(ap.inviteCode)}</b></p>`:''}<button>${tr('save')}</button></form>
   ${ag?`<p>${tr('yourAgent')} <b>${esc(ag.name)}</b></p>`:''}${isClient()&&window.LegacyTours&&LegacyTours.agentView?`<button type="button" class="btn-card primary" data-tab="myagent" style="margin:4px 0 10px">🤝 ${S.lang==='es'?'Mi agente':'My agent'}</button>`:''}
   <details class="lf-fold pf-sub" data-fold="pf-pw"${foldOpen('pf-pw')?' open':''}><summary class="lf-sum"><span class="lf-ico" aria-hidden="true">🔑</span><span class="lf-main"><b>${tr('changePw')}</b></span><span class="lf-chev" aria-hidden="true">⌄</span></summary><div class="lf-body"><form id="pwF" class="pf-form"><input name="cur" type="password" placeholder="${tr('currentPw')}" required><input name="pw" type="password" placeholder="${tr('newPw')}" minlength="8" required><button>${tr('updatePw')}</button></form></div></details>${accountDeleteCard()}`;
  const docsB=`${isClient()&&window.LegacyTours&&LegacyTours.clientDocsCard?pfUnwrap(LegacyTours.clientDocsCard()):''}<p class="ops-meta">${tr('folder')}: ${esc(u.folderSlug)}</p><label class="btn-card pf-upbtn">📤 ${pfL('Subir documento','Upload document')}<input type="file" hidden accept="${S.UPLOAD_ACCEPT}" id="docUp"></label>${pfMore(docs.map(d=>`<li class="pf-doc"><a href="#" data-opendoc="${esc(d.id)}">📄 ${esc(d.name)}</a>${docDescHtml(d)} <i>${esc(docTypeLabel(d.docType))}</i></li>`),5,`<p class="ad-empty">${tr('noDocs')}</p>`)}`;
  const clients=ap?S.clientsOf(u):[];
  const clientsB=pfMore(clients.map(c=>`<li class="pf-client"><a href="#" data-client="${c.id}"><b>${esc(c.name)}</b></a><small>${esc(c.email)} ${esc(c.phone)}</small></li>`),5,`<p class="ad-empty">${tr('noClients')}</p>`);
  const alertsH=alertsDash(),showsH=showingsDash();
  const unread=chatUnreadN();
  // ----- sections (order = nav order) -----
  const secs=[];
  const add=(id,icon,label,count,body,o)=>secs.push({id,icon,label,html:pfCard(id,icon,label,count,body,o)});
  add('offers','💰',tr('myOffers'),activeO.length+pendO.length,offB,{open:true,sub:[pendO.length?`${pendO.length} ${pfL('pendientes','pending')}`:'',closedO.length?`${closedO.length} ${pfL('cerradas','closed')}`:''].filter(Boolean).join(' · ')});
  add('msgs','✉️',tr('messages'),conv.size,msgB,{hot:unread>0,sub:unread?`${unread} ${pfL('sin leer','unread')}`:''});
  if(showsH)add('shows','📅',pfL('Visitas','Showings'),null,pfUnwrap(showsH));
  if(alertsH)add('alerts','🔔',tr('alerts.dash'),null,pfUnwrap(alertsH));
  add('favs','❤️',tr('favorites'),favs.length,`${pfMore(favs.map(homeRow),5,`<p class="ad-empty">${tr('noneYet')}</p>`)}${favs.length?`<div class="cd-foot"><button type="button" class="btn-card" data-tab="favorites">❤️ ${S.lang==='es'?'Ver mis favoritas':'See my favorites'}</button></div>`:''}`);
  add('views','👀',tr('viewedHomes'),views.length,pfMore(views.map(homeRow),5,`<p class="ad-empty">${tr('noneYet')}</p>`));
  if(isClient()&&window.LegacyTours&&LegacyTours.familySection)add('family','👨‍👩‍👧',pfL('Familia','Family'),LegacyTours.familyCount()||null,LegacyTours.familySection(),{hot:LegacyTours.familyHot(),sub:pfL('Busquen casa juntos','Search for a home together')});
  if(isClient())add('search','🏡',st('mySearch'),null,`${critSummary(critOf(u))}<button type="button" class="btn-card primary" data-editsearch="1">✏️ ${st('edit')}</button>`);
  add('docs','📂',tr('myDocFolder'),docs.length,docsB);
  if(ap)add('clients','👥',tr('myClients'),clients.length,clientsB);
  if(S.isAgent&&S.isAgent()&&window.LegacyBilling)add('billing','💳',tr('sub.title'),null,LegacyBilling.innerHtml(),{open:!!(LegacyBilling.wantsOpen&&LegacyBilling.wantsOpen()),sub:tr('sub.trialNote')});
  add('notif','🔔',pfL('Notificaciones','Notifications'),null,notifSettingsBody(),{sub:pfL('Qué avisos recibes en tu teléfono','Which alerts reach your phone')});
  add('profile','⚙️',pfL('Editar perfil','Edit profile'),null,profB,{sub:pfL('Foto, datos y contraseña','Photo, details and password')});
  const pending=S.isPendingApproval(u)?`<div class="pf-pending">⏳ ${S.lang==='es'?(u.approvalStatus==='REJECTED'?'Tu cuenta no fue aprobada. Contáctanos para más información.':'Tu cuenta está pendiente de aprobación. Mientras tanto puedes ver casas; podrás hacer ofertas y pedir citas cuando sea aprobada.'):(u.approvalStatus==='REJECTED'?'Your account was not approved. Contact us for more information.':'Your account is pending approval. You can browse homes meanwhile; offers and showings unlock once approved.')}</div>`:'';
  if(opts.embed)return `<div class="pf-embed">${pending}${secs.map(s=>s.html).join('')}</div>`;
  const role=S.isAdmin()?pfL('Administrador','Admin'):ap?pfL('Agente','Agent'):isClient()?pfL('Cliente','Client'):pfL('Mi cuenta','My account');
  const nClosed=closedO.length;
  const kpi=(go,icon,n,label,hot)=>`<button type="button" class="pf-kpi${hot?' on':''}" data-pfgo="pf-${go}"><span aria-hidden="true">${icon}</span><b>${n}</b><small>${label}</small></button>`;
  const hero=`<header class="ad-hero pf-hero"><div class="pf-id"><img src="${esc(u.avatarUrl||'listing-placeholder.svg')}" alt="" class="pf-hero-av"><div class="pf-id-t"><p class="ad-kicker">👤 ${role}</p><h2>${esc(u.name||'')}</h2><p class="ad-date">${esc(u.email||'')}${ap&&ap.inviteCode?` · ${tr('yourInviteCode')} <b class="pf-code">${esc(ap.inviteCode)}</b>`:''}</p></div></div>
   <div class="pf-kpis">${kpi('favs','❤️',favs.length,pfL('Favoritas','Favorites'))}${kpi('offers','💰',activeO.length,pfL('Ofertas activas','Active offers'))}${kpi('msgs','✉️',unread,pfL('Sin leer','Unread'),unread>0)}${kpi('offers','🏁',nClosed,pfL('Cierres','Closings'))}</div>
   ${!S.isAdmin()&&window.LegacyTours&&LegacyTours.agentDashVisible&&LegacyTours.agentDashVisible()?`<div class="cd-btns pf-hero-btns"><button type="button" class="btn-card primary" data-tab="agenthome">📊 ${pfL('Mi panel','My dashboard')}</button></div>`:''}</header>`;
  const navL={offers:pfL('Ofertas','Offers'),msgs:pfL('Mensajes','Messages'),shows:pfL('Visitas','Showings'),alerts:pfL('Alertas','Alerts'),favs:pfL('Favoritas','Favorites'),family:pfL('Familia','Family'),views:pfL('Vistas','Viewed'),search:pfL('Búsqueda','Search'),docs:pfL('Documentos','Documents'),clients:pfL('Clientes','Clients'),billing:tr('sub.title'),notif:pfL('Avisos','Alerts'),profile:pfL('Perfil','Profile')};
  const navOrder=['profile',...secs.map(s=>s.id).filter(x=>x!=='profile')];
  const nav=`<nav class="pf-nav" aria-label="${pfL('Secciones','Sections')}">${navOrder.map(id=>{const s=secs.find(x=>x.id===id);return `<button type="button" data-pfgo="pf-${id}"><span aria-hidden="true">${s.icon}</span> ${navL[id]||s.label}</button>`;}).join('')}</nav>`;
  return `<div class="tour-wrap ad-wrap pf-wrap">${pending}${hero}${nav}${secs.map(s=>s.html).join('')}</div>`;}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pfgo]');if(!b)return;e.preventDefault();const d=document.getElementById(b.dataset.pfgo);if(!d)return;if(!d.open)d.open=true;setTimeout(()=>d.scrollIntoView({behavior:'smooth',block:'start'}),20);});


function calendarView(){
  if(!(S.canSeeShowingCalendar&&S.canSeeShowingCalendar())){
    return `<p style="padding:18px">${S.lang==='es'?'El calendario de visitas es solo para agentes y administradores.':'The showings calendar is for agents and admins only.'}</p>`;
  }
  if(!CAL.anchor)CAL.anchor=S.chicagoYmd();
  const mode=CAL.mode||'week';
  const anchor=CAL.anchor;
  const parseYmd=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d);};
  const fmt=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const addDays=(s,n)=>{const d=parseYmd(s);d.setDate(d.getDate()+n);return fmt(d);};
  let start=anchor,end=anchor;
  if(mode==='day'){start=anchor;end=anchor;}
  else if(mode==='week'){
    const d=parseYmd(anchor);const dow=d.getDay(); // 0 Sun
    d.setDate(d.getDate()-dow);start=fmt(d);end=addDays(start,6);
  }else{ // month-ish: 28-day window centered-ish on week of anchor
    const d=parseYmd(anchor);d.setDate(1);start=fmt(d);
    const last=new Date(d.getFullYear(),d.getMonth()+1,0);end=fmt(last);
  }
  const items=(S.approvedShowingsCalendar||[]).filter(ev=>{
    const y=S.preferredYmd(ev.preferredAt);return y&&y>=start&&y<=end;
  });
  const byDay={};
  items.forEach(ev=>{const y=S.preferredYmd(ev.preferredAt);(byDay[y]=byDay[y]||[]).push(ev);});
  const days=[];for(let cur=start;;cur=addDays(cur,1)){days.push(cur);if(cur===end)break;if(days.length>40)break;}
  const title=mode==='day'?anchor:(mode==='week'?`${start} → ${end}`:`${start.slice(0,7)}`);
  const es=S.lang==='es';
  const propLabel=ev=>{
    const l=S.listing(ev.listingId);
    if(l)return `${l.address||''}, ${l.city||''}`.trim().replace(/^,\s*/,'');
    return `${ev.address||''}${ev.city?', '+ev.city:''}`.trim()||(es?'Propiedad':'Property');
  };
  return `<section style="padding:18px;display:grid;gap:14px">
    <div class="card" style="padding:16px">
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between">
        <h2 style="margin:0">📅 ${es?'Calendario de visitas aprobadas':'Approved Showings Calendar'}</h2>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn-card ${mode==='day'?'primary':''}" data-calmode="day">${es?'Día':'Day'}</button>
          <button type="button" class="btn-card ${mode==='week'?'primary':''}" data-calmode="week">${es?'Semana':'Week'}</button>
          <button type="button" class="btn-card ${mode==='month'?'primary':''}" data-calmode="month">${es?'Mes':'Month'}</button>
        </div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap">
        <button type="button" class="btn-card" data-calnav="-1">‹</button>
        <b>${esc(title)}</b>
        <button type="button" class="btn-card" data-calnav="1">›</button>
        <button type="button" class="btn-card" data-calnav="today">${es?'Hoy':'Today'}</button>
        <label style="font-size:13px;color:var(--muted)">${es?'Ir a fecha':'Jump to'} <input type="date" id="calJump" value="${esc(anchor)}"></label>
      </div>
      <p style="font-size:13px;color:var(--muted);margin:10px 0 0">${es?'Solo visitas aprobadas. Sin nombres de agentes ni clientes. Las tarjetas de propiedad muestran únicamente las de hoy.':"Approved showings only. No agent or client names. Property cards show today's visits only."}</p>
    </div>
    <div class="cal-grid">${days.map(day=>{
      const list=byDay[day]||[];
      const isToday=day===S.chicagoYmd();
      return `<div class="cal-day ${isToday?'cal-today':''}"><div class="cal-day-head">${esc(day)}${isToday?' · '+(es?'Hoy':'Today'):''}</div>
        ${list.length?list.map(ev=>{const home=S.listing(ev.listingId)||ev;return `<div class="cal-item"><b>${esc(S.formatShowingTimeOnly(ev.preferredAt))}</b><div>${esc(propLabel(ev))} ${mapsBtn(home,true)}</div></div>`;}).join(''):`<div class="cal-empty">${es?'Sin citas':'No showings'}</div>`}
      </div>`;
    }).join('')}</div>
  </section>`;
}

/* v26: Admin account lists in two drop-downs (Users / Agents) with delete; rejected accounts can be deleted. */
let ADM_OPEN={users:false,agents:false,investors:false,rejected:true};
function approvalLabel(u){const st=String(u&&u.approvalStatus||'APPROVED').toUpperCase();if(st==='PENDING')return S.lang==='es'?'⏳ Pendiente':'⏳ Pending';if(st==='REJECTED')return S.lang==='es'?'❌ Rechazada':'❌ Declined';return S.lang==='es'?'✅ Activa':'✅ Active';}
function userDelCell(u){
  if(!S.canAdminDelete())return '—';
  if(S.user&&u.id===S.user.id)return `<span class="acct-note">${S.lang==='es'?'Tu cuenta':'Your account'}</span>`;
  if(S.isMainAdmin(u))return `<span class="acct-note">${S.lang==='es'?'Admin principal':'Main admin'}</span>`;
  const ap=S.agentProfile(u);if(ap&&(ap.id==='cmvrdnn1400059d7qvhmjlsxm'||ap.inviteCode==='D2D-385TSN'))return `<span class="acct-note">${S.lang==='es'?'Agente predeterminado':'Default agent'}</span>`;
  return `<button type="button" class="btn-del" data-udel="${esc(u.id)}">🗑 ${S.lang==='es'?'Eliminar':'Delete'}</button>`;
}
function accountRows(list,agents){
  const cols=agents?7:6;
  if(!list.length)return `<tr><td colspan=${cols}>${S.lang==='es'?'No hay cuentas':'No accounts'}</td></tr>`;
  return list.map(u=>{const ap=S.agentProfile(u);return `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(roleLabel(u.role))}</td><td>${approvalLabel(u)}</td>${agents?`<td>${esc(ap&&ap.inviteCode)}</td>`:''}<td><button data-reset="${u.id}">${tr('reset')}</button></td><td>${userDelCell(u)}</td></tr>`;}).join('');
}
function investorCompanyStats(u){
  const cos=((S.companyAdmin&&S.companyAdmin.companies)||[]);
  const mine=cos.filter(c=>(c.members||[]).some(m=>m.userId===u.id));
  const homeIds=new Set();
  const closedIds=new Set();
  mine.forEach(c=>{
    (c.homes||[]).forEach(h=>{
      homeIds.add(h.id);
      if(/^(SOLD|CLOSED)$/i.test(String(h.status||''))) closedIds.add(h.id);
    });
    (c.archivedDeals||[]).forEach(d=>closedIds.add(d.id));
  });
  return {companies:mine, homes:homeIds.size, closed:closedIds.size};
}
function investorDelCell(u){
  if(!S.isAdmin()||!S.canAdminDelete())return '';
  if(S.user&&u.id===S.user.id)return `<span class="acct-note">${S.lang==='es'?'Tu cuenta':'Your account'}</span>`;
  if(u.role==='ADMIN'||S.isMainAdmin(u))return `<span class="acct-note">${S.lang==='es'?'Administrador':'Administrator'}</span>`;
  const pend=S.pendingInvestorDeleteFor&&S.pendingInvestorDeleteFor(u.id);
  if(pend){
    const when=pend.requestedAt?esc(new Date(pend.requestedAt).toLocaleString(S.lang==='es'?'es-US':'en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})):'';
    return `<span class="acct-note invdel-pend">${S.lang==='es'?'Pendiente de aprobación':'Pending approval'}${when?' · '+when:''}</span>`;
  }
  return `<button type="button" class="btn-del" data-invdel="${esc(u.id)}">🗑 ${S.lang==='es'?'Eliminar':'Delete'}</button>`;
}
function investorRows(list){
  if(!list.length)return `<tr><td colspan=6>${S.lang==='es'?'No hay cuentas de inversionistas':'No investor accounts'}</td></tr>`;
  return list.map(u=>{
    const st=investorCompanyStats(u);
    const names=st.companies.map(c=>c.name).filter(Boolean).join(' · ')||'—';
    return `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(names)}</td><td>${st.homes}</td><td>${st.closed}</td><td>${investorDelCell(u)}</td></tr>`;
  }).join('');
}
function accountsCard(D){
  const byName=(a,b)=>String(a.name||a.email||'').localeCompare(String(b.name||b.email||''));
  const agents=D.users.filter(u=>u.role==='AGENT').sort(byName);
  const investors=D.users.filter(u=>u.role==='INVESTOR').sort(byName);
  const users=D.users.filter(u=>u.role!=='AGENT'&&u.role!=='INVESTOR').sort(byName);
  const head=agents=>`<tr><th>${tr('colName')}</th><th>${tr('email')}</th><th>${tr('colRole')}</th><th>${S.lang==='es'?'Estado':'Status'}</th>${agents?`<th>${tr('colInvite')}</th>`:''}<th>${tr('colResetPw')}</th><th>${S.lang==='es'?'Eliminar':'Delete'}</th></tr>`;
  const invHead=`<tr><th>${tr('colName')}</th><th>${tr('email')}</th><th>${S.lang==='es'?'Compañía / compañías':'Company / companies'}</th><th>${S.lang==='es'?'Casas':'Homes'}</th><th>${tr('closedDeals')}</th><th>${S.lang==='es'?'Eliminar':'Delete'}</th></tr>`;
  return `<div class="card" style="padding:16px"><h2>${tr('usersAgents')}</h2>
  <details class="acct-group" data-acct="users" ${ADM_OPEN.users?'open':''}><summary>👥 ${S.lang==='es'?'Usuarios':'Users'} <span class="acct-count">${users.length}</span></summary><div class="table-scroll"><table>${head(false)}${accountRows(users,false)}</table></div></details>
  <details class="acct-group" data-acct="agents" ${ADM_OPEN.agents?'open':''}><summary>🪪 ${S.lang==='es'?'Agentes':'Agents'} <span class="acct-count">${agents.length}</span></summary><div class="table-scroll"><table>${head(true)}${accountRows(agents,true)}</table></div></details>
  <details class="acct-group" data-acct="investors" ${ADM_OPEN.investors?'open':''}><summary>🏢 ${tr('investorsTitle')} <span class="acct-count">${investors.length}</span></summary><div class="table-scroll"><table>${invHead}${investorRows(investors)}</table></div></details>
  </div>`;
}
function rejectedAccounts(D){
  const rej=D.users.filter(u=>u.approvalStatus==='REJECTED');
  if(!rej.length)return '';
  return `<details class="acct-group" data-acct="rejected" ${ADM_OPEN.rejected?'open':''} style="margin-top:12px"><summary>❌ ${S.lang==='es'?'Rechazadas':'Declined'} <span class="acct-count">${rej.length}</span></summary><div class="table-scroll"><table><tr><th>${tr('colName')}</th><th>${tr('email')}</th><th>${tr('colRole')}</th><th>${tr('colActions')}</th></tr>${rej.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(roleLabel(u.role))}</td><td><button data-approve="${u.id}" style="background:#16a34a;color:#fff">${S.lang==='es'?'Aprobar':'Approve'}</button> ${userDelCell(u)}</td></tr>`).join('')}</table></div></details>`;
}
function adminConfirmDelete(u){
  const who=`${u.name||''} <${u.email||''}>`;
  const isAdm=u.role==='ADMIN'||(S.isMainAdminEmail&&S.isMainAdminEmail(u.email));
  if(isAdm){
    const typed=prompt(S.lang==='es'?`Vas a eliminar una cuenta de ADMINISTRADOR: ${who}.\nEsto no se puede deshacer. Escribe su correo para confirmar:`:`You are deleting an ADMINISTRATOR account: ${who}.\nThis cannot be undone. Type their email to confirm:`);
    if(typed==null)return null;
    if(String(typed).trim().toLowerCase()!==String(u.email||'').trim().toLowerCase()){alert(S.lang==='es'?'El correo no coincide. No se eliminó nada.':'The email does not match. Nothing was deleted.');return null;}
    return {confirmAdmin:String(typed).trim()};
  }
    if(u.role==='INVESTOR'){
    if(S.isOwnerAdmin&&S.isOwnerAdmin()){
      const typed=prompt(S.lang==='es'?`Vas a eliminar la cuenta de inversionista de ${who}.\nSe quita su acceso (inicio de sesión, membresías en compañías y notificaciones). Las compañías, casas, tratos cerrados y documentos se quedan para el resto de la compañía. Esto no se puede deshacer.\n\nEscribe su correo o DELETE para confirmar:`:`You are about to delete the investor account of ${who}.\nThis removes their login, company memberships and notifications. Companies, homes, closed deals and documents stay with the company. This cannot be undone.\n\nType their email or DELETE to confirm:`);
      if(typed==null)return null;
      const t=String(typed).trim();
      const email=String(u.email||'').trim().toLowerCase();
      if(t.toUpperCase()!=='DELETE'&&t.toLowerCase()!==email){alert(S.lang==='es'?'El texto no coincide. No se eliminó nada.':'The text does not match. Nothing was deleted.');return null;}
      return {investor:true,confirmEmail:t};
    }
    const ok=confirm(S.lang==='es'?`¿Pedir la eliminación de la cuenta de inversionista de ${who}?\nNo se borra todavía. El administrador principal debe aprobarla. Las compañías, casas, tratos cerrados y documentos se quedan para el resto de la compañía.`:`Request deletion of the investor account of ${who}?\nNothing is deleted yet. The owner admin must approve it. Companies, homes, closed deals and documents stay with the company.`);
    return ok?{investor:true,needsApproval:true}:null;
  }
  const ok=confirm(S.lang==='es'?`¿Eliminar la cuenta de ${who}?\nSe borran su acceso, perfil, favoritos, vistas, mensajes, citas, ofertas y documentos. Esto no se puede deshacer.`:`Delete the account of ${who}?\nThis removes their login, profile, favorites, views, messages, showings, offers and documents. This cannot be undone.`);
  return ok?{}:null;
}
/* v39 (6:32 PM): Admin redesigned for phone + desktop: hero with quick stats, sticky section chips, collapsible section cards, cards instead of cramped tables. Same actions/data attributes as before. */
const AL=(es,en)=>S.lang==='es'?es:en;
/* v39 (7:09 PM): dead offers / showings disappear from every view (hidden only; nothing is deleted). Auto-voided offers stay 48 h. */
const DEAD_ST=['REJECTED','DECLINED','WITHDRAWN','CANCELLED','CANCELED','FELL_THROUGH','DELETED','EXPIRED'];
S.isDeadOffer=o=>{if(!o)return true;const st=String(o.status||'').toUpperCase();const ids=(window.LegacyTours&&LegacyTours.deadOfferIds&&LegacyTours.deadOfferIds())||[];if(ids.includes(o.id))return true;if(DEAD_ST.includes(st))return true;if(st==='INVALIDATED'){const t=Date.parse(o.invalidatedAt||o.updatedAt||'');return !t||Date.now()-t>48*36e5;}return false;};
S.isDeadShowing=sh=>{const st=String(sh&&sh.status||'REQUESTED').toUpperCase();if(['DENIED','CANCELLED','CANCELED','DECLINED','NO_SHOW','EXPIRED'].includes(st))return true;return st==='REQUESTED'&&Date.parse(sh.preferredAt||'')<Date.now()-12*36e5;};
const foldOpen=k=>{try{return !!(JSON.parse(sessionStorage.getItem('lof_fold')||'{}')[k]);}catch(e){return false;}};
function admSec(id,icon,title,count,body,opts={}){
  const key='sec-'+id;if(!(key in ADM_OPEN))ADM_OPEN[key]=!!opts.open;
  return `<details class="adm-sec${opts.warn?' warn':''}" id="adm-${id}" data-acct="${key}" ${ADM_OPEN[key]?'open':''}><summary><span class="adm-sec-i" aria-hidden="true">${icon}</span><span class="adm-sec-t">${title}</span>${count!=null?`<span class="adm-count${opts.warn&&count?' on':''}">${count}</span>`:''}<span class="adm-chev" aria-hidden="true">⌄</span></summary><div class="adm-sec-b">${opts.hint?`<p class="ops-meta adm-hint">${opts.hint}</p>`:''}${body}</div></details>`;
}
function admTourLine(o){
  const p=window.LegacyTours&&LegacyTours.tourOfferInfo&&LegacyTours.tourOfferInfo(o.id);if(!p||!p.checklist)return '';
  const c=p.checklist.find(x=>!['APPROVED','DONE','NA'].includes(x.status));
  const st=p.invalidatedAt?AL('❌ Anulada (plazo vencido)','❌ Voided (deadline passed)'):p.decision==='DENIED'?AL('❌ Negada','❌ Denied'):p.counter&&p.counter.status==='OPEN'&&!p.decision?AL('↩️ Contraoferta enviada — esperando al agente','↩️ Counteroffer sent — waiting for the agent'):!p.decision?AL('🆕 Esperando pre-aprobación','🆕 Waiting for pre-approval'):LegacyTours.stepName?LegacyTours.stepName(p):c?AL(`✅ Pre-aprobada · Paso ${c.n}/7`,`✅ Pre-approved · Step ${c.n}/7`):AL('🎉 Completada','🎉 Completed');
  const stepsOnCard=p.decision==='PRE_APPROVED'&&!p.dead&&!!(window.LegacyTours&&LegacyTours.closingFlowBox);
  return `<p class="adm-flow"><b>${esc(st)}</b>${stepsOnCard?'':` <a href="#tours&offer=${esc(o.id)}">${AL('Ver pasos','See steps')}</a>`}</p>`+((p.depositDocs||[]).length&&LegacyTours.depositFiles?`<div class="adm-flow">💵 ${AL('Depósito de $1,000','$1,000 deposit')}: <b>${p.depositApprovedAt?AL('✅ aprobado','✅ approved'):AL('🔎 por verificar','🔎 to verify')}</b>${LegacyTours.depositFiles(p)}</div>`:'');
}
/* Deal pipeline (Showing -> Offer -> Pending -> Closed): each offer shows only in its current stage. Display only; nothing stored changes. */
const ST=()=>window.LegacyStages;
function offerStageOf(o){
  const fp=window.LegacyTours&&LegacyTours.tourOfferInfo?LegacyTours.tourOfferInfo(o.id):null;
  return ST()?ST().offerStage(o,fp&&fp.offerId?fp:null,S.closings&&S.closings[o.id]):'OFFER';
}
function admDealStages(D){
  const live=D.offers.filter(o=>!S.isDeadOffer(o));
  const g=ST()?ST().group(live,offerStageOf):{OFFER:live,PENDING:[],CLOSED:[]};
  const shows=(D.showings||[]).filter(sh=>!S.isDeadShowing(sh));
  const sg={SHOWING:[],PAST:[]};
  shows.forEach(sh=>{(ST()?ST().showingStage(sh):'SHOWING')==='SHOWING'?sg.SHOWING.push(sh):sg.PAST.push(sh);});
  return {offers:g.OFFER,pending:g.PENDING,closed:g.CLOSED,showings:sg.SHOWING,pastShowings:sg.PAST,live,shows};
}
function admOffers(D,stage){
  const st=stage||'OFFER';
  const G=admDealStages(D),src=st==='PENDING'?G.pending:st==='CLOSED'?G.closed:G.offers;
  const list=src.slice().reverse();
  if(!list.length)return `<p class="adm-empty">${st==='OFFER'?tr('noOffers'):AL('Nada por aquí todavía','Nothing here yet')}</p>`;
  return `<div class="adm-grid">${list.map(o=>{const l=S.listing(o.listingId)||{},u=D.users.find(x=>x.id===o.userId)||{};const done=o.status==='CLOSED'||o.status==='FELL_THROUGH';const prog=progOfOffer(o),cp=closingPanel(o);
    const fp=window.LegacyTours&&LegacyTours.tourOfferInfo?LegacyTours.tourOfferInfo(o.id):null,flow=!!(fp&&fp.offerId);
    const decided=['ACCEPTED','CLOSED','FELL_THROUGH','INVALIDATED'].includes(String(o.status||'').toUpperCase())||(flow&&!!fp.decision);
    const addr=String(l.address||(fp&&fp.home&&fp.home.address)||'').split(',')[0].trim()||AL('Sin dirección','No address');
    const fk='admo-'+o.id,op=foldOpen(fk)||dealWants(o.id)||(o.status==='SUBMITTED'&&!flow);
    return `<details class="adm-card adm-offer lf-fold" id="offer-${esc(o.id)}" data-fold="${esc(fk)}"${op?' open':''}><summary class="lf-sum"><span class="lf-main"><b>${esc(addr)}</b>${mapsBtn(l.address?l:(fp&&fp.home)||{},true)}<small>${S.money(o.offerPrice)} · ${esc(u.name||'—')}</small></span>${flow&&LegacyTours.stepChip?LegacyTours.stepChip(fp):offerBadge(o.status)}<span class="lf-chev" aria-hidden="true">⌄</span></summary><div class="lf-body">
      <div class="adm-kv"><span>👤 ${esc(u.name||'—')}</span><span>💲 <b>${S.money(o.offerPrice)}</b> · ${tr('down')} ${S.money(o.downPayment)} · ${S.money(o.monthlyPayment)}${tr('perMo')}</span>${o.status==='COUNTERED'?`<span class="adm-ctr">↩️ ${tr('counterLabel')}: ${S.money(o.counterPrice)} / ${S.money(o.counterDown)} / ${S.money(o.counterMonthly)}</span>`:''}</div>
      ${admTourLine(o)}
      ${window.LegacyTours&&LegacyTours.offerClientsBox?LegacyTours.offerClientsBox(o.id):''}
      <div class="adm-acts">${st==='PENDING'&&!done?`<button type="button" class="adm-b ok deal-closed-btn" data-dealclosed="${esc(o.id)}">🏁 ${AL('Trato cerrado','Deal closed')}</button>`:''}${done||decided?'':`<button data-acc="${o.id}" class="adm-b ok">✅ ${tr('accept')}</button><button data-ctr="${o.id}" class="adm-b warn">↩️ ${tr('counterOffer')}</button><button data-rej="${o.id}" class="adm-b no">✕ ${tr('reject')}</button>`}${S.canAdminDelete()?`<button type="button" class="adm-b ghost btn-del" data-offdel="${esc(o.id)}" title="${AL('Eliminar oferta','Delete offer')}">🗑</button>`:''}</div>
      ${flow?(cp?`<details class="adm-sub" data-fold="admcf-${esc(o.id)}"${foldOpen('admcf-'+o.id)?' open':''}><summary>🏁 ${AL('Cierre, documentos y avance','Closing, documents and progress')}</summary>${cp}</details>`:''):prog||cp?`<details class="adm-sub"${o.status==='ACCEPTED'?' open':''}><summary>🏁 ${AL('Cierre, documentos y avance','Closing, documents and progress')}</summary>${dealTracker(prog)}${cp}</details>`:''}</div></details>`;}).join('')}</div>`;
}
function admPending(D){
  const pend=D.users.filter(u=>u.approvalStatus==='PENDING');
  return `${pend.length?`<div class="adm-grid">${pend.map(u=>{const ap=S.agentProfile(u);const info=ap?(ap.licenseNumber||'')+' / '+(ap.brokerage||''):(u.investorProfile?(u.investorProfile.businessName||'')+' / '+(u.investorProfile.representativeName||'')+' / '+(u.investorProfile.contactMethod||'')+': '+(u.investorProfile.contactValue||''):'—');
    return `<article class="adm-card"><div class="adm-card-h"><div><b>${esc(u.name||'—')}</b><small>${esc(u.email)}</small></div><span class="adm-chip">${esc(roleLabel(u.role))}</span></div><div class="adm-kv"><span>🪪 ${esc(info)}</span><span>🗓️ ${esc(new Date(u.createdAt).toLocaleDateString())}</span></div><div class="adm-acts"><button data-approve="${u.id}" class="adm-b ok">✅ ${AL('Aprobar','Approve')}</button><button data-decline="${u.id}" class="adm-b no">✕ ${AL('Rechazar','Decline')}</button>${S.canAdminDelete()?`<button type="button" class="adm-b ghost btn-del" data-rejdel="${esc(u.id)}">🗑 ${AL('Rechazar y eliminar','Decline & delete')}</button>`:''}</div></article>`;}).join('')}</div>`:`<p class="adm-empty">✅ ${AL('No hay cuentas pendientes','No accounts pending')}</p>`}${rejectedAccounts(D)}`;
}
function admShowings(D,past){
  const G=admDealStages(D);
  const list=(past?G.pastShowings:G.showings).slice().sort((a,b)=>String(b.preferredAt||'').localeCompare(String(a.preferredAt||'')));
  if(!list.length)return past?'':`<p class="adm-empty">${AL('Aún no hay solicitudes de visita','No showing requests yet')}</p>`;
  return `<div class="adm-grid">${list.map(sh=>{const l=S.listing(sh.listingId)||{},u=(D.users.find(x=>x.id===sh.userId)||{}),st=String(sh.status||'REQUESTED').toUpperCase();
    const b=st==='APPROVED'?'✅ '+tr('showingApproved'):st==='DENIED'?'❌ '+tr('showingDenied'):'⏳ '+tr('showingRequested');
    const acts=st==='REQUESTED'?`<button data-showacc="${sh.id}" class="adm-b ok">✅ ${AL('Aprobar','Approve')}</button><button data-showden="${sh.id}" class="adm-b no">✕ ${AL('Rechazar','Deny')}</button>`:(st==='APPROVED'&&S.caps&&S.caps.investor?`<button type="button" class="adm-b" data-showcan="${sh.id}">${tr('cancelShowing')}</button><button type="button" class="adm-b" data-showmsg="${sh.id}">${tr('messageAgent')}</button>`:'');
    return `<article class="adm-card"><div class="adm-card-h"><div><b>${esc(l.address||sh.listingId)}</b><small>${esc(l.city||'')}</small> ${mapsBtn(l.address?l:sh,true)}</div><span class="adm-chip">${b}</span></div><div class="adm-kv"><span>👤 ${esc(u.name||'—')}</span><span>📅 ${esc(S.formatShowingWhen?S.formatShowingWhen(sh.preferredAt):sh.preferredAt)}</span></div>${acts?`<div class="adm-acts">${acts}</div>`:''}</article>`;}).join('')}</div>`;
}
function admListings(D){
  const counts={};D.listings.forEach(l=>counts[l.status]=(counts[l.status]||0)+1);
  const filt=`<div class="adm-tools"><input type="search" class="adm-search" data-admfilter="adm-homes-list" placeholder="🔎 ${esc(AL('Buscar dirección o ciudad','Search address or city'))}" aria-label="${esc(AL('Buscar casas','Search homes'))}"><div class="adm-chips" role="group">${['ALL',...S.STATUSES.filter(s=>counts[s])].map(s=>`<button type="button" class="adm-fchip${s==='ALL'?' on':''}" data-admstatus="${s}" data-admlist="adm-homes-list">${s==='ALL'?AL('Todas','All'):esc(S.statusText(s))} <b>${s==='ALL'?D.listings.length:counts[s]}</b></button>`).join('')}</div></div>`;
  const more=D.listings.length>12?`<button type="button" class="adm-b adm-more" data-admmore="adm-homes-list">${AL('Mostrar todas las casas','Show all homes')} (${D.listings.length})</button>`:'';
  return filt+`<div class="adm-grid adm-homes${ADM_OPEN.homesAll?'':' clip'}" id="adm-homes-list">${D.listings.map(l=>`<article class="adm-card adm-home" data-row="${l.id}" data-q="${esc((l.address+' '+l.city).toLowerCase())}" data-st="${esc(l.status)}">
    <div class="adm-card-h"><div><b>${esc(l.address)}</b><small>${esc(l.city)}</small> ${mapsBtn(l,true)}</div><select data-status="${l.id}" aria-label="${esc(tr('colStatus'))}">${S.STATUSES.map(s=>`<option value="${s}" ${l.status===s?'selected':''}>${S.statusText(s)}</option>`).join('')}</select></div>
    <div class="adm-money"><label>${tr('price')} $<input data-f="askingPrice" type="number" inputmode="decimal" value="${l.askingPrice/100}"></label><label>${tr('down')} $<input data-f="downPayment" type="number" inputmode="decimal" value="${l.downPayment/100}"></label><label>${tr('monthly')} $<input data-f="monthlyPayment" type="number" inputmode="decimal" value="${l.monthlyPayment/100}"></label></div>
    ${S.caps&&S.caps.investor?`<label class="adm-insp">${tr('inspectionDate')}<input data-insp="${esc(l.id)}" type="datetime-local" value="${esc(toLocalInput(l.inspectionAt))}"></label>`:''}
    <div class="adm-acts listing-actions"><button type="button" class="adm-b ok" data-save="${esc(l.id)}">💾 ${tr('save')}</button><button type="button" class="adm-b copy-link-btn" data-copylink="${esc(l.id)}">🔗 ${tr('share.copyLink')}</button>${S.caps&&S.caps.ready?`<button type="button" class="adm-b copy-link-btn" data-activity="${esc(l.id)}">📈 ${tr('activity.button')}</button>`:''}</div></article>`).join('')}</div>${ADM_OPEN.homesAll?'':more}`;
}
function admAccounts(D){
  const byName=(a,b)=>String(a.name||a.email||'').localeCompare(String(b.name||b.email||''));
  const agents=D.users.filter(u=>u.role==='AGENT').sort(byName);
  const investors=D.users.filter(u=>u.role==='INVESTOR').sort(byName);
  const users=D.users.filter(u=>u.role!=='AGENT'&&u.role!=='INVESTOR').sort(byName);
  const rows=(list,ag)=>list.length?`<ul class="adm-people">${list.map(u=>{const ap=S.agentProfile(u);return `<li><span class="adm-av" aria-hidden="true">${esc(String(u.name||u.email||'?').trim().charAt(0).toUpperCase())}</span><div class="adm-pbody"><b>${esc(u.name||'—')}</b><small>${esc(u.email)}</small><small>${esc(roleLabel(u.role))} · ${approvalLabel(u)}${ag&&ap&&ap.inviteCode?` · ${tr('colInvite')}: <code>${esc(ap.inviteCode)}</code>`:''}</small></div><div class="adm-pacts"><button data-reset="${u.id}" class="adm-b ghost" title="${esc(tr('colResetPw'))}">🔑 ${tr('reset')}</button>${userDelCell(u)}</div></li>`;}).join('')}</ul>`:`<p class="adm-empty">${AL('No hay cuentas','No accounts')}</p>`;
  const invRows=investors.length?`<ul class="adm-people">${investors.map(u=>{const st=investorCompanyStats(u);const names=st.companies.map(c=>c.name).filter(Boolean).join(' · ')||'—';return `<li><span class="adm-av" aria-hidden="true">${esc(String(u.name||u.email||'?').trim().charAt(0).toUpperCase())}</span><div class="adm-pbody"><b>${esc(u.name||'—')}</b><small>${esc(u.email)}</small><small>${esc(names)} · ${st.homes} ${AL('casas','homes')} · ${st.closed} ${tr('closedDeals')}</small></div><div class="adm-pacts">${investorDelCell(u)}</div></li>`;}).join('')}</ul>`:`<p class="adm-empty">${AL('No hay cuentas de inversionistas','No investor accounts')}</p>`;
  return `<input type="search" class="adm-search" data-admfilter="adm-people-wrap" placeholder="🔎 ${esc(AL('Buscar nombre o correo','Search name or email'))}"><div id="adm-people-wrap">
  <details class="acct-group" data-acct="users" ${ADM_OPEN.users?'open':''}><summary>👥 ${AL('Usuarios','Users')} <span class="acct-count">${users.length}</span></summary>${rows(users,false)}</details>
  <details class="acct-group" data-acct="agents" ${ADM_OPEN.agents?'open':''}><summary>🪪 ${AL('Agentes','Agents')} <span class="acct-count">${agents.length}</span></summary>${rows(agents,true)}</details>
  <details class="acct-group" data-acct="investors" ${ADM_OPEN.investors?'open':''}><summary>🏢 ${tr('investorsTitle')} <span class="acct-count">${investors.length}</span></summary>${invRows}</details></div>`;
}
function jumpAdminSection(id){
  const sec=document.getElementById('adm-'+id);if(!sec)return;
  if(sec.tagName==='DETAILS'&&!sec.open)sec.open=true;
  const y=sec.getBoundingClientRect().top+window.scrollY-((document.querySelector('.adm-nav')||{}).offsetHeight||0)-(document.querySelector('.app-header')||{offsetHeight:0}).offsetHeight-8;
  window.scrollTo({top:Math.max(0,y),behavior:'smooth'});
}
function admInvestorDeletes(){
  const all=S.investorDeletes||[];
  const pending=all.filter(r=>r&&r.status==='REQUESTED');
  const recent=all.filter(r=>r&&r.status!=='REQUESTED').slice(0,8);
  const owner=S.isOwnerAdmin&&S.isOwnerAdmin();
  const fmt=ts=>ts?esc(new Date(ts).toLocaleString(S.lang==='es'?'es-US':'en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})):'';
  const who=t=>`${esc((t&&t.name)||'—')} <${esc((t&&t.email)||'')}>`;
  const by=r=>r.requestedBy?`${esc(r.requestedBy.name||r.requestedBy.email||'—')}`:'—';
  if(!pending.length&&!recent.length)return `<p class="adm-empty">${AL('No hay solicitudes de eliminación de inversionistas.','There are no investor deletion requests.')}</p>`;
  const pendRows=pending.length?pending.map(r=>`<li class="invdel-item"><div class="adm-pbody"><b>${who(r.target)}</b><small>${AL('Solicitado por','Requested by')} ${by(r)} · ${fmt(r.requestedAt)}</small></div><div class="adm-pacts">${owner?`<button type="button" class="adm-b ok" data-invdelok="${esc(r.id)}">${AL('Aprobar','Approve')}</button> <button type="button" class="adm-b no" data-invdelno="${esc(r.id)}">${AL('Rechazar','Reject')}</button>`:`<span class="acct-note">${AL('Pendiente de aprobación','Pending approval')}</span>`}</div></li>`).join(''):`<p class="adm-empty">${AL('No hay solicitudes pendientes.','There are no pending requests.')}</p>`;
  const recRows=recent.length?`<details class="adm-sub"><summary>${AL('Recientes','Recent')} (${recent.length})</summary><ul class="adm-people">${recent.map(r=>`<li><div class="adm-pbody"><b>${who(r.target)}</b><small>${r.status==='DONE'?AL('Eliminada','Deleted'):AL('Rechazada','Rejected')} · ${fmt(r.decidedAt||r.requestedAt)} · ${by(r)}</small></div></li>`).join('')}</ul></details>`:'';
  return `<ul class="adm-people invdel-list">${pending.length?pendRows:''}</ul>${pending.length?'':pendRows}${recRows}`;
}
function admin(){if(!S.isAdmin())return `<p style="padding:18px">${tr('adminsOnly')}</p>`;const D=S.data;
  const pend=D.users.filter(u=>u.approvalStatus==='PENDING').length;
  const invPend=(S.investorDeletes||[]).filter(r=>r&&r.status==='REQUESTED').length;
  if(window.LegacyTours&&LegacyTours.tourOfferInfo)LegacyTours.tourOfferInfo('');
  const G=admDealStages(D);
  const openOffers=G.offers.length,pendDeals=G.pending.length,closedDeals=G.closed.length;
  const reqShow=G.showings.filter(s=>String(s.status||'REQUESTED').toUpperCase()==='REQUESTED').length;
  const stL=(k,one)=>ST()?ST().label(k,S.lang,one):k;
  const active=D.listings.filter(l=>l.status==='AVAILABLE').length;
  const coN=S.companyAdmin&&S.companyAdmin.companies?S.companyAdmin.companies.length:null;
  const hour=+new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'numeric',hour12:false}).format(new Date());
  const hello=hour<12?AL('Buenos días','Good morning'):hour<19?AL('Buenas tardes','Good afternoon'):AL('Buenas noches','Good evening');
  const nm=String(S.user&&S.user.name||'').split(' ')[0];
  const k=(id,icon,n,label,warn)=>`<button type="button" class="adm-kpi${warn?' warn':''}" data-admjump="${id}"><span aria-hidden="true">${icon}</span><b>${n}</b><small>${label}</small></button>`;
  const nav=[['showings','📅',stL('SHOWING')],['offers','💰',stL('OFFER')],['deals-pending','📝',stL('PENDING')],['deals-closed','🏁',stL('CLOSED')],['companies','🏢',AL('Compañías','Companies')],['homes','🏠',AL('Casas','Homes')],['accounts','👥',AL('Usuarios','Users')],['investdel','🗑',AL('Borrados','Deletions')],['pending','⏳',AL('Por aprobar','To approve')]];
  const hero=`<header class="adm-hero"><div class="adm-hero-top"><div><p class="ad-kicker">🛡️ ${AL('Administración','Administration')}</p><h2>${hello}${nm?', '+esc(nm):''}</h2><p class="adm-tag">Legacy - Owner Finance</p></div>${window.LegacyTours&&LegacyTours.sellerDashVisible&&LegacyTours.sellerDashVisible()?`<button type="button" class="adm-hero-btn" data-tab="sellerhome">📊 ${AL('Panel de compañía','Company dashboard')}</button>`:''}</div>
    <div class="adm-kpis">${k('offers','💰',openOffers,AL('Ofertas abiertas','Open offers'),openOffers>0)}${k('deals-pending','📝',pendDeals,AL('Tratos pendientes','Pending deals'))}${k('pending','⏳',pend,AL('Cuentas por aprobar','Accounts to approve'),pend>0)}${k('investdel','🗑',invPend,AL('Borrados por aprobar','Deletions to approve'),invPend>0)}${k('showings','📅',reqShow,AL('Visitas por aprobar','Showings to approve'),reqShow>0)}${k('homes','🏠',active,AL('Casas disponibles','Available homes'))}</div></header>`;
  const chips=`<nav class="adm-nav" aria-label="${esc(AL('Secciones','Sections'))}">${nav.map(([id,i,t])=>`<button type="button" data-admjump="${id}">${i} ${t}</button>`).join('')}</nav>`;
  return `<section class="adm-wrap">${hero}${chips}
   ${invPend?admSec('investdel','🗑',AL('Eliminación de inversionistas por aprobar','Investor deletions awaiting approval'),invPend,admInvestorDeletes(),{open:true,warn:true,hint:S.isOwnerAdmin()&&S.isOwnerAdmin()?AL('Tú apruebas o rechazas. Hasta que apruebes, la cuenta sigue activa.','You approve or reject these. The account stays active until you approve.'):AL('Tú enviaste estas solicitudes. La cuenta no se elimina hasta que el administrador principal las apruebe.','You sent these requests. The account is not deleted until the owner admin approves them.')}):''}
   ${pend?admSec('pending','⏳',AL('Cuentas pendientes de aprobación','Accounts pending approval'),pend,admPending(D),{open:true,warn:true}):''}
   ${admSec('showings','📅',AL('Citas (solicitudes de visita)','Showings (showing requests)'),G.showings.length,admShowings(D)+(G.pastShowings.length?`<details class="adm-sub" data-fold="adm-past-shows"${foldOpen('adm-past-shows')?' open':''}><summary>🗂 ${AL('Citas pasadas','Past showings')} (${G.pastShowings.length})</summary>${admShowings(D,true)}</details>`:''),{open:reqShow>0})}
   ${admSec('offers','💰',stL('OFFER'),G.offers.length,admOffers(D,'OFFER'),{open:openOffers>0,hint:ST()?ST().hint('OFFER',S.lang):''})}
   ${admSec('deals-pending','📝',stL('PENDING'),G.pending.length,admOffers(D,'PENDING'),{open:G.pending.length>0,hint:ST()?ST().hint('PENDING',S.lang):''})}
   ${admSec('deals-closed','🏁',stL('CLOSED'),G.closed.length,admOffers(D,'CLOSED'),{hint:ST()?ST().hint('CLOSED',S.lang):''})}
   ${S.caps&&S.caps.investor?admSec('companies','🏢',S.caps.companies?tr('companiesTitle'):tr('investorsTitle'),coN,investorAdminCard(),{hint:S.caps.companies?tr('companiesHint'):''}):''}
   ${admSec('homes','🏠',tr('listings'),D.listings.length,admListings(D))}
   ${admSec('accounts','👥',tr('usersAgents'),D.users.length,admAccounts(D))}
   ${invPend?'':admSec('investdel','🗑',AL('Eliminación de inversionistas','Investor account deletions'),0,admInvestorDeletes())}
   ${pend?'':admSec('pending','⏳',AL('Cuentas pendientes de aprobación','Accounts pending approval'),0,admPending(D))}
   ${admArchive(D)}
  </section>`;}
function admArchive(D){
  const offs=D.offers.filter(o=>S.isDeadOffer(o)).reverse(),shows=(D.showings||[]).filter(sh=>S.isDeadShowing(sh));
  const ids=new Set(offs.map(o=>o.id));const tA=((window.LegacyTours&&LegacyTours.archive&&LegacyTours.archive())||[]).filter(x=>!(x.kind==='OFFER'&&ids.has(x.id)));
  const n=offs.length+shows.length+tA.length;if(!n)return '';
  const why=r=>({DENIED:AL('Negada','Denied'),VOIDED:AL('Anulada (vencida)','Voided (expired)'),ARCHIVED:AL('Eliminada por el agente','Deleted by the agent'),FELL_THROUGH:AL('Trato caído','Fell through'),WITHDRAWN:AL('Retirada','Withdrawn'),CANCELLED:AL('Cancelada','Canceled'),DECLINED:AL('Rechazada','Declined'),EXPIRED:AL('Vencida sin respuesta','Expired unanswered'),MERGED:AL('Unida a otra ruta','Merged into another route')})[r]||r;
  const row=(t,s,extra)=>`<li><span class="adm-haddr">${t}<small>${s}</small></span>${extra||''}</li>`;
  const body=`<p class="ops-meta">${AL('Ofertas negadas, anuladas o caídas y citas canceladas, rechazadas o vencidas. Ya no aparecen en ninguna cuenta; aquí solo las ves tú. Nada se borró de la base de datos.','Denied, voided or fallen-through offers and canceled, declined or expired showings. They no longer show in any account; only you see them here. Nothing was deleted from the database.')}</p>
    <ul class="co-homes adm-arch">${offs.map(o=>{const l=S.listing(o.listingId)||{};return row(`💰 ${esc(l.address||'—')} ${mapsBtn(l,true)}`,`${S.money(o.offerPrice)} · ${offerBadge(o.status)}`,S.canAdminDelete()?`<button type="button" class="adm-x" data-offdel="${esc(o.id)}" title="${esc(AL('Eliminar oferta','Delete offer'))}" aria-label="${esc(AL('Eliminar oferta','Delete offer'))}">🗑</button>`:'');}).join('')}
    ${tA.map(x=>row(`${x.kind==='OFFER'?'🛒💰':'🛒📅'} ${esc(x.address||'—')}${x.homes>1?' +'+(x.homes-1):''}`,`${esc(why(x.reason))}${x.at?' · '+esc(new Date(x.at).toLocaleDateString(S.lang==='es'?'es-US':'en-US',{timeZone:'America/Chicago',month:'short',day:'numeric'})):''}`)).join('')}
    ${shows.map(sh=>{const l=S.listing(sh.listingId)||{};return row(`📅 ${esc(l.address||sh.listingId)}`,`${esc(why(String(sh.status||'EXPIRED').toUpperCase()==='DENIED'?'DECLINED':String(sh.status||'').toUpperCase()==='REQUESTED'?'EXPIRED':String(sh.status||'').toUpperCase()))} · ${esc(S.formatShowingWhen?S.formatShowingWhen(sh.preferredAt):sh.preferredAt)}`);}).join('')}</ul>`;
  return admSec('archive','🗄️',AL('Archivo','Archive'),n,body);
}

function maybeOpenSharedDetail(){
  if(!S.user||!S.data||resetQueryActive()||!shareDetailAllowed())return;
  const id=shareId();
  if(!id||sharedDetailFor===id||!S.listing(id))return;
  sharedDetailFor=id;
  openListing(id);
}
S.rerender=function(){render();};
let agentLanded=!parseAppHash().tab&&!/\/(login|register|forgot-password|reset-password|admin|dashboard|calendar|guides)/i.test(location.pathname)?0:1;
function render(){if(!agentLanded&&S.user){agentLanded=1;if(!hasPendingDeepLink()){if(tab==='inventory'&&!shareId()&&window.LegacyTours&&LegacyTours.agentDashVisible&&LegacyTours.agentDashVisible()){tab='agenthome';try{history.replaceState(null,'',location.pathname+location.search+'#agenthome');}catch(e){}}else if((tab==='inventory'||tab==='dashboard')&&!shareId()&&(window.LegacyTours&&LegacyTours.sellerDashVisible&&LegacyTours.sellerDashVisible()&&!S.isAdmin())){tab='sellerhome';try{history.replaceState(null,'',location.pathname+location.search+'#sellerhome');}catch(e){}}}}captureMsgScroll();document.documentElement.lang=S.lang;syncMsgTitle();const root=$('#app-root');if(!S.data)return;if(map){try{map.stop();map.off();map.remove();}catch(e){}map=null;}
  const mapFull=tab==='map';document.documentElement.classList.toggle('lof-map-on',mapFull);if(mapFull){headerCompact=false;if(window.scrollY)window.scrollTo(0,0);}
  const body={inventory,guides,dashboard,admin,auth,'admin-invite':adminInvite,calendar:calendarView,'investor-tx':investorTx,'investor-map':investorMap,favorites:favoritesView,map:mapView,tours:()=>window.LegacyTours?LegacyTours.view():'',myagent:()=>window.LegacyTours&&LegacyTours.agentView?LegacyTours.agentView():'',agenthome:()=>window.LegacyTours&&LegacyTours.agentDashboard&&LegacyTours.agentDashVisible()?LegacyTours.agentDashboard():inventory(),sellerhome:()=>window.LegacyTours&&LegacyTours.sellerPanel&&LegacyTours.sellerDashVisible()?LegacyTours.sellerPanel():inventory()}[tab]||inventory;const billNote=window.LegacyBilling&&LegacyBilling.bannerHtml?LegacyBilling.bannerHtml():'';root.innerHTML=header()+`<main>${billNote}${body()}</main><footer class="app-footer" style="padding:18px;font-size:12px;text-align:center">© Legacy - Owner Finance · Brokerage By: KLC Real Estate, LLC<span class="app-footer-disc" style="display:block;margin-top:6px;opacity:.85">${S.lang==='es'?'Legacy-Owner Finance LLC no es una corredora de bienes raíces. Las casas se anuncian, y los servicios de bienes raíces se prestan, por agentes con licencia en Oklahoma de KLC Real Estate, LLC.':'Legacy-Owner Finance LLC is not a real estate brokerage. Homes are advertised, and real estate services are provided, by Oklahoma-licensed agents of KLC Real Estate, LLC.'}</span>${footerLinks()}</footer>${tabBar()}`;bind();applyMsgScroll();if(tab==='inventory'&&(MAPOPEN||!narrowMQ.matches))drawMap();if(tab==='investor-map')drawInvestorMap();if(mapFull)drawFullMap();mountAllNear(root);maybeOpenSharedDetail();highlightClosedDeal();if(window.LegacyBilling&&LegacyBilling.consumeScroll&&LegacyBilling.consumeScroll()){const el=document.getElementById('agent-subscription');if(el){const fold=el.closest('details');if(fold)fold.open=true;setTimeout(()=>el.scrollIntoView({behavior:'smooth',block:'start'}),80);}}if(window.LegacyBilling&&LegacyBilling.afterRender)LegacyBilling.afterRender();focusDeal();}
function bind(){const r=$('#app-root');
  {const setH=()=>{const h=document.querySelector('.app-header');if(h)document.documentElement.style.setProperty('--hdr-h',h.offsetHeight+'px');};setH();if(!window.__admHdr){window.__admHdr=1;window.addEventListener('scroll',()=>requestAnimationFrame(setH),{passive:true});window.addEventListener('resize',setH);}}
  if(!r.dataset.admBound){r.dataset.admBound='1';
    const admApply=box=>{if(!box)return;const q=String(box.dataset.q||'').trim().toLowerCase(),st=box.dataset.st||'ALL';let n=0;
      box.querySelectorAll(':scope>[data-q],:scope>.co-admin,.adm-people>li').forEach(el=>{const txt=String(el.dataset.q||el.textContent||'').toLowerCase();const ok=(!q||txt.includes(q))&&(st==='ALL'||!el.dataset.st||el.dataset.st===st);el.hidden=!ok;if(ok)n++;});
      if(q||st!=='ALL'){box.classList.remove('clip');const m=document.querySelector(`[data-admmore="${box.id}"]`);if(m)m.hidden=true;}
      let em=box.querySelector(':scope>.adm-nomatch');if(!n&&(q||st!=='ALL')){if(!em){em=document.createElement('p');em.className='adm-empty adm-nomatch';box.appendChild(em);}em.textContent=S.lang==='es'?'Nada coincide con la búsqueda.':'Nothing matches your search.';em.hidden=false;}else if(em)em.hidden=true;};
    r.addEventListener('input',e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.admfilter)return;const box=document.getElementById(t.dataset.admfilter);if(box){box.dataset.q=t.value;admApply(box);}});
    r.addEventListener('click',e=>{const j=e.target.closest&&e.target.closest('[data-admjump]');if(j){e.preventDefault();jumpAdminSection(j.dataset.admjump);return;}
      const mo=e.target.closest&&e.target.closest('[data-admmore]');if(mo){const box=document.getElementById(mo.dataset.admmore);if(box)box.classList.remove('clip');ADM_OPEN.homesAll=true;mo.hidden=true;return;}
      const c=e.target.closest&&e.target.closest('[data-admstatus]');if(c){const box=document.getElementById(c.dataset.admlist);if(!box)return;box.dataset.st=c.dataset.admstatus;c.parentNode.querySelectorAll('[data-admstatus]').forEach(b=>b.classList.toggle('on',b===c));admApply(box);}});
  }
  if(!r.dataset.acctToggle){r.dataset.acctToggle='1';r.addEventListener('toggle',e=>{const el=e.target;if(el&&el.dataset&&el.dataset.acct)ADM_OPEN[el.dataset.acct]=el.open;},true);}
  r.onclick=async e=>{
   const tb=e.target.closest('[data-tabbar]');if(tb){e.preventDefault();return tabBarGo(tb.dataset.tabbar);}
   const fm=e.target.closest('[data-favmode]');if(fm){e.preventDefault();FAVMODE=fm.dataset.favmode;try{localStorage.setItem('lof-fav-view',FAVMODE);}catch(_){}return render();}
   if(e.target.closest('[data-mappopclose]')){e.preventDefault();return closeMapPop();}
   if(e.target.closest('[data-mapfiltapply]')){e.preventDefault();const mf=$('#mapFilt');if(mf)applyMapFiltForm(mf);MAPFILT=false;if(tab==='map'&&map)refreshFullMapPins(true);return render();}
   if(e.target.closest('[data-mapfiltclear]')){e.preventDefault();closeMapPop();clearMapFilters();if(tab==='map'&&map){refreshFullMapPins(false);if(MAPFILT)return render();return;}return render();}
   if(e.target.closest('[data-mapfiltclose]')){e.preventDefault();MAPFILT=false;return render();}
   if(e.target.closest('[data-searcharea]')){e.preventDefault();return applyArea();}
   if(e.target.closest('[data-resetarea]')){e.preventDefault();return resetArea();}
   if(e.target.closest('[data-mapfilt]')){e.preventDefault();MAPFILT=!MAPFILT;if(MAPFILT)closeMapPop();return render();}
   const mt=e.target.closest('[data-maptoggle]');
   if(mt){e.preventDefault();MAPOPEN=!MAPOPEN;const ws=r.querySelector('.workspace-split');if(ws)ws.classList.toggle('map-open',MAPOPEN);const es=S.lang==='es';mt.setAttribute('aria-expanded',MAPOPEN?'true':'false');mt.textContent='🗺️ '+(MAPOPEN?(es?'Ocultar mapa':'Hide map'):(es?'Ver mapa':'Show map'));
     if(MAPOPEN){if(!map)drawMap();else setTimeout(()=>map&&map.invalidateSize(),60);const mp=r.querySelector('.map-pane');if(mp)mp.scrollIntoView({behavior:'smooth',block:'start'});}return;}
   const c=e.target.closest('[data-view],[data-editsearch],[data-prev],[data-next],[data-compare],[data-chip],[data-cmpopen],[data-cmpclear]');
   if(c){e.preventDefault();e.stopPropagation();const d=c.dataset;
     if(d.prev||d.next){const id=d.prev||d.next,l=S.listing(id),ph=(l.photoUrls&&l.photoUrls.length)?l.photoUrls:[l.photoUrl||'listing-placeholder.svg'];
       PIDX[id]=((PIDX[id]||0)+(d.next?1:-1)+ph.length)%ph.length;const img=r.querySelector(`[data-img="${id}"]`),cn=r.querySelector(`[data-cnt="${id}"]`);
       if(img){delete img.dataset.triedThumb;img.src=cardImg(ph[PIDX[id]]);}if(cn)cn.textContent=`📷 ${PIDX[id]+1} / ${ph.length}`;return;}
     if(d.compare){if(CMP.has(d.compare))CMP.delete(d.compare);else if(CMP.size<3)CMP.add(d.compare);else alert(S.lang==='es'?'Máximo 3 casas.':'You can compare up to 3 homes.');return render();}
     if(d.chip){CHIP=d.chip;return render();}
     if(d.view){VIEW=d.view;return render();}if(d.editsearch)return openCriteriaWizard();
     if(d.cmpclear){CMP.clear();return render();}
     if(d.cmpopen){const it=[...CMP].map(id=>S.listing(id)).filter(Boolean);
       modal(`<h2>⚖️ ${S.lang==='es'?'Comparación de Casas':'Side-by-Side Comparison'}</h2><div style="display:grid;grid-template-columns:repeat(${it.length},1fr);gap:12px">${it.map(l=>`<div class="card" style="padding:10px"><img src="${esc(l.photoUrl||'listing-placeholder.svg')}" referrerpolicy="no-referrer" onerror="window.imgFallback&&window.imgFallback(this)" style="width:100%;height:120px;object-fit:cover;border-radius:8px"><h4 style="margin:8px 0">${title(l)} ${mapsBtn(l,true)}</h4>
       <div style="font-size:13px;line-height:1.8">${tr('price')}: <b>${S.money(l.askingPrice)}</b><br>${tr('down')}: <b>${S.money(l.downPayment)}</b><br>${tr('monthly')}: <b>${S.money(l.monthlyPayment)}</b><br>${l.beds??'—'} ${tr('bdShort')} · ${l.baths??'—'} ${tr('baShort')}<br>${l.sqft?(+l.sqft).toLocaleString()+' '+tr('sqftUnit'):''}${l.sqft&&l.askingPrice?'<br>$'+Math.round(l.askingPrice/100/l.sqft)+tr('perSqft'):''}</div></div>`).join('')}</div>`);return;}
   }
   const t=e.target.closest('[data-cosel],[data-coremove],[data-counassign],[data-codelete],[data-tab],[data-lang],[data-open],[data-fav],[data-acc],[data-rej],[data-ctr],[data-reset],[data-save],[data-client],[data-register],[data-login],[data-shareclear],[data-copylink],[data-calmode],[data-calnav],[data-showacc],[data-showden],[data-showcan],[data-showmsg],[data-approve],[data-decline],[data-inspsched],[data-inspcancel],[data-menu],[data-menuclose],[data-bell],[data-alertclose],[data-pushon],[data-pushoff],[data-pushtest],[data-msgbubble],[data-msgclose],[data-msgpeer],[data-msgback],[data-msgsend],[data-msgnew],[data-feedback],[data-checkin],[data-checkout],[data-activity],[data-metric],[data-views],[data-favs],[data-openmap],[data-mapscope],[data-closed],[data-cldate],[data-clcomm],[data-clclose],[data-clfell],[data-editown],[data-unassign],[data-offdel],[data-udel],[data-invdel],[data-invdelok],[data-invdelno],[data-rejdel],[data-alertdel],[data-alertclear],#logout,#forgot');
   if(!t)return;
   e.preventDefault();
   try{
     const d=t.dataset;
     if(menuOpen&&!t.matches('[data-menu],[data-menuclose]')&&t.closest('#nav-drawer'))menuOpen=false;
     if(d.shareclear){clearShareParam();return render();}
     if(d.copylink){
       const url=propertyShareUrl(d.copylink);
       const btn=t;
       copyText(url).then(()=>{btn.textContent=tr('share.copied');setTimeout(()=>{if(btn.isConnected)btn.textContent=tr('share.copyLink');},1600);}).catch(()=>{window.prompt(tr('share.copyLink'),url);});
       return;
     }
     if(d.login)return go('auth','#loginF [name="email"]');
     if(d.register)return go('auth','#regF [name="name"]');
     if(d.tab)return go(d.tab);if(d.lang)return S.setLang(d.lang);if(d.fav)return S.toggleFavorite(d.fav);if(d.open)return openListing(d.open);if(t.id==='logout'){S.logout();return go('inventory');}
     if(t.id==='forgot')return openForgotModal();
     if(d.calmode){CAL.mode=d.calmode;return render();}
     if(d.calnav){const a=CAL.anchor||S.chicagoYmd();const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};const fmt=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
       if(d.calnav==='today'){CAL.anchor=S.chicagoYmd();return render();}
       const delta=+d.calnav;const dt=parse(a);
       if(CAL.mode==='day')dt.setDate(dt.getDate()+delta);
       else if(CAL.mode==='week')dt.setDate(dt.getDate()+7*delta);
       else dt.setMonth(dt.getMonth()+delta);
       CAL.anchor=fmt(dt);return render();}
     if(d.bell){NF_FILTER='ALL';menuOpen=false;alertOpen=!alertOpen;if(alertOpen)msgOpen=false;render();if(alertOpen){S.markAlertsRead();if(S.refreshPush)S.refreshPush().then(ch=>{if(ch&&alertOpen)render();});}return;}
     if(d.menu){menuOpen=!menuOpen;if(menuOpen){alertOpen=false;msgOpen=false;}render();if(menuOpen){const f=document.querySelector('#nav-drawer .nav-pill');if(f)f.focus();}return;}
     if(d.menuclose){menuOpen=false;render();const mb=document.querySelector('.menu-btn');if(mb)mb.focus();return;}
     if(d.alertclose){alertOpen=false;return render();}
     if(d.pushon){await S.pushEnable();return render();}
     if(d.pushoff){await S.pushDisable();return render();}
     if(d.pushtest){const ok=await S.pushTest();alert(ok?tr('push.testSent'):tr('push.err'));return render();}
     if(d.msgbubble){msgOpen=!msgOpen;if(msgOpen){alertOpen=false;msgNew=false;if(msgPeer)S.markThreadRead(msgPeer);}return render();}
     if(d.msgclose){msgOpen=false;return render();}
     if(d.msgback){msgPeer=null;msgNew=false;return render();}
     if(d.msgnew){msgNew=true;msgPeer=null;return render();}
     if(d.msgpeer){const peer=d.msgpeer;msgPeer=peer;msgNew=false;msgStickBottom=true;if(S.refreshReceipts)S.refreshReceipts(peer).then(ch=>{if(!ch||!msgOpen||msgPeer!==peer)return;const a=document.activeElement;if(a&&a.tagName==='TEXTAREA')return;const sc=document.querySelector('.msg-log');if(sc&&sc.scrollHeight-sc.scrollTop-sc.clientHeight<80)msgStickBottom=true;render();});S.markThreadRead(peer).then(()=>{if(!msgOpen||msgPeer!==peer)return;const active=document.activeElement;if(active&&active.tagName==='TEXTAREA'){paintMsgBadge();return;}const sc=document.querySelector('.msg-log');if(sc)msgScroll=sc.scrollTop;msgStickBottom=false;render();});return render();}
     if(d.msgsend){submitMsgComposer();return;}
     if(d.feedback){const sh=(S.myShowings||[]).find(s=>s.id===d.feedback);if(sh)openFeedback(sh);return;}
     if(d.checkin||d.checkout){const id=d.checkin||d.checkout;const geo=await readGeo();await S.showingVisit(id,d.checkin?'in':'out',geo);alert(tr('showings.visitSaved'));return render();}
     if(d.activity){await openActivity(d.activity);return;}
     if(d.showacc){if(S.caps&&S.caps.investor)await S.decideShowing(d.showacc,'APPROVED');else S.respondShowing(d.showacc,'APPROVED');return render();}
     if(d.showden){if(confirm(S.lang==='es'?'¿Rechazar esta visita?':'Deny this showing?')){if(S.caps&&S.caps.investor)await S.decideShowing(d.showden,'DENIED');else S.respondShowing(d.showden,'DENIED');render();}return;}
     if(d.showcan){if(confirm(S.lang==='es'?'¿Cancelar esta visita aprobada?':'Cancel this approved showing?')){await S.decideShowing(d.showcan,'CANCELLED');render();}return;}
     if(d.showmsg){const body=prompt(tr('messageAgentPrompt'));if(body&&String(body).trim()){await S.messageShowingAgent(d.showmsg,String(body).trim());alert(tr('sentAlert'));}return;}
     if(d.metric){openMetric(d.metric);return;}
     if(d.views){openPeople(d.views,'views');return;}
     if(d.favs){openPeople(d.favs,'favs');return;}
     if(d.cldate||d.clcomm||d.clclose||d.clfell){await closingAction(d);return;}
     if(d.closed){openClosedDeals();return;}
     if(d.openmap){const u=new URL(location.href);u.hash='investor-map';if(window.LegacyNative&&window.LegacyNative.isNative){location.hash='investor-map';return;}window.open(u.toString(),'legacyInvestorMap');return;}
     if(d.mapscope){MAPSCOPE=d.mapscope==='all'?'all':'mine';return render();}
     if(d.editown){const home=S.listing(d.editown);if(home)openOwnEditor(home);return;}
     if(d.cosel){S.setActiveCompany(d.cosel==='all'?'':d.cosel);return render();}
     if(d.coremove){const [co,u]=String(d.coremove).split('|');if(co&&u&&confirm(tr('confirmRemoveMember'))){try{await S.companyAction('company_member_remove',{companyId:co,userId:u});}catch(err){alert(err.message);}render();}return;}
     if(d.counassign){const [co,l]=String(d.counassign).split('|');if(co&&l&&confirm(S.lang==='es'?'¿Quitar esta casa de la compañía?':'Remove this home from the company?')){try{await S.companyAction('company_assign',{companyId:co,listingIds:[],unassignIds:[l]});}catch(err){alert(err.message);}render();}return;}
     if(d.codelete){if(confirm(tr('confirmDeleteCompany'))){try{await S.companyAction('company_delete',{companyId:d.codelete});}catch(err){alert(err.message);}render();}return;}
     if(d.unassign){const parts=String(d.unassign).split('|');if(parts[0]&&parts[1]){await S.assignInvestorListings(parts[0],[],[parts[1]]);render();}return;}
     if(d.alertdel){await S.deleteAlert(d.alertdel);return render();}
     if(d.alertclear){if(confirm(S.lang==='es'?'¿Borrar todas las notificaciones que ya viste?':'Delete all notifications you have already seen?')){const j=await S.clearReadAlerts();if(j&&!j.deleted)alert(S.lang==='es'?'No había notificaciones vistas para borrar.':'There were no seen notifications to delete.');render();}return;}
     if(d.offdel){const o=S.data.offers.find(x=>x.id===d.offdel);if(!o)return;const where=(S.listing(o.listingId)||{}).address||'';const who=(S.data.users.find(u=>u.id===o.userId)||{}).name||'';
       if(!confirm(S.lang==='es'?`¿Eliminar la oferta de ${who||'este cliente'}${where?' en '+where:''}?\nSe borra la oferta y sus datos de cierre. El estado de la casa no cambia y los documentos del cliente se conservan. Esto no se puede deshacer.`:`Delete ${who||'this client'}'s offer${where?' on '+where:''}?\nThe offer and its closing details are removed. The home's status does not change and the client's documents are kept. This cannot be undone.`))return;
       t.disabled=true;t.textContent=S.lang==='es'?'Eliminando…':'Deleting…';
       await S.adminDeleteOffer(d.offdel);alert(S.lang==='es'?'Oferta eliminada.':'Offer deleted.');return render();}
     if(d.invdelok){const req=(S.investorDeletes||[]).find(x=>x.id===d.invdelok);if(!req)return;
       const who=`${(req.target&&req.target.name)||''} <${(req.target&&req.target.email)||''}>`;
       const typed=prompt(S.lang==='es'?`Aprobar la eliminación de la cuenta de inversionista de ${who}.\nEsto no se puede deshacer. Escribe su correo o DELETE para confirmar:`:`Approve deletion of the investor account of ${who}.\nThis cannot be undone. Type their email or DELETE to confirm:`);
       if(typed==null)return;const typedVal=String(typed).trim();const email=String((req.target&&req.target.email)||'').trim().toLowerCase();
       if(typedVal.toUpperCase()!=='DELETE'&&typedVal.toLowerCase()!==email){alert(S.lang==='es'?'El texto no coincide. No se eliminó nada.':'The text does not match. Nothing was deleted.');return;}
       t.disabled=true;t.textContent=S.lang==='es'?'Aprobando…':'Approving…';
       await S.approveInvestorDelete(d.invdelok,typedVal);alert(S.lang==='es'?'Cuenta eliminada.':'Account deleted.');return render();}
     if(d.invdelno){const req=(S.investorDeletes||[]).find(x=>x.id===d.invdelno);if(!req)return;
       const who=`${(req.target&&req.target.name)||''} <${(req.target&&req.target.email)||''}>`;
       if(!confirm(S.lang==='es'?`¿Rechazar la solicitud para eliminar a ${who}? La cuenta se queda.`:`Reject the request to delete ${who}? The account stays.`))return;
       t.disabled=true;t.textContent=S.lang==='es'?'Rechazando…':'Rejecting…';
       await S.rejectInvestorDelete(d.invdelno);alert(S.lang==='es'?'Solicitud rechazada. La cuenta no se eliminó.':'Request rejected. The account was not deleted.');return render();}
     if(d.udel||d.invdel||d.rejdel){const id=d.udel||d.invdel||d.rejdel;const u=S.data.users.find(x=>x.id===id);if(!u)return;
       let extra={};
       if(d.rejdel){if(!confirm(S.lang==='es'?`¿Rechazar y eliminar la cuenta de ${u.name||''} <${u.email||''}>?\nEsto no se puede deshacer.`:`Decline and delete the account of ${u.name||''} <${u.email||''}>?\nThis cannot be undone.`))return;}
       else{extra=adminConfirmDelete(u);if(!extra)return;}
       t.disabled=true;t.textContent=S.lang==='es'?'Eliminando…':'Deleting…';
       if(u.role==='INVESTOR'||d.invdel||(extra&&extra.investor)){
         const j=await S.adminDeleteInvestor(id,extra.confirmEmail);
         if(j&&j.pending){alert(S.lang==='es'?(j.alreadyPending?'Ya hay una solicitud pendiente de aprobación para esta cuenta.':'Solicitud enviada. La cuenta no se elimina hasta que el administrador principal la apruebe.'):(j.alreadyPending?'A deletion request for this account is already pending approval.':'Request sent. The account is not deleted until the owner admin approves it.'));return render();}
         alert(S.lang==='es'?'Cuenta eliminada.':'Account deleted.');return render();
       }
       await S.adminDeleteUser(id,extra.confirmAdmin);alert(S.lang==='es'?'Cuenta eliminada.':'Account deleted.');return render();}
     if(d.approve){await S.setApproval(d.approve,'APPROVED');return render();}if(d.decline){if(confirm(S.lang==='es'?'¿Rechazar esta cuenta?':'Decline this account?')){await S.setApproval(d.decline,'REJECTED');render();}return;}if(d.inspsched){const v=($('#insp-'+d.inspsched)||{}).value;if(!v)return alert(S.lang==='es'?'Selecciona fecha y hora':'Pick a date and time');S.setInspection(d.inspsched,v);return render();}if(d.inspcancel){if(confirm(S.lang==='es'?'¿Cancelar la inspección?':'Cancel the inspection?')){S.setInspection(d.inspcancel,null);render();}return;}if(d.acc)return S.respondOffer(d.acc,'ACCEPTED');if(d.rej)return S.respondOffer(d.rej,'REJECTED');
     if(d.ctr){const p=prompt(tr('promptCounterPrice')),dn=prompt(tr('promptCounterDown')),mo=prompt(tr('promptCounterMonthly')),n=prompt(tr('promptAdminNotes'))||'';if(p)S.respondOffer(d.ctr,'COUNTERED',{counterPrice:p,counterDown:dn,counterMonthly:mo,adminNotes:n});return;}
     if(d.reset)return openAdminResetModal(d.reset);
     if(d.save){const row=r.querySelector(`[data-row="${d.save}"]`),p={};row.querySelectorAll('[data-f]').forEach(i=>p[i.dataset.f]=Math.round(+i.value*100));S.updateListing(d.save,p);const insp=row.querySelector('[data-insp]');if(insp&&S.caps&&S.caps.investor)await S.saveInspection(d.save,insp.value);return alert(tr('savedAlert'));}
     if(d.client){const c=S.data.users.find(u=>u.id===d.client);const of=S.data.offers.filter(o=>o.userId===c.id);modal(`<h2>${esc(c.name)}</h2><p>${esc(c.email)} · ${esc(c.phone)}</p><h3>🏡 ${st('clientCrit')}</h3>${critSummary(critOf(c))}<h3>${tr('favorites')}</h3><ul>${S.data.favorites.filter(f=>f.userId===c.id).map(f=>`<li>${esc((S.listing(f.listingId)||{}).address)}</li>`).join('')}</ul><h3>${tr('myOffers')}</h3><ul>${of.map(o=>`<li>${esc((S.listing(o.listingId)||{}).address)} ${S.money(o.offerPrice)} ${offerBadge(o.status)}</li>`).join('')}</ul>`);}
   }catch(err){alert(err.message);}
  };
  const mf=$('#mapFilt');if(mf){mf.oninput=mf.onchange=e=>{if(e.type==='input'&&e.target.type==='range'){const b=e.target.parentNode.querySelector('b');if(b){const cap=+e.target.max;const v=+e.target.value;b.textContent=v>=cap?(S.lang==='es'?'Cualquiera':'Any'):'$'+v.toLocaleString();}applyMapFiltForm(mf);refreshFullMapPins(false);return;}applyMapFiltForm(mf);refreshFullMapPins(false);};mf.onsubmit=e=>{e.preventDefault();applyMapFiltForm(mf);MAPFILT=false;refreshFullMapPins(true);render();};}
  const f=$('#filters');if(f){f.oninput=f.onchange=e=>{const v=fd(f);if('maxDownR' in v){v.maxDown=+v.maxDownR>=40000?'':v.maxDownR;delete v.maxDownR;}if('maxMonthlyR' in v){v.maxMonthly=+v.maxMonthlyR>=3000?'':v.maxMonthlyR;delete v.maxMonthlyR;}
    if(e.type==='input'&&e.target.type==='range'){const b=e.target.parentNode.querySelector('b');if(b)b.textContent='$'+(+e.target.value).toLocaleString();return;}
    F=Object.assign(F,v);if(e.target.name==='status'&&v.status)CHIP='ALL';const pos=(e.type==='input'&&e.target.name==='q')?e.target.selectionStart:null;render();if(pos!=null){const q=$('#filters [name=q]');q.focus();q.setSelectionRange(pos,pos);}};f.onsubmit=e=>e.preventDefault();
    const qi=f.querySelector('[name=q]');if(qi)qi.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();qi.blur();setTimeout(scrollToResults,80);}});}
  const cj=$('#calJump');if(cj)cj.onchange=()=>{if(cj.value){CAL.anchor=cj.value;render();}};
  r.onchange=async e=>{
   try{
     const t=e.target;if(t.dataset.status)return S.setListingStatus(t.dataset.status,t.value);
     if(t.id==='avatar'&&t.files&&t.files[0])return await S.uploadAvatar(t.files[0]);if(t.id==='docUp'&&t.files&&t.files[0]){const up=await S.uploadDocument(t.files[0]);if(!up){t.value='';return;}return;}
     if(t.dataset.invcontract&&t.files&&t.files[0])return await investorContractUpload(t,null);
     if(t.dataset.clwaive){await S.saveClosing(t.dataset.clwaive,{inspectionsWaived:t.checked});return render();}
     if(t.dataset.clinsp){await S.saveClosing(t.dataset.clinsp,{inspectionsStarted:t.checked});return render();}
     if(t.dataset.clem&&t.files&&t.files[0]){const up=await S.uploadDocument(t.files[0],{docType:'EM_RECEIPT',offerId:t.dataset.clem,listingId:t.dataset.listing});if(!up){t.value='';return;}return render();}
     if(t.dataset.clcontract&&t.files&&t.files[0]){const oid=t.dataset.clcontract;const doc=await S.uploadDocument(t.files[0],{docType:'FINAL_CONTRACT',offerId:oid,listingId:t.dataset.listing});if(!doc){t.value='';return;}await S.saveClosing(oid,{contractDocumentId:doc&&doc.id});alert(cx('contractAdded'));return render();}
     if(t.dataset.txdoc&&t.files&&t.files[0]){const up=await S.uploadDocument(t.files[0],{docType:t.dataset.txdoc,offerId:t.dataset.offer,listingId:t.dataset.listing});if(!up)t.value='';return up;}
     if(t.id==='roleSel'){const inv=t.value==='INVESTOR',agent=t.value==='AGENT';$('#agentFields').style.display=agent?'':'none';$('#buyerFields').style.display=(!agent&&!inv)?'':'none';const box=$('#investorFields');if(box)box.style.display=inv?'':'none';const name=$('#regF [name="name"]');if(name)name.required=!inv;['businessName','contactMethod','contactValue','representativeName'].forEach(n=>{const el=$('#regF [name="'+n+'"]');if(el)el.required=inv;});}
   }catch(err){alert(err.message);}
  };
  const sub=(id,fn)=>{const el=$(id);if(el)el.onsubmit=wrap(()=>fn(fd(el)));};
  sub('#adminInviteF',async v=>{const token=adminInviteToken();if(!token)throw new Error(tr('adminInviteInvalid'));if(v.pw!==v.pw2)throw new Error(tr('pwMismatch'));const u=await S.acceptAdminInvite(token,v.pw);resetAdminInvite();go(u&&u.role==='ADMIN'?'admin':'dashboard');});
  sub('#loginF',async v=>{const u=await S.login(v.email,v.password);if(u&&u.needsVerify)return openVerifyEmail(u.email,false);landAfterAuth(u,u&&u.role==='ADMIN'?'admin':(window.LegacyTours&&LegacyTours.agentDashVisible&&LegacyTours.agentDashVisible()?'agenthome':(window.LegacyTours&&LegacyTours.sellerDashVisible&&LegacyTours.sellerDashVisible()&&!S.isAdmin()?'sellerhome':'dashboard')));maybePromptCriteria();});
  sub('#regF',async v=>{if(v.role==='INVESTOR'&&!(v.businessName&&v.contactMethod&&v.contactValue&&v.representativeName))throw new Error(S.lang==='es'?'Ingresa el nombre del negocio, el método de contacto y el nombre del representante.':'Enter the business name, preferred contact method, and the representative\'s name.');const u=await S.register(v);if(u&&u.needsVerify)return openVerifyEmail(u.email,true);landAfterAuth(u,u&&u.role==='ADMIN'?'admin':'dashboard');maybePromptCriteria();});
  sub('#coNewF',async v=>{await S.companyAction('company_create',{name:v.name,userId:v.userId});render();});
  r.querySelectorAll('form[data-coadd]').forEach(f=>{f.onsubmit=wrap(async()=>{const id=String(new FormData(f).get('userId')||'');if(!id)return;await S.companyAction('company_member_add',{companyId:f.dataset.coadd,userId:id});render();});});
  r.querySelectorAll('form[data-coassign]').forEach(f=>{f.onsubmit=wrap(async()=>{const id=String(new FormData(f).get('listingId')||'');if(!id)return;await S.companyAction('company_assign',{companyId:f.dataset.coassign,listingIds:[id],unassignIds:[]});render();});});
  r.querySelectorAll('form[data-corename]').forEach(f=>{f.onsubmit=wrap(async()=>{await S.companyAction('company_rename',{companyId:f.dataset.corename,name:String(new FormData(f).get('name')||'')});alert(tr('savedAlert'));render();});});
  r.querySelectorAll('form[data-cosheets]').forEach(f=>{f.onsubmit=wrap(async()=>{const lines=String(new FormData(f).get('sheets')||'').split(/\n+/).map(s=>s.trim()).filter(Boolean);await S.companyAction('company_sheets_save',{companyId:f.dataset.cosheets,sheets:lines.map(url=>({url}))});alert(tr('savedAlert'));render();});});
  r.querySelectorAll('form[data-sheets]').forEach(f=>{f.onsubmit=wrap(async()=>{const lines=String(new FormData(f).get('sheets')||'').split(/\n+/).map(s=>s.trim()).filter(Boolean);await S.saveInvestorSheets(f.dataset.sheets,lines.map(url=>({url})));alert(tr('savedAlert'));render();});});
  r.querySelectorAll('form[data-assign]').forEach(f=>{f.onsubmit=wrap(async()=>{const id=String(new FormData(f).get('listingId')||'');if(!id)return;await S.assignInvestorListings(f.dataset.assign,[id],[]);render();});});
  sub('#profF',v=>{S.updateProfile(v);alert(tr('savedAlert'));});
  sub('#invProfF',async v=>{await S.updateMyProfile({name:v.name,phone:v.phone});alert(tr('savedAlert'));render();});
  sub('#pwF',async v=>{await S.changePassword(v.cur,v.pw);alert(tr('pwUpdatedAlert'));});
  sub('#msgF',v=>{S.sendMessage(v);});
  const box=r.querySelector('[data-msginput]');
  if(box){
    const grow=()=>{box.style.height='auto';box.style.height=Math.min(box.scrollHeight,120)+'px';};
    box.oninput=()=>{if(msgPeer)msgDraft[msgPeer]=box.value;grow();};
    // v51: on phones the return key is a new line (it was sending half-written messages); on computers Enter sends, Shift+Enter is a new line.
    box.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!msgTouch()){e.preventDefault();submitMsgComposer();}};
    if(box.value)grow();
  }
  msgFitViewport();
  const compose=r.querySelector('.msg-compose');
  if(compose)compose.onsubmit=e=>{e.preventDefault();submitMsgComposer();};}

function openVerifyEmail(email,justSent){
  const m=modal(`<form id="evF" class="card" style="padding:20px;max-width:420px;width:92%"><h2>✉️ ${tr('evTitle')}</h2>
   <p style="font-size:14px">${tr('evDesc')} <b>${esc(email)}</b></p>${justSent?'':`<p style="font-size:13px;color:var(--muted)">${tr('evNeed')}</p>`}
   <input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="${tr('evCode')}" required style="font-size:22px;letter-spacing:6px;text-align:center">
   <p id="evMsg" style="font-size:13px;min-height:18px;color:#b91c1c"></p>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-card primary">${tr('evVerify')}</button><button type="button" class="btn-card" id="evResend">${tr('evResend')}</button><button type="button" class="btn-card" id="evClose">${tr('evLater')}</button></div></form>`);
  const msg=t=>{m.querySelector('#evMsg').textContent=t;};
  const err=r=>msg(tr({bad_code:'evBad',expired:'evExpired',too_many:'evTooMany',wait:'evWait',send_failed:'evSendFail'}[r&&r.error]||'evSendFail'));
  m.querySelector('#evClose').onclick=()=>{m.remove();go('auth');};
  m.querySelector('#evResend').onclick=async()=>{const r=await S.emailVerify('send',email);if(r&&r.sent){msg('');alert(tr('evSent'));}else if(r&&r.verified)msg('');else err(r);};
  m.querySelector('#evF').onsubmit=async e=>{e.preventDefault();const code=new FormData(e.target).get('code');const r=await S.emailVerify('verify',email,code);
    if(r&&(r.verified||r.enabled===false)){m.remove();alert(tr('evDone'));const u=S.loginAfterVerify(email);landAfterAuth(u,u?(u.role==='ADMIN'?'admin':'dashboard'):'auth');if(u)maybePromptCriteria();}else err(r);};
  
}
window.__openVerifyEmail=(e,s)=>openVerifyEmail(e,s);
function checkResetUrlParams(){
  try{
    const sp=new URLSearchParams(location.search);
    let resetEmail=sp.get('reset')||sp.get('email')||'';
    const tok=sp.get('token');
    if(!resetEmail&&tok&&tok.includes('.')){
      const payload=JSON.parse(atob(tok.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      if(payload&&payload.email)resetEmail=payload.email;
    }
    if(resetEmail){
      tab='auth';
      render();
      setTimeout(()=>openForgotModal(resetEmail),100);
    }
  }catch(e){}
}

document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!msgOpen)return;msgOpen=false;render();});
window.LegacyUI={render:()=>render(),go:(t)=>go(t),esc:v=>esc(v),focusDeal:(force)=>focusDeal(!!force),openDeal:(id)=>openOfferLink(id),openChat:(peerId,name)=>{if(name){S.tourPeerNames=S.tourPeerNames||{};S.tourPeerNames[peerId]=name;}msgOpen=true;alertOpen=false;msgNew=false;msgPeer=peerId;msgStickBottom=true;render();/* v51 */if(S.markThreadRead)S.markThreadRead(peerId);if(S.refreshReceipts)S.refreshReceipts(peerId).then(ch=>{if(!ch||!msgOpen||msgPeer!==peerId)return;const a=document.activeElement;if(a&&a.tagName==='TEXTAREA')return;msgStickBottom=true;render();});},tab:()=>tab,openContact:(id,msg)=>openContactSheet(id,msg)};
S.on(render);window.addEventListener('hashchange',()=>{captureDeepLink();const parsed=parseAppHash();if(parsed.deal)rememberDeal(parsed.deal);if(parsed.tab!=='admin-invite')resetAdminInvite();tab=parsed.tab||'inventory';render();if(tab==='admin'&&/investdel=1/.test(location.hash||''))setTimeout(()=>jumpAdminSection('investdel'),60);});
S.load().then(()=>{render();bootDeepLink();checkResetUrlParams();maybePromptCriteria();}).catch(e=>{document.documentElement.lang=S.lang;$('#app-root').innerHTML='<p style="padding:20px">'+esc(tr('loadFail'))+': '+esc(e.message)+'</p>';}).then(()=>{try{window.legacySplashHide&&window.legacySplashHide()}catch(_){}});
})();

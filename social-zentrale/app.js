import { createAuthClient } from "./auth.js?v=12";
import { buildSummaryMetrics, formatMetricValue, latestSnapshotByProvider } from "./analytics.js?v=11";

const SUPABASE_URL = "https://sjnwfwcpgwsavygewwzb.supabase.co";
const SUPABASE_KEY = "sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ";
const API_URL = `${SUPABASE_URL}/functions/v1/social-zentrale`;
const MARKUS_API_URL = `${SUPABASE_URL}/functions/v1/social-markus-instagram`;
const supabase = createAuthClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (id) => document.getElementById(id);
const metaParams=new URLSearchParams(location.search);
const metaCallback=metaParams.has("code")||metaParams.has("error") ? {code:metaParams.get("code"),state:metaParams.get("state"),error:metaParams.get("error")} : null;
if(metaCallback)history.replaceState(null,"",location.pathname);
const state = { business: null, businesses: [], posts: [], channels: [], deliveries: [], analytics: [], friedrichPublish: false };
let sessionVersion = 0;
let activeUserId = null;
const platformNames = { facebook:"Facebook", instagram:"Instagram", tiktok:"TikTok", pinterest:"Pinterest", linkedin:"LinkedIn", youtube:"YouTube", google_business:"Google Unternehmensprofil", whatsapp:"WhatsApp" };
const statusNames = { draft:"Entwurf", pending_approval:"Freigabe offen", approved:"Freigegeben", scheduled:"Im internen Kalender", publishing:"Wird veröffentlicht", published:"Veröffentlicht", failed:"Fehler" };

function escapeText(value="") { return String(value); }
function dateLabel(value) { if (!value) return "Kein Termin"; return new Intl.DateTimeFormat("de-AT",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value)); }
function notice(message, kind="info") { const el=$("notice"); el.textContent=message; el.dataset.kind=kind; el.hidden=false; clearTimeout(notice.timer); notice.timer=setTimeout(()=>el.hidden=true,5000); }

async function request(action, extra={}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Bitte erneut anmelden.");
  const response = await fetch(action.startsWith("markus_instagram_")?MARKUS_API_URL:API_URL, { method:"POST", headers:{ "Content-Type":"application/json", "Authorization":`Bearer ${session.access_token}`, "apikey":SUPABASE_KEY }, body:JSON.stringify({ action, ...extra }) });
  const body = await response.json().catch(()=>({}));
  if (body.error==="already_queued_or_not_approved") throw new Error("Schon vorgemerkt oder der Beitrag ist nicht freigegeben.");
  if (body.error==="friedrich_content_not_ready") throw new Error("Instagram braucht ein geprüftes Friedrich-Originalfoto (JPG); Facebook erlaubt auch Text.");
  if (!response.ok) throw new Error(({forbidden:"Kein Zugriff auf diesen Betrieb.",unauthorized:"Anmeldung abgelaufen.",schedule_must_be_future:"Bitte einen zukünftigen Termin wählen.",invalid_state_transition:"Dieser Statuswechsel ist nicht zulässig.",markus_instagram_not_configured:"Der private Instagram-Zugang für Markus ist noch nicht live eingerichtet.",instagram_wrong_account:"Meta hat nicht das verifizierte Profil @mrschwanberg zurückgegeben.",instagram_reconnect_required:"Der Instagram-Zugang ist abgelaufen oder nicht verifiziert. Bitte erneut verbinden.",instagram_write_disabled:"Direktes Posten wurde noch nicht aktiviert.",instagram_photo_invalid:"Bitte einen öffentlichen JPG-Link von markusruess.at und bis zu 2.200 Zeichen eingeben.",instagram_scheduler_disabled:"Der Instagram-Zeitversand ist noch nicht aktiviert.",instagram_schedule_invalid:"Bitte einen Termin innerhalb der nächsten 90 Tage wählen.",instagram_post_not_ready:"Das Foto und der Beitrag müssen freigegeben sein. Der Beitragstermin darf nicht in der Zukunft liegen.",instagram_delivery_already_claimed:"Dieser Beitrag wurde bereits versucht. Bitte Instagram prüfen, bevor du etwas erneut postest.",instagram_delivery_needs_review:"Der Status ist unklar. Bitte Instagram prüfen. Es wird nicht automatisch erneut gepostet.",meta_not_configured:"Meta-App ist noch nicht eingerichtet. App-ID und sichere Server-Schlüssel fehlen.",meta_session_expired:"Meta-Freigabe abgelaufen. Bitte erneut verbinden.",meta_authorization_failed:"Meta-Freigabe konnte nicht abgeschlossen werden. Bitte Berechtigungen prüfen."})[body.error] || "Aktion konnte nicht abgeschlossen werden.");
  return body;
}

function showSignedOut() {
  document.body.dataset.businessTheme="standard";
  sessionVersion++; activeUserId=null;
  state.business=null; state.businesses=[]; state.posts=[]; state.channels=[]; state.deliveries=[]; state.analytics=[]; state.friedrichPublish=false;
  $("business").replaceChildren(); $("tiles").replaceChildren(); $("calendar").replaceChildren(); $("channels").replaceChildren();
  $("markusIgDraft").reset(); $("postBody").value=""; $("email").value=""; $("password").value=""; $("metaCandidates").replaceChildren(); $("scheduleDialog").open && $("scheduleDialog").close();
  $("noBusiness").hidden=true; $("signin").hidden=false; $("workspace").hidden=true; $("signedUser").textContent="";
}
async function showSignedIn(user) {
  if(activeUserId!==user.id){sessionVersion++;activeUserId=user.id;}
  const version=sessionVersion;
  $("signin").hidden=true; $("workspace").hidden=false; $("noBusiness").hidden=true; $("signedUser").textContent=user.email ?? "Angemeldet";
  try {
    const result=await request("businesses");
    if(version!==sessionVersion)return;
    state.businesses=result.businesses ?? [];
    const select=$("business"); select.replaceChildren();
    for(const business of state.businesses){const option=document.createElement("option");option.value=business.id;option.textContent=business.name;select.append(option);}
    if(!state.businesses.length){$("workspace").hidden=true;$("noBusiness").hidden=false;return;}
    $("noBusiness").hidden=true;
    const pending=JSON.parse(sessionStorage.getItem("gp-social-meta-pending")||"null");
    if(metaCallback && pending && state.businesses.some(x=>x.id===pending.businessId))select.value=pending.businessId;
    state.business=select.value; await refresh(version);
    updateMetaButtons();
    if(metaCallback){try{await completeMetaRedirect();}catch(error){notice(error.message,"error");}}
  } catch(error) { notice(error.message,"error"); showSignedOut(); }
}

async function refresh(version=sessionVersion) {
  if(!state.business) return;
  const businessId=state.business;
  const result=await request("dashboard",{businessId,month:$("month").value});
  if(version!==sessionVersion||businessId!==state.business)return;
  state.posts=result.posts ?? []; state.channels=result.channels ?? []; state.deliveries=result.deliveries ?? []; state.analytics=result.analytics ?? []; state.friedrichPublish=result.friedrichPublish===true;
  render();
}
function markusPublishingChannel(){return state.channels.some(ch=>ch.platform==="instagram"&&ch.display_name==="@mrschwanberg"&&ch.status==="connected"&&ch.publish_authorized);}
function isMarkusWorkspace(){return state.businesses.some(x=>x.id===state.business && /^Markus Ruess(?:\s*[–-]\s*Social)?$/i.test(x.name?.trim()||""));}
function render() {
  const selectedBusiness=state.businesses.find(item=>item.id===state.business);
  document.body.dataset.businessTheme=selectedBusiness?.name?.toLocaleLowerCase("de-AT").includes("judith")?"judith":"standard";
  const counts={drafts:state.posts.filter(x=>x.status==="draft").length,pending:state.posts.filter(x=>x.status==="pending_approval").length,scheduled:state.posts.filter(x=>x.status==="scheduled").length,published:state.deliveries.filter(x=>x.state==="published").length};
  $("tiles").replaceChildren();
  for(const [key,label] of [["drafts","Entwürfe"],["pending","Freigaben"],["scheduled","Kalendereinträge"],["published","Veröffentlicht"]]){
    const article=document.createElement("article");article.className="metric";const value=document.createElement("strong");value.textContent=counts[key];const name=document.createElement("span");name.textContent=label;article.append(value,name);$("tiles").append(article);
  }
  const posts=state.posts.filter(x=>(x.scheduled_at ?? x.created_at ?? "").slice(0,7)===$("month").value).sort((a,b)=>(a.scheduled_at??a.created_at).localeCompare(b.scheduled_at??b.created_at));
  $("calendar").replaceChildren();
  if(!posts.length){const empty=document.createElement("p");empty.className="empty";empty.textContent="Noch keine Beiträge in diesem Monat."; $("calendar").append(empty);}
  for(const post of posts){
    const card=document.createElement("article");card.className="post";
    const top=document.createElement("div");top.className="post-top";
    const status=document.createElement("span");status.className="badge";status.textContent=statusNames[post.status]??post.status;
    const date=document.createElement("time");date.textContent=dateLabel(post.scheduled_at??post.created_at);top.append(status,date);
    const body=document.createElement("p");body.textContent=post.body;
    card.append(top,body);
    const actions=document.createElement("div");actions.className="actions";
    if(post.status==="draft"&&isMarkusWorkspace()&&post.source_image_url&&!post.media_verified)
      actions.append(button("Originalfoto geprüft",()=>{if(confirm("Ich habe Herkunft und Nutzungsrechte dieses Originalfotos geprüft."))act("verify_original_media",post.id);},"secondary"));
    if(post.status==="draft") actions.append(button("Zur Freigabe senden",()=>act("submit_approval",post.id)));
    if(state.business===friedrichMetaBusiness && post.source_image_url && !post.media_verified && ["draft","pending_approval"].includes(post.status)){
      actions.append(button("Originalfoto bestätigen",()=>{
        if(window.confirm("Ist dieses Bild ein eigenes Friedrich-Original und für Social Media freigegeben?")) return act("verify_original_media",post.id);
      },"secondary"));
    }
    if(post.status==="pending_approval") actions.append(button("Freigeben",()=>act("approve",post.id),"secondary"));
    if(post.status==="approved"&&!isMarkusWorkspace()) actions.append(button("Termin eintragen",()=>schedule(post.id),"secondary"));
    if(state.friedrichPublish && state.business===friedrichMetaBusiness && ["approved","scheduled"].includes(post.status)){
      for(const channel of state.channels.filter(c=>c.status==="connected"&&c.publish_authorized)){
        const channelLabel=platformNames[channel.platform];
        if(!["Facebook","Instagram"].includes(channelLabel)) continue;
        const delivery=state.deliveries.find(d=>d.post_id===post.id&&d.channel_id===channel.id);
        if(delivery){
          if(delivery.state==="queued"&&(post.status==="approved"||Date.parse(post.scheduled_at)<=Date.now())){
            actions.append(button(channelLabel+" jetzt veröffentlichen",()=>runFriedrich(delivery.id,channelLabel),"secondary"));
          }
          const indicator=document.createElement("span");indicator.className="badge";
          indicator.textContent=channelLabel+": "+({queued:"Vorgemerkt",published:"Veröffentlicht",failed:"Fehlgeschlagen",in_progress:"Ergebnis prüfen",unknown:"Ergebnis prüfen"})[delivery.state];
          actions.append(indicator);
        } else {
          actions.append(button(channelLabel+" vormerken",()=>queueFriedrich(post.id,channel.id,channelLabel),"secondary"));
        }
      }
    }
    if(post.status==="approved"&&isMarkusWorkspace()&&markusPublishingChannel()&&post.media_verified&&post.original_media_url)
      actions.append(button("Nur auf @mrschwanberg einplanen",()=>schedule(post.id,"markus_instagram"),"secondary"));
    if(isMarkusWorkspace()&&state.channels.some(ch=>ch.platform==="instagram"&&ch.display_name==="@mrschwanberg"&&ch.status==="connected"&&ch.publish_authorized)&&post.media_verified&&post.original_media_url&&(post.status==="approved"||(post.status==="scheduled"&&Date.parse(post.scheduled_at)<=Date.now())))
      actions.append(button("Nur auf @mrschwanberg posten",async()=>{
        if(!confirm("Diesen freigegebenen Fotobeitrag jetzt ausschließlich als @mrschwanberg an Instagram senden? Facebook wird dadurch nicht als veröffentlicht gewertet."))return;
        try{await request("markus_instagram_publish",{businessId:state.business,postId:post.id,confirmInstagram:true});await refresh();notice("Instagram hat die Veröffentlichung bestätigt. Facebook separat prüfen.");}
        catch(error){notice(error.message,"error");}
      },"secondary"));
    if(actions.childNodes.length) card.append(actions);
    $("calendar").append(card);
  }
  $("channels").replaceChildren();
  if(!state.channels.length){const empty=document.createElement("p");empty.className="empty";empty.textContent="Noch keine Social-Kanäle autorisiert."; $("channels").append(empty);}
  for(const channel of state.channels){const row=document.createElement("div");row.className="channel";const name=document.createElement("strong");name.textContent=channel.display_name||platformNames[channel.platform]||channel.platform;const stateLabel=document.createElement("span");stateLabel.className="badge";stateLabel.textContent=channel.status==="connected"?(channel.publish_authorized?"Veröffentlichung erlaubt":"Verbunden, nur Lesen"):"Nicht verbunden";row.append(name,stateLabel);$("channels").append(row);}
  renderMarkus();
  renderAnalytics();
}
function renderAnalytics() {
  const latest=latestSnapshotByProvider(state.analytics);
  const snapshots=Object.values(latest);
  const rangeSource=latest.google_analytics4||latest.instagram||snapshots[0];
  $("analyticsRange").textContent=rangeSource?.period_start&&rangeSource?.period_end
    ? `${new Intl.DateTimeFormat("de-AT",{day:"numeric",month:"short"}).format(new Date(rangeSource.period_start+"T12:00:00"))} – ${new Intl.DateTimeFormat("de-AT",{day:"numeric",month:"short",year:"numeric"}).format(new Date(rangeSource.period_end+"T12:00:00"))}`
    : "Noch keine Daten";
  const newest=snapshots.map(x=>x.fetched_at).filter(Boolean).sort().at(-1);
  $("analyticsFreshness").textContent=newest
    ? `Quelldaten abgerufen ${dateLabel(newest)}. Die App zeigt diesen gespeicherten Ausgangsstand; automatische Quellensynchronisierung ist noch nicht eingerichtet.`
    : "Noch keine Analytics-Daten in GastroPilot Social importiert. Es werden keine Nullwerte als echte Ergebnisse dargestellt.";
  $("analyticsSummary").replaceChildren();
  for(const item of buildSummaryMetrics(state.analytics)){
    const card=document.createElement("article");card.className="metric";
    const value=document.createElement("strong");value.textContent=formatMetricValue(item.value,item.unit);
    const label=document.createElement("span");label.textContent=item.label;
    const detail=document.createElement("small");detail.className="metric-detail";detail.textContent=item.note;
    card.append(value,label,detail);$("analyticsSummary").append(card);
  }
  const rows=[
    ["analyticsInstagram","instagramFreshness","instagram",[
      ["followers_current","Follower","count"],
      ["follows_30d","Neue Follows · 30 Tage","count"],
      ["views_30d","Aufrufe · 30 Tage","count"],
      ["non_follower_views_30d","Aufrufe von Nicht-Followern","count"],
      ["shares_30d","Geteilt · 30 Tage","count"],
      ["daily_reach_sum_30d","Summierte Tagesreichweite","count"],
    ]],
    ["analyticsGA4","ga4Freshness","google_analytics4",[
      ["active_users_30d","Aktive Nutzer","count"],
      ["sessions_30d","Sitzungen","count"],
      ["generate_lead_30d","Erfasste Anfragen","count"],
      ["purchase_events_30d","Erfasste Käufe","count"],
      ["purchase_revenue_30d","Erfasster Umsatz","EUR"],
    ]],
    ["analyticsSearch","searchFreshness","google_search_console",[
      ["clicks_30d","Klicks aus Google-Suche","count"],
      ["impressions_30d","Such-Einblendungen","count"],
      ["ctr_30d","Klickrate","percent"],
      ["avg_position_30d","Durchschnittliche Position","position"],
    ]],
    ["analyticsBusiness","businessFreshness","google_business_profile",[
      ["impressions_30d","Profilaufrufe","count"],
      ["website_clicks_30d","Website-Klicks","count"],
      ["call_clicks_30d","Anrufe","count"],
      ["direction_requests_30d","Routenanfragen","count"],
      ["reviews_total","Google-Bewertungen","count"],
      ["average_rating","Durchschnittsbewertung","rating"],
    ]],
  ];
  for(const [bodyId,stampId,provider,definitions] of rows){
    const snapshot=latest[provider],body=$(bodyId),stamp=$(stampId);body.replaceChildren();
    stamp.textContent=snapshot?.fetched_at?`Stand ${new Intl.DateTimeFormat("de-AT",{day:"numeric",month:"short"}).format(new Date(snapshot.fetched_at))}`:"";
    if(!snapshot?.data){const empty=document.createElement("p");empty.className="analytics-empty";empty.textContent="Noch keine Daten aus dieser Quelle importiert.";body.append(empty);continue;}
    for(const [key,label,unit] of definitions){
      if(snapshot.data[key]===undefined||snapshot.data[key]===null)continue;
      const row=document.createElement("div");row.className="analytics-row";
      const name=document.createElement("span");name.textContent=label;
      const value=document.createElement("strong");value.textContent=formatMetricValue(snapshot.data[key],unit);
      row.append(name,value);body.append(row);
    }
  }
  const meta=latest.meta_monetization;
  $("analyticsMeta").replaceChildren();
  if(meta?.data){
    for(const [key,label,unit] of [["earnings_30d","Auszahlungen · 30 Tage","EUR"],["qualified_views_30d","Qualifizierte Aufrufe","count"],["earnings_rate","Erlös je 1.000 Aufrufe","EUR"]]){
      if(meta.data[key]===undefined||meta.data[key]===null)continue;
      const row=document.createElement("div");row.className="analytics-row";const name=document.createElement("span");name.textContent=label;const value=document.createElement("strong");value.textContent=formatMetricValue(meta.data[key],unit);row.append(name,value);$("analyticsMeta").append(row);
    }
  }else{
    const empty=document.createElement("p");empty.className="analytics-empty";empty.textContent="Monetarisierungsstatus und Auszahlungen sind noch nicht aus Meta verifiziert. Es liegen keine bestätigten Einnahmen vor."; $("analyticsMeta").append(empty);
  }
}
function button(label,callback,style="") {const b=document.createElement("button");b.type="button";b.className=style;b.textContent=label;b.addEventListener("click",callback);return b;}
const friedrichMetaBusiness = "6a5484d1-daf6-4263-897d-24cdf536aa29";
function updateMetaButtons(){
  const local = state.business === friedrichMetaBusiness;
  $("connectMeta").textContent=local ? "Friedrich-Facebook verbinden" : "Mit Meta verbinden";
  $("connectMetaIg").hidden=!local;
}
function renderMarkus(){
  const controls=$("markusInstagram");
  const isMarkus=isMarkusWorkspace();
  controls.hidden=!isMarkus;
  $("connectMeta").hidden=isMarkus;
  if(!isMarkus)return;
  const connected=state.channels.find(x=>x.platform==="instagram"&&x.display_name==="@mrschwanberg"&&x.status==="connected");
  $("markusIgStatus").textContent=connected?"Gespeicherte Verbindung vorhanden. Nutze ‘Verbindung prüfen’, um die aktuelle Meta-Freigabe zu prüfen.":"Noch kein bestätigter Instagram-Zugang.";
}
$("markusIgVerify").addEventListener("click",async()=>{
  const businessId=state.business;
  try{
    const p=await request("markus_instagram_status",{businessId});
    if(businessId===state.business)$("markusIgStatus").textContent=p.connected?
      (p.publishReady?"Verifiziert · Posten erlaubt":"Verifiziert · Posten noch gesperrt")+" · gültig bis "+dateLabel(p.expiresAt):"Noch kein bestätigter Instagram-Zugang.";
  }catch(error){if(businessId===state.business)$("markusIgStatus").textContent=error.message;}
});
$("markusIgConnect").addEventListener("click",async()=>{
  try{
    const result=await request("markus_instagram_start",{businessId:state.business});
    const url=new URL(result.url);
    if(url.origin!=="https://www.instagram.com"||url.pathname!=="/oauth/authorize"||!url.searchParams.get("state"))throw new Error("Ungültiger Instagram-Link.");
    sessionStorage.setItem("gp-social-meta-pending",JSON.stringify({state:url.searchParams.get("state"),businessId:state.business,provider:"markus_instagram"}));
    location.assign(url.href);
  }catch(error){notice(error.message,"error");}
});
$("markusIgDraft").addEventListener("submit",async(event)=>{
  event.preventDefault();
  try{
    await request("markus_instagram_draft",{businessId:state.business,body:$("markusIgCaption").value,imageUrl:$("markusIgImage").value.trim()});
    event.target.reset();await refresh();notice("Fotoentwurf gespeichert. Bitte Originalfoto prüfen und Beitrag freigeben.");
  }catch(error){notice(error.message,"error");}
});
let metaCandidates=[];
let metaState=null;
function renderMetaCandidates(){
  const container=$("metaCandidates");container.replaceChildren();
  if(!metaCandidates.length){const p=document.createElement("p");p.textContent="Keine freigegebenen Facebook-Seiten oder Instagram-Geschäftskonten gefunden.";container.append(p);return;}
  const title=document.createElement("p");title.textContent="Wähle jedes Konto einzeln für diesen Betrieb aus:";container.append(title);
  for(const account of metaCandidates){
    const row=document.createElement("div");row.className="channel";
    const label=document.createElement("span");label.textContent=`${platformNames[account.platform]} · ${account.name}`;
    const add=button("Diesem Betrieb zuordnen",async()=>{
      add.disabled=true;
      try {await request("meta_connect",{businessId:state.business,state:metaState,platform:account.platform,accountId:account.id});await refresh();notice("Konto verbunden. Veröffentlichung bleibt gesperrt.");row.remove();}
      catch(error){notice(error.message,"error");add.disabled=false;}
    },"secondary");row.append(label,add);container.append(row);
  }
}
async function completeMetaRedirect(){
  const pending=JSON.parse(sessionStorage.getItem("gp-social-meta-pending")||"null");
  sessionStorage.removeItem("gp-social-meta-pending");
  if(metaCallback.error){notice("Meta-Freigabe abgebrochen.","error");return;}
  if(!pending || metaCallback.state!==pending.state || state.business!==pending.businessId){notice("Meta-Freigabe passt nicht zum gewählten Betrieb. Bitte neu starten.","error");return;}
  if(pending.provider==="markus_instagram"){
    const response=await request("markus_instagram_finish",{businessId:state.business,state:metaCallback.state,code:metaCallback.code});
    await refresh();
    notice(response.publishReady?"@mrschwanberg verifiziert. Instagram-Fotobeiträge sind nach Freigabe möglich.":"@mrschwanberg verifiziert. Direktes Posten ist noch nicht aktiviert.");
    return;
  }
  const response=await request("meta_finish",{businessId:state.business,state:metaCallback.state,code:metaCallback.code,platform:pending.platform});
  metaState=metaCallback.state;metaCandidates=response.candidates??[];renderMetaCandidates();
}
async function startMeta(platform){
  try{
    const result=await request("meta_start",{businessId:state.business,platform});
    const authUrl=new URL(result.url);
    if(authUrl.hostname!=="www.facebook.com" || !authUrl.searchParams.get("state"))throw new Error("Ungültiger Meta-Link.");
    sessionStorage.setItem("gp-social-meta-pending",JSON.stringify({state:authUrl.searchParams.get("state"),businessId:state.business,platform}));
    location.assign(authUrl.href);
  }catch(error){notice(error.message,"error");}
}
$("connectMeta").addEventListener("click",()=>startMeta(state.business===friedrichMetaBusiness?"facebook":undefined));
$("connectMetaIg").addEventListener("click",()=>startMeta("instagram"));
async function act(action,postId) {try{await request(action,{businessId:state.business,postId});await refresh();notice("Gespeichert.");}catch(error){notice(error.message,"error");}}
async function queueFriedrich(postId,channelId,channelLabel){
  const businessId=state.business;
  if(!state.friedrichPublish||businessId!==friedrichMetaBusiness||
    !window.confirm("Den freigegebenen Friedrich-Beitrag für "+channelLabel+" vormerken? Bei aktiver Automatik wird er zum Termin veröffentlicht.")) return;
  try { await request("friedrich_queue",{businessId,postId,channelId}); await refresh(); notice(channelLabel+" vorgemerkt."); }
  catch(error){notice(error.message,"error");}
}
async function runFriedrich(deliveryId,channelLabel){
  const businessId=state.business;
  if(!state.friedrichPublish||businessId!==friedrichMetaBusiness||
    !window.confirm("Diesen Friedrich-Beitrag jetzt auf "+channelLabel+" veröffentlichen?")) return;
  try {
    const result=await request("friedrich_run_delivery",{businessId,deliveryId});
    await refresh();
    notice(result.state==="published"?channelLabel+" bestätigt: veröffentlicht.":"Nicht bestätigt. Bitte Status und Meta prüfen, nicht erneut posten.",result.state==="published"?"info":"error");
  }catch(error){notice(error.message,"error");}
}
let schedulePostId=null,scheduleMode=null,scheduleBusiness=null;
function schedule(postId,mode=null) {
  schedulePostId=postId;
  scheduleMode=mode;
  scheduleBusiness=state.business;
  $("scheduleHint").textContent=mode==="markus_instagram"?"Dieser freigegebene Fotobeitrag wird nur für @mrschwanberg eingeplant, nicht für Facebook.":"Der Termin wird intern gespeichert. Eine Veröffentlichung findet dadurch noch nicht statt.";
  const form=$("scheduleForm");
  const min=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
  $("scheduledAt").min=min;
  form.reset();
  $("scheduleDialog").showModal();
}
$("scheduleForm").addEventListener("submit",async(event)=>{
  event.preventDefault();
  const parsed=new Date($("scheduledAt").value);
  if(!schedulePostId||Number.isNaN(parsed.getTime()))return notice("Bitte einen gültigen Termin wählen.","error");
  if(scheduleBusiness!==state.business)return notice("Der gewählte Betrieb hat sich geändert. Bitte Termin neu öffnen.","error");
  $("scheduleDialog").close();
  try{
    if(scheduleMode==="markus_instagram"){
      const result=await request("markus_instagram_schedule",{businessId:scheduleBusiness,postId:schedulePostId,scheduledAt:parsed.toISOString(),confirmInstagram:true});
      await refresh();notice("Instagram-Versand eingeplant: "+dateLabel(result.scheduledAt)+". Kein Versand an Facebook.");
    }else{
      await request("schedule",{businessId:scheduleBusiness,postId:schedulePostId,scheduledAt:parsed.toISOString()});await refresh();notice("Termin im internen Kalender gespeichert. Kein Social-Kanal wurde veröffentlicht.");
    }
  }
  catch(error){notice(error.message,"error");}
  finally{schedulePostId=null;scheduleMode=null;scheduleBusiness=null;}
});
$("scheduleCancel").addEventListener("click",()=>{$("scheduleDialog").close();schedulePostId=null;scheduleMode=null;scheduleBusiness=null;});

$("signinForm").addEventListener("submit",async(event)=>{event.preventDefault();$("signinButton").disabled=true;try{const {error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});if(error)throw error;const {data}=await supabase.auth.getUser();await showSignedIn(data.user);}catch(error){
const status=Number(error?.status),detail=String(error?.message??"").toLowerCase();
const message=status===429?"Zu viele Anmeldeversuche. Bitte kurz warten.":status===400||detail.includes("invalid login credentials")?"E-Mail oder Passwort stimmen nicht. Nutze denselben GastroPilot-Zugang.":error instanceof TypeError?"Anmeldedienst nicht erreichbar. Bitte App in Safari öffnen und Verbindung prüfen.":"Anmeldung fehlgeschlagen. Bitte erneut versuchen.";
notice(message,"error");
}finally{$("signinButton").disabled=false;}});
$("signout").addEventListener("click",async()=>{await supabase.auth.signOut();showSignedOut();});
$("business").addEventListener("change",async()=>{state.business=$("business").value;updateMetaButtons();metaCandidates=[];metaState=null;$("metaCandidates").replaceChildren();try{await refresh();}catch(error){notice(error.message,"error");}});
$("month").addEventListener("change",()=>refresh().catch(error=>notice(error.message,"error")));
$("draftForm").addEventListener("submit",async(event)=>{event.preventDefault();try{await request("create_draft",{businessId:state.business,body:$("postBody").value});$("postBody").value="";await refresh();notice("Entwurf gespeichert.");}catch(error){notice(error.message,"error");}});
$("month").value=new Date().toISOString().slice(0,7);
supabase.auth.onAuthStateChange((_event,session)=>{if(!session?.user) showSignedOut();});
const {data:{session}}=await supabase.auth.getSession();if(session?.user) await showSignedIn(session.user);
if("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(()=>{});

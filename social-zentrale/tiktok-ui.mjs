const KEY = "gp-social-tiktok-pending";
const statePattern = /^tt\.[a-f0-9]{64}$/;
export function isTikTokState(value) { return statePattern.test(value || ""); }

export function tiktokUI({endpoint, apiKey, session, getContext, callback, get, notify}) {
  const panel = get("tiktokPanel"), label = get("tiktokStatus"), results = get("tiktokResults");
  const connect = get("connectTikTok"), read = get("readTikTok");
  const errorText = {
    forbidden:"Nur Judiths berechtigte Betriebsleitung kann TikTok verbinden.",
    unauthorized:"Bitte erneut bei GastroPilot anmelden.",
    tiktok_not_configured:"Die TikTok-App ist serverseitig noch nicht eingerichtet.",
    tiktok_session_expired:"Die TikTok-Freigabe ist abgelaufen. Bitte erneut verbinden.",
    tiktok_missing_permissions:"Bitte alle angeforderten Leserechte freigeben.",
    tiktok_wrong_account:"Bitte mit @judithunddietorten statt einem anderen TikTok-Konto anmelden.",
    tiktok_reconnect:"Bitte TikTok erneut verbinden.",
    tiktok_refresh_busy:"TikTok wird gerade aktualisiert. Bitte gleich nochmals versuchen.",
  };
  let connected = false, sequence = 0, pendingCallback = callback;
  function reset() {
    sequence++; connected = false; panel.hidden = true; connect.disabled = true; read.disabled = true;
    label.textContent = ""; results.replaceChildren();
  }
  async function request(action,businessId, extra = {}) {
    const current = await session();
    if (!current?.access_token) throw new Error(errorText.unauthorized);
    const response = await fetch(endpoint,{method:"POST",cache:"no-store",
      headers:{"Content-Type":"application/json",apikey:apiKey,Authorization:"Bearer " + current.access_token},
      body:JSON.stringify({action,businessId,...extra})});
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(errorText[body.error] || "TikTok konnte nicht geladen werden.");
    return body;
  }
  function pending() {
    try { return JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch { return null; }
  }
  function desiredBusiness(userId) {
    const saved = pending();
    return pendingCallback && saved?.userId === userId && saved.state === pendingCallback.state ? saved.businessId : null;
  }
  async function update() {
    reset();
    const {businessId,userId,name} = getContext();
    if (!businessId || !userId || !name?.toLowerCase().includes("judith")) return;
    const run = sequence;
    const stillCurrent = () => sequence === run;
    if (pendingCallback) {
      const current = pendingCallback, saved = pending();
      pendingCallback = null; sessionStorage.removeItem(KEY);
      if (saved?.state !== current.state || saved?.userId !== userId || saved?.businessId !== businessId || saved?.expires < Date.now()) {
        notify(errorText.tiktok_session_expired,"error");
      } else if (current.error) {
        notify("TikTok-Freigabe abgebrochen.","error");
      } else {
        try {
          await request("finish",businessId,{state:current.state,code:current.code});
          if (stillCurrent()) notify("@judithunddietorten verbunden. Nur Lesezugriff.");
        } catch (error) { if (stillCurrent()) notify(error.message,"error"); }
      }
    }
    try {
      const result = await request("status",businessId);
      if (!stillCurrent()) return;
      panel.hidden = false; connected = result.connected === true; connect.disabled = false; read.disabled = !connected;
      label.textContent = connected ? "@judithunddietorten verbunden · nur Lesezugriff" : "Noch nicht verbunden";
      connect.textContent = connected ? "TikTok erneut verbinden" : "TikTok verbinden";
    } catch (error) {
      if (!stillCurrent() || error.message === errorText.forbidden) return;
      panel.hidden = false; label.textContent = error.message;
    }
  }
  connect.addEventListener("click",async() => {
    const {businessId,userId} = getContext(), run = sequence; connect.disabled = true;
    try {
      const result = await request("start",businessId);
      if (run !== sequence) return;
      const url = new URL(result.url), state = url.searchParams.get("state");
      if (url.origin !== "https://www.tiktok.com" || url.pathname !== "/v2/auth/authorize/" || !isTikTokState(state)) throw new Error("Ungültiger TikTok-Link.");
      sessionStorage.setItem(KEY,JSON.stringify({state,businessId,userId,expires:Date.now()+600000}));
      location.assign(url.href);
    } catch(error) {
      if (run === sequence) { notify(error.message,"error"); connect.disabled = false; }
    }
  });
  const fmt = (n) => Number.isSafeInteger(n) ? n.toLocaleString("de-AT") : "–";
  read.addEventListener("click",async() => {
    const {businessId} = getContext(), run = sequence; read.disabled = true;
    try {
      const data = await request("stats",businessId);
      if (run !== sequence) return;
      results.replaceChildren();
      const p = document.createElement("p");
      p.textContent = `${fmt(data.followers)} Follower · ${fmt(data.likes)} Likes · ${fmt(data.videos)} öffentliche Videos`;
      results.append(p);
      const time = document.createElement("p");
      time.className = "subtle";
      time.textContent = "Abgerufen: " + new Intl.DateTimeFormat("de-AT",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Vienna"}).format(new Date(data.checkedAt));
      results.append(time);
      if (!data.recent.length) return;
      const list = document.createElement("ul");
      for (const video of data.recent) {
        const li = document.createElement("li"), a = document.createElement("a");
        a.href = video.url; a.textContent = video.title || "TikTok-Beitrag"; a.target = "_blank"; a.rel = "noopener noreferrer";
        li.append(a,document.createTextNode(` · ${fmt(video.views)} Aufrufe · ${fmt(video.likes)} Likes · ${fmt(video.comments)} Kommentare · ${fmt(video.shares)} geteilt`));
        list.append(li);
      }
      results.append(list);
    } catch (error) { if (run === sequence) notify(error.message,"error"); }
    finally { if (run === sequence) read.disabled = !connected; }
  });
  return {update,reset,desiredBusiness};
}

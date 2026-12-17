/* OAuth response relay only. Never load external scripts or keep query parameters. */
(() => {
  'use strict';
  const base = '/gastropilot-app/x-judith/callback/';
  const status = document.getElementById('status');
  const params = new URLSearchParams(location.search);
  history.replaceState(null, '', base);
  const state = params.get('state');
  const codes = params.getAll('code');
  const error = params.has('error');
  const acceptable = location.origin === 'https://markusruess.github.io' && location.pathname === base &&
    params.getAll('state').length === 1 && /^[A-Za-z0-9._~-]{43,128}$/.test(state || '') &&
    (error ? params.getAll('error').length === 1 && codes.length === 0 :
      codes.length === 1 && /^[A-Za-z0-9._~+\/=-]{1,2048}$/.test(codes[0]));
  if (!acceptable || !window.opener || window.opener.closed) {
    status.textContent = 'Kein gültiger Anmeldevorgang. Starte die Verbindung vom GastroPilot aus neu.';
    return;
  }
  window.opener.postMessage(error ? {type:'gp-judith-x-return-v1',state,error:true}
    : {type:'gp-judith-x-return-v1',state,code:codes[0]}, location.origin);
  status.textContent = 'Anmeldung zurückgegeben. Ob die Verbindung steht, siehst du im GastroPilot.';
})();

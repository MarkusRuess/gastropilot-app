export function xCallbackPreview(req: Request): Response {
  const security = {
    'cache-control': 'no-store', 'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff', 'x-frame-options':'DENY',
    'content-security-policy': "default-src 'none'; frame-ancestors 'none'"
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return Response.json({status:'inactive'}, {status:405,headers:{...security,allow:'GET, HEAD'}});
  }
  // Reserved OAuth callback. Never echo parameters or contact X while inactive.
  return new Response(req.method === 'HEAD' ? null :
    'GastroPilot · Judith X: Ruecksprungadresse erreichbar. Anbindung noch nicht aktiviert.',
    {status:200,headers:{...security,'content-type':'text/plain; charset=utf-8'}});
}
Deno.serve(xCallbackPreview);

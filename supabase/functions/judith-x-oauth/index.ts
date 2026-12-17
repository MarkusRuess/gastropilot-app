import {hkdfSync} from "node:crypto";
import {Buffer} from "node:buffer";
import {createJudithXRuntime} from "../../../integrations/x/supabase-adapter.mjs";

const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
const anon=Deno.env.get("SUPABASE_ANON_KEY")??"";
const clientId=Deno.env.get("JUDITH_X_CLIENT_ID")??"";
const clientSecret=Deno.env.get("JUDITH_X_CLIENT_SECRET")??"";
// Derive a dedicated key from two server-only secrets, unless a designated
// encryption key is configured. Rotating either parent secret in this mode
// invalidates connection ciphertext and requires a fresh X authorization.
const explicit=Deno.env.get("JUDITH_X_TOKEN_ENCRYPTION_KEY");
const encryptionKey=explicit ?? (service && clientSecret ?
  Buffer.from(hkdfSync("sha256",service,clientSecret,"gastropilot/judith-x/credential-storage/v1",32)).toString("base64url"):"");
Deno.serve(createJudithXRuntime({service,anon,clientId,clientSecret,encryptionKey,
  enabled:Deno.env.get("JUDITH_X_DISABLE_OAUTH")!=="true"}));

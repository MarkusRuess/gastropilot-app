import { Webhook } from "npm:svix@1.84.1";
import { createFriedrichProbe } from "./probe.mjs";

const secret = Deno.env.get("FRIEDRICH_INBOUND_PROBE_SECRET");
Deno.serve(createFriedrichProbe({
  target: Deno.env.get("FRIEDRICH_INBOUND_PROBE_TARGET"),
  probeSubject: Deno.env.get("FRIEDRICH_INBOUND_PROBE_SUBJECT"),
  verify: secret ? (payload: string, headers: Record<string, string>) =>
    new Webhook(secret).verify(payload, headers) : undefined,
}));

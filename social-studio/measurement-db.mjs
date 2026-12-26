// Reuse GastroPilot's existing Supabase authentication and public key.
// The database enforces owner-only RLS; no data or service key is embedded.
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
export const client=createClient('https://sjnwfwcpgwsavygewwzb.supabase.co','sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ',{auth:{detectSessionInUrl:false}});

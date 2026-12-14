import { createClient } from "@supabase/supabase-js";

// Client serveur en lecture seule (clé publique). Sert à préparer les pages
// publiques à l'avance, pour qu'elles s'ouvrent instantanément.
export function supabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

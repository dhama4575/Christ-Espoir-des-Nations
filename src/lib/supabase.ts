import { createBrowserClient } from "@supabase/ssr";
// Client navigateur : clé anon uniquement. Les droits sont garantis par les politiques RLS.
export function supabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

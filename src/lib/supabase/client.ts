import { createBrowserClient } from "@supabase/ssr";
import { publicEnv, getSupabasePublicKey } from "@/lib/env";
import type { Database } from "./database.types";

export function createClient() {
  const url = publicEnv.NEXT_PUBLIC_SUPABASE_URL;
  const key = getSupabasePublicKey();

  if (!url || !key) {
    throw new Error("Supabase is not configured. Add the Everly project URL and publishable key to your environment.");
  }

  return createBrowserClient<Database>(url, key);
}

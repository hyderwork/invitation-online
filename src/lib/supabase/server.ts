import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv, getSupabasePublicKey } from "@/lib/env";
import type { Database } from "./database.types";

export async function createClient() {
  const url = publicEnv.NEXT_PUBLIC_SUPABASE_URL;
  const key = getSupabasePublicKey();

  if (!url || !key) {
    throw new Error("Supabase is not configured. Add the Everly project URL and publishable key to your environment.");
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot write cookies. Refresh sessions in a Route Handler or Proxy.
        }
      },
    },
  });
}

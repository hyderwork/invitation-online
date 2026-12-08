import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";
export function createClient(){const url=publicEnv.NEXT_PUBLIC_SUPABASE_URL;const key=publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key)throw new Error("Supabase is not configured. Add the verified project URL and anon key to your environment.");return createBrowserClient(url,key);}

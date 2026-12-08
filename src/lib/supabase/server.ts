import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";
export async function createClient(){const url=publicEnv.NEXT_PUBLIC_SUPABASE_URL;const key=publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key)throw new Error("Supabase is not configured. Add the verified project URL and anon key to your environment.");const cookieStore=await cookies();return createServerClient(url,key,{cookies:{getAll(){return cookieStore.getAll();},setAll(cookiesToSet){try{cookiesToSet.forEach(({name,value,options})=>cookieStore.set(name,value,options));}catch{/* Server Components cannot write cookies. Refresh sessions in a Route Handler or Proxy. */}}}});}

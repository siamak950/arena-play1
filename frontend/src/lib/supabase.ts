import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
const url=process.env.EXPO_PUBLIC_SUPABASE_URL??"https://picnglvztaremrbbcxii.supabase.co";
const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY??process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY??"sb_publishable_xTLgwpJZOryRqmVCSslyvA_Tu2xdNrb";
export const supabaseConfigured=Boolean(url&&key);
export const supabase=createClient(url||"https://missing-config.supabase.co",key||"missing-anon-key",{
 auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}
});

import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://picnglvztaremrbbcxii.supabase.co";
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_xTLgwpJZOryRqmVCSslyvA_Tu2xdNrb";
export const supabaseConfigured = Boolean(url && key);

// AsyncStorage reads window.localStorage during module initialization on web.
// Expo's static renderer has no window, so use a guarded web adapter instead.
const memory = new Map<string, string>();
const webStorage = {
  getItem: async (name: string) => {
    if (typeof window === "undefined") return memory.get(name) ?? null;
    try { return window.localStorage.getItem(name); } catch { return memory.get(name) ?? null; }
  },
  setItem: async (name: string, value: string) => {
    memory.set(name, value);
    if (typeof window !== "undefined") {
      try { window.localStorage.setItem(name, value); } catch {}
    }
  },
  removeItem: async (name: string) => {
    memory.delete(name);
    if (typeof window !== "undefined") {
      try { window.localStorage.removeItem(name); } catch {}
    }
  }
};
const authStorage = Platform.OS === "web" ? webStorage : AsyncStorage;

export const supabase = createClient(url || "https://missing-config.supabase.co", key || "missing-anon-key", {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});

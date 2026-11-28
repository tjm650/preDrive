import "react-native-url-polyfill/auto";
import { Platform } from "react-native";
import Constants from "expo-constants";
import appConfig from "../../../app.json";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";

type PublicSupabaseExtra = {
  supabaseUrl?: string;
  supabasePublishableKey?: string;
};

type MobileAppConfig = {
  expo?: {
    extra?: PublicSupabaseExtra;
  };
};

// Expo normally exposes app.json's extra object through expo-constants.
// Keep the source config as a direct fallback as well: some development
// launch paths omit expoConfig even though the app config is bundled.
const bundledExtra = (appConfig as MobileAppConfig).expo?.extra ?? {};
const runtimeExtra = (Constants.expoConfig?.extra ?? {}) as PublicSupabaseExtra;
const extra: PublicSupabaseExtra = { ...bundledExtra, ...runtimeExtra };

/**
 * Expo inlines EXPO_PUBLIC_* variables into native bundles. The bundled
 * app.json values are the fallback for local starts without a .env file.
 * Both values are public; no service-role key belongs here.
 */
export const mobileSupabaseConfig = {
  url: process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || extra.supabaseUrl?.trim() || "",
  publishableKey:
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    extra.supabasePublishableKey?.trim() ||
    "",
};

const secureStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

function isValidPublicConfiguration(url: string, key: string): boolean {
  if (!url || !key) return false;

  try {
    const parsed = new URL(url);
    const localDevelopment =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";

    if (parsed.protocol !== "https:" && !localDevelopment) return false;
    if (!parsed.hostname.endsWith(".supabase.co") && !localDevelopment) return false;
    if (/service[_-]?role|secret/i.test(key)) return false;

    return true;
  } catch {
    return false;
  }
}

/**
 * Native sessions use Expo SecureStore. Expo web uses the browser storage
 * implementation provided by supabase-js.
 */
export const mobileSupabase: SupabaseClient | null =
  isValidPublicConfiguration(mobileSupabaseConfig.url, mobileSupabaseConfig.publishableKey)
    ? createClient(mobileSupabaseConfig.url, mobileSupabaseConfig.publishableKey, {
        auth: {
          ...(Platform.OS === "web" ? {} : { storage: secureStorage }),
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DEVICE_KEY = "putt_sync_device_id";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

/**
 * Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env`
 * and in EAS secrets for production builds — then every save syncs to the cloud
 * and startup pulls when the server copy is newer.
 */
export function isCloudSyncConfigured(): boolean {
  return url.length > 0 && anon.length > 0 && url.startsWith("http");
}

let client: SupabaseClient | null = null;

function getClient(): SupabaseClient | null {
  if (!isCloudSyncConfigured()) return null;
  if (!client) {
    client = createClient(url, anon);
  }
  return client;
}

export async function getOrCreateDeviceId(): Promise<string> {
  let id = await AsyncStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = `d_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    await AsyncStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export async function pushPuttsToCloud(putts: unknown[]): Promise<void> {
  const sb = getClient();
  if (!sb) return;
  const device_id = await getOrCreateDeviceId();
  const updated_at = new Date().toISOString();
  const { error } = await sb.from("putts_sync").upsert(
    {
      device_id,
      payload: putts,
      updated_at,
    },
    { onConflict: "device_id" }
  );
  if (error) {
    console.warn("[putt sync] push failed:", error.message);
  }
}

export async function fetchPuttsFromCloud(): Promise<{
  putts: any[];
  updated_at: string;
} | null> {
  const sb = getClient();
  if (!sb) return null;
  const device_id = await getOrCreateDeviceId();
  const { data, error } = await sb
    .from("putts_sync")
    .select("payload, updated_at")
    .eq("device_id", device_id)
    .maybeSingle();

  if (error) {
    console.warn("[putt sync] fetch failed:", error.message);
    return null;
  }
  if (!data) return null;
  const payload = (data as { payload: unknown }).payload;
  const updated_at = (data as { updated_at: string }).updated_at;
  if (!Array.isArray(payload)) return null;
  return { putts: payload, updated_at };
}

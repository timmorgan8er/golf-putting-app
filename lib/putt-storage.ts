import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Cloud from "./cloud-sync";

const STORAGE_KEY = "puttData";
const STORAGE_KEY_BACKUP = "puttData_backup";
const LAST_WRITE_KEY = "putts_last_written_at";

export async function persistPuttsLocalOnly(putts: unknown[]): Promise<void> {
  const json = JSON.stringify(putts);
  await AsyncStorage.setItem(STORAGE_KEY, json);
  await AsyncStorage.setItem(STORAGE_KEY_BACKUP, json);
  await AsyncStorage.setItem(LAST_WRITE_KEY, new Date().toISOString());
}

/** Writes locally (primary + mirror) and uploads to Supabase when configured. */
export async function persistPutts(putts: unknown[]): Promise<void> {
  await persistPuttsLocalOnly(putts);
  if (Cloud.isCloudSyncConfigured()) {
    await Cloud.pushPuttsToCloud(putts).catch(() => {});
  }
}

async function loadPuttsLocalRaw(): Promise<any[]> {
  const parseArray = (raw: string | null): any[] | null => {
    if (raw == null || raw === "") return null;
    try {
      const v = JSON.parse(raw);
      return Array.isArray(v) ? v : null;
    } catch {
      return null;
    }
  };

  try {
    const primary = parseArray(await AsyncStorage.getItem(STORAGE_KEY));
    if (primary !== null) return primary;

    const fallback = parseArray(await AsyncStorage.getItem(STORAGE_KEY_BACKUP));
    if (fallback !== null) {
      await persistPuttsLocalOnly(fallback);
      return fallback;
    }
    return [];
  } catch {
    const fallback = parseArray(await AsyncStorage.getItem(STORAGE_KEY_BACKUP));
    if (fallback !== null) {
      try {
        await persistPuttsLocalOnly(fallback);
      } catch {
        /* ignore */
      }
      return fallback;
    }
    return [];
  }
}

/**
 * Loads local storage, then merges with cloud when Supabase env is set:
 * if the server row is newer than the last local write, local data is replaced.
 * Otherwise local wins and is pushed to the cloud.
 */
export async function loadPuttsFromStorage(): Promise<any[]> {
  let local = await loadPuttsLocalRaw();

  if (!Cloud.isCloudSyncConfigured()) {
    return local;
  }

  try {
    const remote = await Cloud.fetchPuttsFromCloud();
    const lastLocal = await AsyncStorage.getItem(LAST_WRITE_KEY);

    if (!remote) {
      await Cloud.pushPuttsToCloud(local).catch(() => {});
      return local;
    }

    if (!lastLocal) {
      await persistPuttsLocalOnly(remote.putts);
      await Cloud.pushPuttsToCloud(remote.putts).catch(() => {});
      return remote.putts;
    }

    const remoteTime = new Date(remote.updated_at).getTime();
    const localTime = new Date(lastLocal).getTime();

    if (remoteTime > localTime) {
      await persistPuttsLocalOnly(remote.putts);
      return remote.putts;
    }

    await Cloud.pushPuttsToCloud(local).catch(() => {});
    return local;
  } catch {
    return local;
  }
}

export function normalizeImportedPutts(raw: unknown): any[] | null {
  let arr: unknown;
  if (Array.isArray(raw)) arr = raw;
  else if (raw && typeof raw === "object" && Array.isArray((raw as any).putts)) {
    arr = (raw as any).putts;
  } else return null;

  const out: any[] = [];
  for (const row of arr as any[]) {
    if (
      row &&
      typeof row === "object" &&
      row.hole != null &&
      row.pin != null &&
      row.ball != null &&
      typeof row.actual === "string"
    ) {
      out.push(row);
    }
  }
  return out;
}

export function makePuttId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

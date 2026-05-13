# Going live (automated backups + TestFlight / Play testing)

This app keeps putts in AsyncStorage on the device **and** can **mirror them to Supabase** on every save so a production install can recover data after reinstall (same device ID) and you can test real builds without losing history.

## 1. One-time: Supabase table

In the Supabase SQL editor, run:

```sql
create table public.putts_sync (
  device_id text primary key,
  payload jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.putts_sync enable row level security;

-- Personal/testing only: open access with the anon key.
-- Before a public launch, replace with authenticated users + tighter RLS.
create policy "putts_sync_anon_all"
on public.putts_sync for all
to anon, authenticated
using (true)
with check (true);
```

## 2. Environment variables

1. Copy `.env.example` to `.env` in the project root.
2. Fill `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` from Project Settings → API.
3. Restart Expo (`npx expo start -c`) so the bundle picks up env vars.

For **EAS builds** (what you install on a phone as a real app), the same variables must exist at **build time** (they are baked into the JS bundle):

```bash
npx eas-cli secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://....supabase.co"
npx eas-cli secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "eyJ..."
```

Then run a production build:

```bash
npx eas-cli build --profile production --platform ios
# or android / all
```

After install, the Log Putt screen shows **“Cloud auto-sync is on”** when both variables are present.

## 3. Behaviour

- **Every save / delete / undo** writes to local storage (two keys) **and** upserts the full list to `putts_sync` for this device.
- **On launch**, if the cloud row is **newer** than the last local write, local data is replaced from the cloud.
- **New phone / reinstall** gets a new internal device id, so it will **not** pull another phone’s row unless you add accounts later.
- **Manual export** (share JSON) is still available as an extra safety net.

## 4. Optional CI

You can add a GitHub Action that runs `eas build` on tags; use repository secrets `EXPO_TOKEN` and the same Supabase values if you generate `.env` in the workflow before build.

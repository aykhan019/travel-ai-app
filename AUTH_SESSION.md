# Auth Session Configuration

The app uses **Supabase Auth** with session persistence. Sessions are stored in AsyncStorage and persist across app restarts.

## Session expiry: 1 week

To set JWT (access token) expiry to **1 week** (604,800 seconds):

### Hosted Supabase (production)

1. Open [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **Project Settings** (gear icon) → **API** or **JWT**
4. Find **JWT expiry** (or **JWT Expiration**)
5. Set to `604800` (seconds = 1 week)
6. Save

> **Note:** The exact location may vary by Supabase version. Look for "JWT expiry", "JWT Expiration", or "Access token expiry" in Project Settings or Auth settings.

### Local Supabase (supabase start)

The project includes `supabase/config.toml` with `jwt_expiry = 604800`. If you use `supabase start` for local development, the 1-week expiry is already configured.

Restart after changes: `supabase stop` then `supabase start`.

## Client configuration

The app already has:
- `persistSession: true` — sessions saved to AsyncStorage
- `autoRefreshToken: true` — tokens are refreshed automatically
- `storage: AsyncStorage` — persistent storage on device

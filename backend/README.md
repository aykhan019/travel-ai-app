# TravelAI Backend

Next.js 15 API server powering the TravelAI mobile app. Handles authentication, itinerary generation via LLM, and travel time verification via Mapbox.

## Tech Stack

- **Next.js 15** (App Router) — API routes
- **Supabase** — Auth + PostgreSQL
- **LangChain + OpenAI (GPT-4o)** — AI route optimization
- **Mapbox Directions API** — Travel time verification
- **Zod** — Request/response validation

## Quick Start

```bash
cd backend
npm install

# Copy and fill in your keys
cp .env.example .env.local

# Run the dev server
npm run dev
```

The server starts at `http://localhost:3000`.

## Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server only) |
| `OPENAI_API_KEY` | OpenAI API key for GPT-4o |
| `MAPBOX_ACCESS_TOKEN` | Mapbox access token for Directions API |

## Database Setup

1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** in the Supabase dashboard
3. Paste and run `supabase/migrations/001_initial_schema.sql`

This creates:
- `user_profiles` — extends Supabase auth with name, home city, preferences
- `saved_itineraries` — stores generated itineraries per user
- Row Level Security policies on both tables

## API Endpoints

### Health
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | No | Server health check |

### Mock (for frontend development)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/mock/itinerary` | No | Returns a hardcoded Paris itinerary |

### Authentication
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | No | Create account (`{ email, password, name }`) |
| POST | `/api/auth/login` | No | Log in (`{ email, password }`) → returns session |
| GET | `/api/auth/me` | Bearer | Get current user profile |
| PATCH | `/api/auth/me` | Bearer | Update profile (`{ name?, homeCity?, preferences? }`) |

### Itinerary Generation
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/itinerary/generate` | No | Generate optimized route from selected places |

**Request body:**
```json
{
  "places": [
    { "id": "abc", "name": "Eiffel Tower", "coordinates": [2.2945, 48.8584], "address": "..." },
    { "id": "def", "name": "Louvre Museum", "coordinates": [2.3376, 48.8606], "address": "..." }
  ],
  "city": "Paris",
  "startTime": "9:00 AM"
}
```

**Response:** `{ itinerary: ItineraryContract, warnings: string[] }`

### Saved Itineraries
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/itinerary/saved` | Bearer | List user's saved itineraries |
| POST | `/api/itinerary/saved` | Bearer | Save an itinerary (`{ title, city, itineraryData }`) |
| DELETE | `/api/itinerary/saved?id=<uuid>` | Bearer | Delete a saved itinerary |

## Architecture

```
POST /api/itinerary/generate
        │
        ▼
┌─────────────────────┐
│   LLM Routing Engine │  ← LangChain + GPT-4o structured output
│   (routing-engine.ts)│     Orders places geographically,
│                      │     estimates times, adds tips
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│   Reality Check      │  ← Mapbox Directions API
│   (reality-check.ts) │     Verifies travel times are physically
│                      │     possible, replaces with real geometry
└─────────┬───────────┘
          │
          ▼
    Final ItineraryContract
    (with real polylines + verified times)
```

## Deployment

Designed for **Vercel** deployment:

```bash
npm run build   # Verify build succeeds
vercel deploy   # Deploy to Vercel
```

Set all environment variables in the Vercel dashboard under Settings → Environment Variables.

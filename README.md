# ✈️ TravelAI

An AI-powered travel companion built with React Native. Plan trips, explore destinations, navigate with real-time directions, and get personalized help from **Milo** — your built-in AI assistant powered by Google Gemini.

## Features

- **Milo AI Chat** — conversational travel assistant powered by Google Gemini
- **Interactive Map** — real-time routing and live location tracking via Mapbox
- **Trip Planning** — create, manage, and track trips end-to-end
- **Explore Page** — discover destinations and points of interest
- **Trip History** — past trips synced and stored in the cloud
- **Auth & Onboarding** — secure login/signup flow with Supabase

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native 0.84 |
| Language | TypeScript |
| Navigation | React Navigation (Stack + Drawer) |
| Maps | Mapbox (`@rnmapbox/maps`) |
| AI | Google Gemini API |
| Backend / Auth | Supabase |
| State Management | Zustand |
| Animations | React Native Reanimated |

## Getting Started

### Prerequisites

- Node.js >= 22.11.0
- Xcode
- React Native development environment set up ([guide](https://reactnative.dev/docs/environment-setup))

### Installation

```bash
git clone https://github.com/aykhan019/travel-ai-app.git
cd travel-ai-app
npm install
```

### Environment Variables

Create a `.env` file in the root directory:

```env
MAPBOX_ACCESS_TOKEN=your_mapbox_token
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
```

### Run

```bash
npm run ios
```

## Project Structure

```
src/
├── components/     # Reusable UI components
├── screens/        # App screens (Login, Main, Explore, Trip, etc.)
├── services/       # API integrations (Gemini, Supabase, Mapbox)
├── store/          # Zustand state stores
└── navigation/     # Navigation configuration
```

## License

MIT

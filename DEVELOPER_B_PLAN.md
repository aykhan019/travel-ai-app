# Developer B — Frontend & Maps Work Plan

> This is the actionable step-by-step plan for Developer B's scope only.
> Each step has an ID so you can say "do step 1.2" and I'll execute it.

---

## Your 4 Responsibilities

1. **Map Rendering** — city map, polyline routes, numbered markers
2. **Split UI** — bottom sheet itinerary list synced with the map
3. **Data Ingestion** — parse Developer A's JSON contract, render it instantly
4. **Location Services** — blue dot tracking, geofenced events at stops

## What Is NOT Your Job

- Building the AI backend or API (Developer A)
- Designing the JSON contract schema (collaborative — but Developer A owns the endpoint)
- Server infrastructure, databases, authentication

---

## PHASE 0 — Project Setup

| Step | Task | Files Created/Modified | Done |
|------|------|----------------------|------|
| 0.1 | Scaffold React Native TypeScript project | `package.json`, `tsconfig.json`, `app.json`, `metro.config.js`, `babel.config.js`, `index.js` | [ ] |
| 0.2 | Install dependencies: `@rnmapbox/maps`, `@gorhom/bottom-sheet`, `react-native-reanimated`, `react-native-gesture-handler`, `react-native-safe-area-context`, `zustand`, `react-native-config` | `package.json` | [ ] |
| 0.3 | Add Reanimated babel plugin (must be last in plugins array) | `babel.config.js` | [ ] |
| 0.4 | Create `.env.example` with `MAPBOX_PUBLIC_TOKEN=pk.your_token_here` | `.env.example` | [ ] |
| 0.5 | Configure Mapbox iOS SDK: update `Podfile`, run `pod install`, add location permission strings to `Info.plist` | `ios/Podfile`, `ios/*/Info.plist` | [ ] |
| 0.6 | Create `src/` folder structure (see below) | `src/**` | [ ] |
| 0.7 | Create placeholder `src/App.tsx`, update `index.js` to point to it | `src/App.tsx`, `index.js` | [ ] |
| 0.8 | Build & run — blank screen appears in iOS Simulator | — | [ ] |

### Folder structure created in 0.6:
```
src/
├── App.tsx
├── components/
│   ├── map/
│   ├── itinerary/
│   └── common/
├── store/
├── hooks/
├── services/
├── types/
├── utils/
└── data/
```

---

## PHASE 1 — Mapbox Map (Istanbul)

| Step | Task | Files | Done |
|------|------|-------|------|
| 1.1 | Initialize Mapbox token from env in `App.tsx` with error handling | `src/App.tsx` | [ ] |
| 1.2 | Create `MapContainer.tsx` — full-screen `MapboxGL.MapView` centered on Paris `[2.3522, 48.8566]`, zoom 12 | `src/components/map/MapContainer.tsx` | [ ] |
| 1.3 | Add `MapboxGL.UserLocation` (blue dot) with GPS permission handling | `src/components/map/MapContainer.tsx` | [ ] |
| 1.4 | Expose a `Camera` ref so parent/store can control the map camera programmatically | `src/components/map/MapContainer.tsx` | [ ] |
| 1.5 | Build & run — interactive map of Istanbul with blue dot visible | — | [ ] |

**After Phase 1 you have:** A working Mapbox map showing Paris. You can pan, zoom, and see your location.

---

## PHASE 2 — Split UI (Bottom Sheet + Itinerary Cards)

| Step | Task | Files | Done |
|------|------|-------|------|
| 2.1 | Define all TypeScript interfaces: `ItineraryStop`, `RouteSegment`, `ItineraryContract` | `src/types/itinerary.ts` | [ ] |
| 2.2 | Create Zustand store with state (`itinerary`, `activeStopIndex`, `isLoading`, `error`) and actions (`setItinerary`, `setActiveStop`, etc.) | `src/store/useItineraryStore.ts` | [ ] |
| 2.3 | Wrap `App.tsx` root in `GestureHandlerRootView` + `SafeAreaProvider` | `src/App.tsx` | [ ] |
| 2.4 | Create `ItinerarySheet.tsx` — `@gorhom/bottom-sheet` with snap points `['15%', '40%', '85%']`, default at 40% | `src/components/itinerary/ItinerarySheet.tsx` | [ ] |
| 2.5 | Create `ItineraryCard.tsx` — numbered badge, stop name, category, arrival time, duration, crowd dot | `src/components/itinerary/ItineraryCard.tsx` | [ ] |
| 2.6 | Create `ItineraryList.tsx` — `BottomSheetFlatList` rendering cards with travel segments between them | `src/components/itinerary/ItineraryList.tsx` | [ ] |
| 2.7 | Compose in `App.tsx`: map fills screen, sheet overlays bottom 40% | `src/App.tsx` | [ ] |
| 2.8 | Sync: tap card → `setActiveStop` → camera flies to stop coordinates | `src/components/map/MapContainer.tsx`, `src/components/itinerary/ItineraryCard.tsx` | [ ] |
| 2.9 | Sync: `activeStopIndex` change → list auto-scrolls to that card | `src/components/itinerary/ItineraryList.tsx` | [ ] |
| 2.10 | Empty state in sheet: "No itinerary loaded" + "Load sample" button | `src/components/itinerary/ItineraryList.tsx` | [ ] |
| 2.11 | Polish: Apple Maps / Airbnb styling — rounded cards, shadows, category colors, active highlight, dashed timeline | All itinerary components | [ ] |
| 2.12 | Build & run — 60/40 split, sheet drags, cards show (with hardcoded data), tap card flies map | — | [ ] |

**After Phase 2 you have:** The full split-screen layout. Map on top, beautiful itinerary list in a bottom sheet. Tapping a card moves the map.

---

## PHASE 3 — Render the Dummy JSON Contract

| Step | Task | Files | Done |
|------|------|-------|------|
| 3.1 | Create `dummyContract.json` — 6 Paris stops with coordinates, categories, crowd levels, and route geometries between them | `src/data/dummyContract.json` | [ ] |
| 3.2 | Load dummy data into Zustand store on app launch (or via "Load sample" button) | `src/App.tsx` | [ ] |
| 3.3 | Create `StopMarker.tsx` — numbered circular markers on the map, colored by category, tap calls `setActiveStop` | `src/components/map/StopMarker.tsx` | [ ] |
| 3.4 | Create `RoutePolyline.tsx` — `ShapeSource` + `LineLayer`, blue dashed for walk, green solid for transit | `src/components/map/RoutePolyline.tsx` | [ ] |
| 3.5 | Render all markers and polylines from store data in `MapContainer` | `src/components/map/MapContainer.tsx` | [ ] |
| 3.6 | Fit camera bounds to show all stops on load (with bottom padding for sheet) | `src/components/map/MapContainer.tsx` | [ ] |
| 3.7 | Wire marker tap → `setActiveStop` → list scrolls + card highlights (completes bidirectional sync) | `src/components/map/StopMarker.tsx` | [ ] |
| 3.8 | Add itinerary header in sheet: city name, total duration, stop count | `src/components/itinerary/ItineraryList.tsx` | [ ] |
| 3.9 | Add `formatDuration` and `formatArrivalTime` utils | `src/utils/time.ts` | [ ] |
| 3.10 | Create `LoadingOverlay.tsx` and `ErrorBanner.tsx` | `src/components/common/LoadingOverlay.tsx`, `src/components/common/ErrorBanner.tsx` | [ ] |
| 3.11 | Build & run — full Paris itinerary: 6 markers, colored routes, synced list, crowd badges | — | [ ] |

**After Phase 3 you have:** The complete visual product. Numbered markers, route lines, a beautiful itinerary list — all from a mock JSON file. This is your MVP demo.

---

## PHASE 4 — Connect to Developer A's Live Backend

> Steps here depend on Developer A's API being ready. Build them as the API becomes available.

| Step | Task | Files | Done |
|------|------|-------|------|
| 4.1 | Create `api.ts` — typed fetch wrapper: `fetchItinerary(city, preferences) → ItineraryContract` | `src/services/api.ts` | [ ] |
| 4.2 | Add `API_BASE_URL` to `.env.example` and `.env` | `.env.example` | [ ] |
| 4.3 | Replace dummy data load with API fetch in `App.tsx` — loading/error states already wired from Phase 3 | `src/App.tsx` | [ ] |
| 4.4 | Add pull-to-refresh on the itinerary list | `src/components/itinerary/ItineraryList.tsx` | [ ] |
| 4.5 | Add retry logic in `ErrorBanner` (exponential backoff, max 3 attempts) | `src/components/common/ErrorBanner.tsx`, `src/services/api.ts` | [ ] |
| 4.6 | Create `useLocation.ts` — GPS watch, permission handling, returns live coords | `src/hooks/useLocation.ts` | [ ] |
| 4.7 | Create `useGeofence.ts` — detect when user is within 50m of a stop, fire arrival event, auto-advance active stop | `src/hooks/useGeofence.ts` | [ ] |
| 4.8 | Create `mapHelpers.ts` — Haversine distance function, bounding box calculator | `src/utils/mapHelpers.ts` | [ ] |
| 4.9 | Add navigation progress indicator in sheet header: "Stop 3 of 6" with filled/outline dots | `src/components/itinerary/ItineraryList.tsx` | [ ] |
| 4.10 | Cache last itinerary in AsyncStorage for offline fallback | `src/services/api.ts` | [ ] |
| 4.11 | Final polish: dark mode (swap map style + card colors), animations, haptics | All files | [ ] |
| 4.12 | Full end-to-end test: launch → fetch → navigate → geofence → re-route | — | [ ] |

**After Phase 4 you have:** The finished app. Live data from Developer A, location tracking, geofenced arrivals, offline support.

---

## Quick Reference: How to Ask Me to Work

Just tell me the step ID and I'll execute it:

- **"Do step 0.1"** → I scaffold the React Native project
- **"Do steps 2.1 through 2.6"** → I build the types, store, and all sheet components
- **"Do all of Phase 1"** → I execute steps 1.1 through 1.5
- **"Do the next step"** → I pick up wherever we left off

I will write the actual code, create the files, and test that it compiles — following everything in `.cursorrules`.

# Travel AI — Master Integration Plan

> From empty repo to fully connected, AI-powered travel app.
> Each step is a single, testable unit of work. Nothing is skipped.

---

## Ground Rules (from `.cursorrules`)

| Rule | Enforced Value |
|------|---------------|
| Framework | React Native — functional components + hooks only |
| Language | TypeScript — strict typing on all props, state, API responses |
| Map SDK | `@rnmapbox/maps` only (no `react-native-maps`, no Google Maps) |
| Styling | `StyleSheet` only (Apple Maps / Airbnb aesthetic) |
| Layout | 60% map (top) / 40% bottom sheet (bottom) |
| Coordinates | Always `[longitude, latitude]` |
| Data | Mock JSON contract first, then live backend |
| Errors | Never swallowed — always surfaced to the user |
| Package manager | npm |

---

## Target Folder Structure

```
travel-ai-app/
├── src/
│   ├── App.tsx                          # Root component
│   ├── components/
│   │   ├── map/
│   │   │   ├── MapContainer.tsx         # Mapbox MapView wrapper
│   │   │   ├── RoutePolyline.tsx        # Draws route LineLayer between stops
│   │   │   └── StopMarker.tsx           # Numbered circular marker per stop
│   │   ├── itinerary/
│   │   │   ├── ItinerarySheet.tsx       # Bottom sheet wrapper
│   │   │   ├── ItineraryList.tsx        # Scrollable FlatList of stops
│   │   │   └── ItineraryCard.tsx        # Single stop card (name, time, icon)
│   │   └── common/
│   │       ├── LoadingOverlay.tsx       # Full-screen spinner
│   │       └── ErrorBanner.tsx          # Dismissible error bar
│   ├── store/
│   │   └── useItineraryStore.ts         # Zustand store
│   ├── hooks/
│   │   ├── useLocation.ts              # GPS tracking + permissions
│   │   └── useGeofence.ts              # Proximity detection at stops
│   ├── services/
│   │   └── api.ts                       # Backend HTTP client
│   ├── types/
│   │   └── itinerary.ts                 # All TypeScript interfaces
│   ├── utils/
│   │   ├── mapHelpers.ts               # Camera, bounds, coordinate utils
│   │   └── time.ts                      # Duration formatting
│   └── data/
│       └── dummyContract.json           # Mock itinerary for Paris
├── ios/                                  # Native iOS project (auto-generated)
├── android/                              # Native Android project (auto-generated)
├── .cursorrules
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── babel.config.js
├── metro.config.js
├── app.json
└── README.md
```

---

## PHASE 0 — Project Initialization

> **Goal:** A React Native TypeScript app that compiles and shows a blank screen on iOS Simulator.

### Step 0.1 — Scaffold the React Native project

- Run `npx @react-native-community/cli init TravelAI --template react-native-template-typescript` in a temp directory
- Move all generated files into the repo root (`/travel-ai-app/`)
- Verify `package.json`, `tsconfig.json`, `app.json`, `metro.config.js`, `babel.config.js` all exist
- **Test:** `npm install` completes without errors

### Step 0.2 — Install core dependencies

```
npm install @rnmapbox/maps @gorhom/bottom-sheet react-native-reanimated react-native-gesture-handler react-native-safe-area-context zustand react-native-config
```

| Package | Purpose |
|---------|---------|
| `@rnmapbox/maps` | Mapbox GL map rendering |
| `@gorhom/bottom-sheet` | Draggable bottom sheet component |
| `react-native-reanimated` | Animation engine (required by bottom-sheet) |
| `react-native-gesture-handler` | Touch/gesture system (required by bottom-sheet) |
| `react-native-safe-area-context` | Safe area insets for notch/home indicator |
| `zustand` | Lightweight state management |
| `react-native-config` | Read `.env` variables at runtime |

### Step 0.3 — Configure Reanimated

- Add `react-native-reanimated/plugin` as the **last** plugin in `babel.config.js`
- **Test:** Metro bundler starts without Reanimated errors

### Step 0.4 — Configure environment variables

- Create `.env.example` with:
  ```
  MAPBOX_PUBLIC_TOKEN=pk.your_token_here
  ```
- Create `.env` (gitignored) with actual Mapbox token
- Configure `react-native-config` in native projects so `Config.MAPBOX_PUBLIC_TOKEN` works at runtime

### Step 0.5 — Configure Mapbox native SDK (iOS)

- Add Mapbox download token to `~/.netrc`:
  ```
  machine api.mapbox.com
    login mapbox
    password sk.your_secret_download_token
  ```
- In `ios/Podfile`, add Mapbox source and set deployment target ≥ 13.0
- Run `cd ios && pod install && cd ..`
- In `ios/TravelAI/Info.plist`, add location permission strings:
  - `NSLocationWhenInUseUsageDescription`
  - `NSLocationAlwaysAndWhenInUseUsageDescription`
- **Test:** `pod install` completes, Xcode project opens without errors

### Step 0.6 — Create folder structure

- Create all directories under `src/` as shown in the target structure above
- Create placeholder `src/App.tsx` that renders a `<View>` with "Travel AI" text
- Update the root `index.js` to point to `src/App.tsx`

### Step 0.7 — Configure TypeScript paths

- In `tsconfig.json`, add path alias:
  ```json
  "paths": { "@/*": ["./src/*"] }
  ```
- Configure matching alias in `babel.config.js` using `babel-plugin-module-resolver`

### Step 0.8 — First build verification

- Run `npm run ios`
- **Test:** App launches in iOS Simulator showing "Travel AI" text on a blank screen
- **Commit:** `git commit -m "Phase 0: Initialize React Native project with all dependencies"`

---

## PHASE 1 — Base Mapbox Map (Paris)

> **Goal:** Full-screen interactive Mapbox map centered on Paris with the user's blue dot.

### Step 1.1 — Initialize Mapbox access token

- In `src/App.tsx`, call `Mapbox.setAccessToken(Config.MAPBOX_PUBLIC_TOKEN)` before any map renders
- Wrap in try/catch — if token is missing or invalid, render `ErrorBanner` with clear message
- **Test:** No crash on startup; token loads from `.env`

### Step 1.2 — Create `MapContainer.tsx`

- Render `<MapboxGL.MapView>` with:
  - `styleURL`: `MapboxGL.StyleURL.Street`
  - Full width, `flex: 1`
  - `compassEnabled: true`
  - `logoEnabled: false` (cleaner UI)
- Render `<MapboxGL.Camera>` with:
  - `centerCoordinate: [2.3522, 48.8566]` (Paris — longitude first!)
  - `zoomLevel: 12`
  - `animationDuration: 0` (instant on load)
- **Test:** Map renders showing Paris with street-level detail

### Step 1.3 — Add user location (Blue Dot)

- Add `<MapboxGL.UserLocation visible={true} />` inside the MapView
- Handle permission states:
  - If denied → show `ErrorBanner`: "Location access is needed for navigation"
  - If not determined → trigger permission request
- **Test:** Blue dot appears on map (use Simulator > Features > Location > Custom Location for Paris coords)

### Step 1.4 — Style the map screen

- Full-screen map, edge-to-edge
- Status bar: translucent overlay on map
- Add a subtle gradient overlay at the bottom edge (where the sheet will later appear) for visual separation
- **Test:** Map looks clean, professional, no UI jank

### Step 1.5 — Expose camera ref

- Create a `useRef<MapboxGL.Camera>` in `MapContainer`
- Export/pass this ref up so parent components can call `camera.setCamera()` later (needed for Phase 2 sync)
- **Test:** Ref is accessible; calling `setCamera` with different coords moves the view

### Step 1.6 — Phase 1 checkpoint

- **Verify:** Map renders, Paris centered, blue dot visible, token loaded from env, errors surfaced
- **Commit:** `git commit -m "Phase 1: Mapbox map rendering centered on Paris with user location"`
- **Update README roadmap:** Phase 1 ✅

---

## PHASE 2 — Split-Screen UI (Bottom Sheet + Itinerary List)

> **Goal:** 60/40 split — map on top, draggable bottom sheet with styled itinerary cards below, both synced.

### Step 2.1 — Set up gesture handler and safe area at root

- Wrap `App.tsx` in:
  ```tsx
  <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      ...
    </SafeAreaProvider>
  </GestureHandlerRootView>
  ```
- **Test:** App still renders; no gesture conflicts

### Step 2.2 — Define TypeScript interfaces

- Create `src/types/itinerary.ts` with:

  ```typescript
  export interface Coordinates {
    longitude: number;
    latitude: number;
  }

  export interface ItineraryStop {
    id: string;
    order: number;
    name: string;
    category: 'landmark' | 'food' | 'shopping' | 'culture' | 'nature';
    coordinates: [number, number]; // [lng, lat]
    duration: number;             // minutes at this stop
    crowdLevel: 'low' | 'medium' | 'high';
    arrivalTime: string;          // "10:30 AM"
    notes: string;
  }

  export interface RouteSegment {
    fromStopId: string;
    toStopId: string;
    mode: 'walk' | 'transit';
    durationMinutes: number;
    distanceMeters: number;
    geometry: {
      type: 'LineString';
      coordinates: [number, number][];
    };
  }

  export interface ItineraryContract {
    id: string;
    city: string;
    generatedAt: string;
    totalDuration: number;
    stops: ItineraryStop[];
    routes: RouteSegment[];
  }
  ```

- **Test:** TypeScript compiles with no errors

### Step 2.3 — Create Zustand store

- Create `src/store/useItineraryStore.ts`:
  - **State:**
    - `itinerary: ItineraryContract | null`
    - `activeStopIndex: number` (which stop is focused)
    - `isLoading: boolean`
    - `error: string | null`
  - **Actions:**
    - `setItinerary(data: ItineraryContract)`
    - `setActiveStop(index: number)` — updates both map camera and list scroll
    - `setLoading(loading: boolean)`
    - `setError(error: string | null)`
    - `clearItinerary()`
- **Test:** Store initializes, actions update state correctly

### Step 2.4 — Create `ItinerarySheet.tsx` (Bottom Sheet wrapper)

- Use `@gorhom/bottom-sheet` with:
  - `snapPoints: ['15%', '40%', '85%']`
  - Initial snap: `'40%'` (the default 60/40 split)
  - Rounded top corners (`borderTopLeftRadius: 20, borderTopRightRadius: 20`)
  - Subtle shadow on the sheet handle
  - `BottomSheetView` or `BottomSheetFlatList` inside
- **Test:** Sheet renders, drags between snap points smoothly, map is visible above

### Step 2.5 — Create `ItineraryCard.tsx`

- Props: `stop: ItineraryStop`, `isActive: boolean`, `onPress: () => void`
- Layout:
  - Left: Numbered circle badge (stop order) — colored by category
  - Center: Stop name (bold), category label, arrival time
  - Right: Duration badge ("45 min"), crowd level dot (green/yellow/red)
- Active state: subtle highlight background, slightly elevated shadow
- Category color mapping:
  - `landmark` → blue, `food` → orange, `shopping` → pink, `culture` → purple, `nature` → green
- **Test:** Card renders with mock data, press handler fires

### Step 2.6 — Create `ItineraryList.tsx`

- Uses `BottomSheetFlatList` for scroll-inside-sheet support
- Renders `ItineraryCard` for each stop from the Zustand store
- Between cards, render a small travel segment indicator: "🚶 8 min walk" or "🚇 12 min transit"
- On card press → call `setActiveStop(index)` in Zustand
- **Test:** List scrolls inside sheet, tap logs the correct stop index

### Step 2.7 — Compose the split layout in `App.tsx`

- Layout structure:
  ```tsx
  <View style={{ flex: 1 }}>
    <MapContainer cameraRef={cameraRef} />
    <ItinerarySheet>
      <ItineraryList />
    </ItinerarySheet>
  </View>
  ```
- Map fills the full screen, sheet overlays the bottom 40%
- **Test:** Both map and sheet visible, sheet draggable, map still interactive behind/above

### Step 2.8 — Wire up map ↔ list sync

- **List → Map:** When `activeStopIndex` changes in Zustand, `MapContainer` reads the active stop's coordinates and calls:
  ```tsx
  cameraRef.current?.setCamera({
    centerCoordinate: activeStop.coordinates,
    zoomLevel: 15,
    animationDuration: 800,
  });
  ```
- **Map → List:** (Deferred to Phase 3 when markers exist — tapping a marker will set `activeStopIndex`, which scrolls the list)
- **List auto-scroll:** When `activeStopIndex` changes, `FlatList` calls `scrollToIndex({ index, animated: true })`
- **Test:** Tap a card → map flies to that location. Smooth camera animation.

### Step 2.9 — Add empty state UI

- When `itinerary` is `null` in the store, show in the sheet:
  - Illustration or icon
  - "No itinerary loaded" message
  - "Load sample itinerary" button (will be wired in Phase 3)
- **Test:** Empty state shows on fresh launch

### Step 2.10 — Polish styling

- Sheet handle: thin gray pill, 40px wide
- Cards: white background, 12px border radius, 1px border `#E5E7EB`, 8px vertical gap
- Active card: `backgroundColor: '#F0F7FF'`, left border accent `3px solid #3B82F6`
- Typography: stop name 16px semibold, category 12px medium gray, time 14px
- Travel segments between cards: dashed vertical line connecting the numbered badges
- Safe area padding at bottom for home indicator
- **Test:** Looks comparable to Apple Maps / Airbnb quality

### Step 2.11 — Phase 2 checkpoint

- **Verify:** 60/40 split, sheet drags smoothly, cards render with mock data, tapping a card flies the map camera, empty state works, polished design
- **Commit:** `git commit -m "Phase 2: Split-screen UI with bottom sheet, itinerary list, and map-list sync"`
- **Update README roadmap:** Phase 2 ✅

---

## PHASE 3 — Dummy JSON Contract (Routes + Markers)

> **Goal:** Fully rendered itinerary — numbered markers on map, colored polyline routes, all driven by a typed mock JSON file.

### Step 3.1 — Create `dummyContract.json`

- File: `src/data/dummyContract.json`
- 6 stops in Paris:
  1. Eiffel Tower (landmark) — `[2.2945, 48.8584]`
  2. Louvre Museum (culture) — `[2.3376, 48.8606]`
  3. Notre-Dame Cathedral (landmark) — `[2.3500, 48.8530]`
  4. Sainte-Chapelle (culture) — `[2.3450, 48.8554]`
  5. Le Marais / Rue des Rosiers (food) — `[2.3574, 48.8570]`
  6. Sacré-Cœur / Montmartre (landmark) — `[2.3431, 48.8867]`
- Route segments between consecutive stops with realistic `LineString` geometries (following actual streets)
- Crowd levels: mix of low/medium/high
- Total duration: ~6 hours
- **Test:** JSON is valid, TypeScript can import and type-check it

### Step 3.2 — Load dummy data into store

- In `App.tsx` (or via the "Load sample" button from Step 2.9):
  - Import `dummyContract.json`
  - Call `useItineraryStore.getState().setItinerary(dummyContract)`
- Itinerary list should instantly populate with 6 cards
- **Test:** Cards appear in sheet with correct names, times, crowd levels

### Step 3.3 — Create `StopMarker.tsx`

- Props: `stop: ItineraryStop`, `isActive: boolean`, `onPress: () => void`
- Render using `MapboxGL.PointAnnotation` (or `MarkerView` for custom React views):
  - Circular marker: 32x32px, white background, colored border (by category)
  - Number inside: stop order (1, 2, 3...)
  - Active state: larger (40x40), bolder shadow, pulsing animation
- On press → `setActiveStop(stop.order - 1)`
- **Test:** 6 numbered markers appear at correct Paris locations on the map

### Step 3.4 — Wire marker → list sync

- Tapping a `StopMarker` calls `setActiveStop(index)` in Zustand
- This triggers:
  1. Map camera flies to that marker (from Step 2.8)
  2. List scrolls to that card (from Step 2.8)
  3. Card highlights as active
- **Test:** Tap marker #4 → map centers on Spice Bazaar, list scrolls to card #4, card highlights

### Step 3.5 — Create `RoutePolyline.tsx`

- Props: `segment: RouteSegment`
- Render using `MapboxGL.ShapeSource` + `MapboxGL.LineLayer`:
  - Walk segments: dashed blue line (`#3B82F6`), 3px width
  - Transit segments: solid green line (`#10B981`), 4px width
  - Line cap: round
  - Line join: round
- Render one `RoutePolyline` per segment in the `routes` array
- **Test:** Colored lines connect the 6 stops following street paths

### Step 3.6 — Fit camera to show all stops

- On itinerary load, compute bounding box of all stop coordinates
- Call `cameraRef.current?.fitBounds(northEast, southWest, padding, animationDuration)`
- Padding: `[100, 100, 300, 100]` (extra bottom padding for the sheet)
- **Test:** All 6 markers and routes visible on map after loading

### Step 3.7 — Add travel segment indicators between cards

- Between each `ItineraryCard`, render a small row:
  - Icon: walking person or transit icon
  - Text: "8 min · 650m walk" or "12 min · transit"
  - Pulled from the corresponding `RouteSegment`
- Connected visually with a vertical dashed line on the left (timeline style)
- **Test:** Each gap between cards shows the correct travel mode and duration

### Step 3.8 — Add itinerary header in the sheet

- At the top of the list (before cards):
  - City name: "Paris"- Total duration: "6h 15min"
  - Stop count: "6 stops"
  - Generated timestamp
- **Test:** Header renders with correct aggregated data

### Step 3.9 — Add crowd level badges

- On each `ItineraryCard`:
  - `low` → small green dot + "Quiet"
  - `medium` → yellow dot + "Moderate"
  - `high` → red dot + "Crowded"
- On each `StopMarker`:
  - Subtle colored ring around the marker matching crowd level
- **Test:** Badges show correct colors per stop

### Step 3.10 — Add time formatting utility

- Create `src/utils/time.ts`:
  - `formatDuration(minutes: number): string` → "2h 15min" or "45 min"
  - `formatArrivalTime(isoString: string): string` → "10:30 AM"
- Use throughout cards and header
- **Test:** Edge cases: 0 min, 60 min, 180 min all format correctly

### Step 3.11 — Loading state

- Create `LoadingOverlay.tsx`:
  - Semi-transparent overlay with centered `ActivityIndicator`
  - Text: "Loading itinerary..."
- Show when `isLoading` is true in the store
- **Test:** Overlay appears/disappears correctly

### Step 3.12 — Error handling

- If dummy JSON fails to parse → `setError("Failed to load itinerary")`
- `ErrorBanner.tsx`: red banner at top of sheet, dismiss button, retry action
- **Test:** Force an error, banner appears, dismiss works, retry re-loads data

### Step 3.13 — Phase 3 checkpoint

- **Full verification:**
  - [ ] 6 numbered markers on map at correct Paris locations
  - [ ] Colored polyline routes between all stops
  - [ ] Bottom sheet shows 6 styled cards with travel segments between them
  - [ ] Tap card → map flies to stop, marker highlights
  - [ ] Tap marker → list scrolls to card, card highlights
  - [ ] Camera fits all stops on load
  - [ ] Crowd levels shown on cards and markers
  - [ ] Header shows city, total time, stop count
  - [ ] Loading and error states work
- **Commit:** `git commit -m "Phase 3: Full dummy itinerary rendering with markers, routes, and synced UI"`
- **Update README roadmap:** Phase 3 ✅

---

## PHASE 4 — Live Backend Connection

> **Goal:** Replace dummy data with Developer A's live API. Add geofencing, real-time updates, and offline support.

### Step 4.1 — Create API service

- Create `src/services/api.ts`:
  - Base URL from env: `Config.API_BASE_URL`
  - Typed fetch wrapper: `async function fetchItinerary(city: string, preferences: UserPreferences): Promise<ItineraryContract>`
  - Headers: Content-Type, Authorization (if needed)
  - Timeout: 15 seconds
  - Error handling: network errors, 4xx, 5xx → throw typed errors
- **Test:** Function compiles, returns typed response

### Step 4.2 — Add API environment variables

- Update `.env.example`:
  ```
  MAPBOX_PUBLIC_TOKEN=pk.your_token_here
  API_BASE_URL=https://api.travelai.example.com
  ```
- **Test:** `Config.API_BASE_URL` accessible at runtime

### Step 4.3 — Integrate API fetch into app flow

- On app launch or city selection:
  1. `setLoading(true)`
  2. `const data = await fetchItinerary('paris', preferences)`
  3. `setItinerary(data)` → triggers all map + list rendering (same as Phase 3)
  4. `setLoading(false)`
- On error: `setError(error.message)`
- **Test:** With a mock server (or Developer A's staging API), itinerary loads and renders

### Step 4.4 — Add pull-to-refresh

- Add `RefreshControl` to the `BottomSheetFlatList`
- On pull → re-fetch itinerary from API
- **Test:** Pull down in sheet → loading indicator → fresh data renders

### Step 4.5 — Add retry mechanism

- In `ErrorBanner`, "Retry" button calls the fetch again
- Exponential backoff: 1s, 2s, 4s (max 3 retries)
- After 3 failures → "Check your connection and try again"
- **Test:** Kill network → error shows → restore network → retry succeeds

### Step 4.6 — Implement location tracking hook

- Create `src/hooks/useLocation.ts`:
  - Request permissions (foreground)
  - Watch position with `Geolocation.watchPosition()` (or Mapbox's built-in)
  - Return `{ latitude, longitude, heading, speed, error }`
  - Handle all permission states: granted, denied, restricted, not determined
- **Test:** Blue dot moves when Simulator location changes

### Step 4.7 — Implement geofencing

- Create `src/hooks/useGeofence.ts`:
  - Input: array of stop coordinates, radius (50m)
  - Compare user location to each stop
  - When user enters a stop's radius:
    - Fire `onStopReached(stopId)` callback
    - Auto-advance `activeStopIndex` to next stop
    - Optional haptic feedback
  - When user leaves → fire `onStopLeft(stopId)`
- Uses `getDistance()` helper (Haversine formula) from `mapHelpers.ts`
- **Test:** Set Simulator location to Hagia Sophia coords → "arrived" event fires

### Step 4.8 — Add real-time re-routing (WebSocket or polling)

- Listen for updates from backend:
  - Option A: WebSocket connection for push updates
  - Option B: Poll every 60 seconds for crowd level changes
- When new data arrives:
  - Diff against current itinerary
  - If route changed → animate polyline transition
  - If crowd levels changed → update badges
  - If stop order changed → re-sort list with animation
- **Test:** Simulate a crowd level change from backend → UI updates in real-time

### Step 4.9 — Add user preferences input

- Simple modal/bottom-sheet form:
  - Interests: checkboxes (landmarks, food, shopping, culture, nature)
  - Pace: slider (relaxed → fast)
  - Start time: time picker
  - Walking tolerance: slider (short → long distances)
- Sent as query params to the API
- Stored in Zustand (or AsyncStorage) for persistence
- **Test:** Change preferences → re-fetch → different itinerary renders

### Step 4.10 — Add offline cache

- On successful API fetch:
  - Cache the `ItineraryContract` JSON in AsyncStorage (or MMKV for performance)
  - Cache timestamp
- On app launch with no network:
  - Load cached itinerary
  - Show banner: "Showing cached itinerary from 2h ago"
- Cache invalidation: 24 hours or manual refresh
- **Test:** Fetch data → kill network → restart app → cached itinerary loads

### Step 4.11 — Navigation progress tracking

- Show a progress bar or step indicator at the top of the sheet:
  - "Stop 3 of 6 — Grand Bazaar"
  - Filled dots for visited stops, outline for remaining
- Auto-updates as geofencing detects arrivals
- Time remaining: "~2h 30min left"
- **Test:** Advance through stops → progress updates correctly

### Step 4.12 — Final polish

- Smooth animations on all state transitions (layout animations via Reanimated)
- Haptic feedback on card taps and stop arrivals
- Dark mode support: detect system theme, adjust map style (`MapboxGL.StyleURL.Dark`) and card colors
- App icon and splash screen
- Performance audit: no unnecessary re-renders (React DevTools profiler)
- Memory audit: no leaked subscriptions or watchers

### Step 4.13 — Phase 4 checkpoint

- **Full verification:**
  - [ ] App fetches live itinerary from Developer A's API
  - [ ] Loading, error, retry, and pull-to-refresh all work
  - [ ] User location tracked, blue dot moves
  - [ ] Geofencing detects arrival at stops, auto-advances
  - [ ] Real-time crowd level updates reflected in UI
  - [ ] User preferences form sends to API, different itinerary returned
  - [ ] Offline cache loads when no network
  - [ ] Navigation progress shown
  - [ ] Dark mode works
  - [ ] No performance issues
- **Commit:** `git commit -m "Phase 4: Live backend integration with geofencing, real-time updates, and offline support"`
- **Update README roadmap:** Phase 4 ✅

---

## Summary

| Phase | Steps | What You Get |
|-------|-------|-------------|
| **0 — Init** | 0.1 → 0.8 | Compilable RN TypeScript app with all deps |
| **1 — Map** | 1.1 → 1.6 | Full-screen Mapbox map, Paris, blue dot |
| **2 — Split UI** | 2.1 → 2.11 | 60/40 layout, bottom sheet, styled cards, map↔list sync |
| **3 — Dummy Data** | 3.1 → 3.13 | Markers, polylines, full mock itinerary rendered |
| **4 — Live Backend** | 4.1 → 4.13 | API connected, geofencing, real-time, offline, preferences |

**Total steps: 42**

Each step is independently testable. Each phase ends with a working, committable milestone.

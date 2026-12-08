# Open Issues & Pending Items

This list tracks temporary MVP approximations and unresolved items to be finalized in later iterations.

## 1. Geographic Coordinates & Map Data (Temporary Mock Data)
- **Status:** Open (MVP placeholder implemented in `src/data/mock/campusMapData.ts`)
- **Details:**
  - `HUB-A`, `HUB-B`, and `HUB-C` currently use approximate VNU-HCM Urban Area coordinates (HCMUT CS2 / Dormitory Zone A, UIT / Academic Core, and VNU-HCM Metro Station) defined in `HUB_MAP_LOCATIONS`, rather than being stored directly on `MobilityHub` in `src/types/domain.ts` or fetched from a backend API.
  - Individual vehicle positions are currently derived via deterministic offsets around their assigned `currentHubId`, and `in_use` vehicles (`currentHubId === null`, e.g., `EV-02`) use a fixed fallback campus coordinate instead of live GPS telemetry.
  - Charging stations are currently co-located with Mobility Hubs; if standalone charging stations are introduced later, they will need their own coordinate schema.
- **Next steps:** Confirm exact VNU-HCM Hub GPS coordinates with the team, add optional `coordinates?: { lat: number; lng: number }` fields to `MobilityHub` and `Vehicle` in `src/types/domain.ts`, and wire live/simulated telemetry updates.

## 2. VNU-HCM Campus Road Network Graph & A* Routing
- **Status:** Open (MVP graph implemented in `src/data/mock/campusMapData.ts` and `src/utils/astar.ts`)
- **Details:**
  - The current road graph (`VNU_HCM_CAMPUS_GRAPH`) models 14 key VNU-HCM campus junctions/landmarks and 22 undirected road segments using Haversine distance as edge weight `g(n)` and heuristic `h(n)`.
  - Edge cases and exception cases are intentionally deferred for MVP (e.g., one-way roads, blocked/under-construction paths, disconnected graph components, out-of-bounds GPS positions far outside VNU-HCM, and battery-range constraints).
  - Arbitrary starting points currently connect via a straight-line walk-in segment to the nearest graph node instead of snapping onto the nearest point along a road edge.
- **Next steps:** Refine road nodes/edges against actual VNU-HCM OpenStreetMap road geometry, add edge-snapping if needed, and handle exception cases (disconnected routes, offline destination hub warnings, out-of-campus GPS).

## 3. Vehicle Image Assets
- **Status:** Implemented for MVP (`EV-01`–`EV-05` in `src/assets/vehicles/`)
- **Details:**
  - Static images are bundled locally for the 5 seeded vehicles with a deterministic fallback for newly added vehicle IDs.
- **Next steps:** When dynamic vehicle creation or backend storage is added, store `imageUrl` on the `Vehicle` entity.

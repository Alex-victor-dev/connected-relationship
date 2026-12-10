<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Application architecture
- Keep public authentication/invitation routes at top level and private views under the managed `_authenticated` gate, so session checks remain consistent.
- Use the generated typed browser database client with RLS; transactional relationship and invitation changes use restricted PostgreSQL RPCs, so membership cannot be written directly.
- Share relationship queries and pure score calculations through focused services and reusable views, so every page reads real persisted data.
- Preserve evaluation rows as append-only history and generate regression events in database triggers, so UI updates cannot erase honest feedback.
- Keep body-region configuration and privacy-aware analytics in a pure module over existing relationship data; never duplicate scores or fetch hidden partner rows for the visualization.
- Use validated area search parameters for evaluation deep links and the existing RecordForm for recovery actions, so visual analytics reuse operational workflows.
- Render decorative body artwork beneath accessible SVG hotspots, keeping illustration assets independent of member identity and all score values derived from the existing privacy-aware map service.
- Run the couple surprise exchange through restricted RPCs (`surprise_exchange_action`/`surprise_exchange_state`) and a private photo bucket whose partner reads depend on revealed slots, so neither partner can peek before both open.
- Import gifts from the old Robôs da Surpresa app only through its public share page parsed server-side (`legacy-import`), with host-allowlisted photo downloads re-uploaded under the user's RLS session, so no foreign credentials are used.
- Robot nicknames, skins and accessories live in `surprise_robot_styles` (per owner and colour slot, readable by both partners) and resolve through `resolveStyle`, so gifts stay secret while looks are shared.
- Gift reactions live on `surprise_gifts.reaction` and reach the partner only via `surprise_exchange_state` after opening, resolved through `resolveReaction`, so the reveal animation stays secret until then.
- Couple mini-avatars live in `couple_avatars` (one row per member and relationship, both partners read, only the owner writes) and resolve through `resolveLook`, so the future virtual room reuses one look per person.
- Virtual-room positions live in `couple_room_state` and use the pure spot configuration in `src/lib/room.ts`; elapsed activity describes the last saved position and never implies realtime presence before the live-sync stage.
- Couple room talk, invites and affection touches live in append-only `couple_room_events`; invites are answered only via `respond_room_invite`, which also moves the invitee, so nobody can accept for the partner.
- Couple fridge notes live in `couple_fridge_notes` (members read/delete, author inserts) with looks resolved via `src/lib/fridge.ts`, so notes persist until removed and stay private to the couple.
- Room poses (lying, kissing, spooning) derive from saved positions and existing `touch` events (`spoon` body) in `src/lib/room.ts`; spooning ends when either partner moves, so no extra table is needed.
- Cantinho areas (quarto, varanda) are a pure `area` field on each spot in `src/lib/room.ts`; adding a room means new spots plus widening the spot CHECK constraints, so positions/invites keep one table.
- Couple coins come only from `claim_couple_mission` (server re-checks real activity, once per mission per week) and are spent only via `propose_couple_purchase` + partner-only `answer_couple_purchase`; members can only SELECT the tables, so nobody can mint coins or buy alone. Locked areas are enforced by a trigger on `couple_room_state`.
- Kiss/hug/cuddle gestures (`GESTURES` in `src/lib/room.ts`) temporarily bring both avatars to the receiver's spot in the UI only; saved positions never change.
- Furniture poses (hammock, sofa, watering, open fridge) derive from saved spots in `couple-room.tsx`; movie night is a `touch` event with body `movie[:title]` read by `movieSession` in `src/lib/room.ts`, with a shared countdown and no streaming control, since Netflix offers no sync API.
- Decoration placement lives in `couple_decor_layout` (one row per couple and owned decor, both members move it) with shop x/y as fallback; the pet's wandering moods are client-only and never saved.
- The 3D Cantinho uses plain Three.js (no react-three-fiber) lazy-loaded behind `<ClientOnly>` in `src/components/cantinho-3d.tsx`, with pure helpers in `src/lib/room3d.ts`; the classic 2D room stays the default and the 3D view never writes positions, so it can be dropped without data loss.
- 3D areas are declared in `SCENES_3D` (`src/lib/room3d.ts`: solids, zones, spawn) and gated by `scenesFor` using `LOCKED_AREAS`; the component builds only the active area, so collisions and visuals stay in one place per area.
- 3D live sync (Bloco 05) broadcasts poses on private topic `room3d:<relationship_id>` guarded by realtime.messages policies using `is_member`; poses are never stored, so live movement adds no database writes.
- Cantinho 3D furniture is data-driven: definitions in `src/lib/furniture/catalog.ts`, placed objects as `FurnitureInstance` (stable id, version, scene, transform, level, variant, parentId) from `layout.ts`, structure in `shells.ts`, and solids/zones/anchors derived by `transform.ts`; meshes live in `src/components/cantinho3d/`, so moving or adding furniture never needs hard-coded coordinates.
- 3D modes use refs and raw parent-local placements; `sceneWorld` derives meshes/physics without rebuilding, preventing double transforms. Confirmed offsets save to `couple_room_layout_3d` only via `save_couple_layout_3d` (version check rejects stale saves) and are cached on-device by `local-layout.ts`; inventory stays authoritative, leaving Decorar discards drafts, and partners are notified via a `layout` broadcast. Dev-only `window.__cantinhoEditor.state()/project(id)` provides read-only browser evidence.

- Level scale drives models, physics and anchors.
- Furniture levels live in append-only `couple_furniture_upgrades`, written only by `upgrade_couple_furniture` and subtracted in `couple_balance`, so coins cannot be double-spent; catalog prices must match its SQL.
- Resale: only `propose_couple_resale`/partner `answer_couple_resale`; sold rows keep their debit and add one refund.

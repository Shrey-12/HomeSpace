# HomeSpace

A shared interior design workspace that connects your home's floor plan, editable 3D layouts, and visual inspiration.

HomeSpace helps users turn a blueprint into a verified spatial model, arrange furniture, attach references to specific walls and spaces, and compare design options before committing to interiors.

**Pinterest boards and Instagram reels, posts, and carousels are core inspiration sources.** Users should be able to bring their saved inspiration into the same searchable library and pin useful details to actual locations in their home.

> **Status:** The local blueprint-to-3D workflow works in Chrome. Developer A's spatial contracts and conventions are in place, and the planner prototypes parts of Phases 2–5. Developer B's backend foundation is integrated into the local workspace. The shared release still needs working sign-in, toolbar placement of furniture and 3D objects, processed Pinterest and Instagram imports, and saved links from reference images to objects. See the [phase status](docs/architecture/implementation-phases.md#progress-at-a-glance).

## Product workflow

**Open blueprint → generate a draft → review the detected geometry → arrange furniture → pin inspiration → compare options → record decisions.**

The local planner generates a first draft from raster floor plans so users can start by reviewing the result. The first shared release needs tools to correct walls and openings and save verified revisions. Manual drawing can fill in details the detector misses.

| Workspace | Purpose |
| --- | --- |
| House plan | Edit rooms, walls, doors, windows, and existing services |
| Layout planner | Place furniture, inspect clearances, and switch between 2D and 3D |
| Inspiration library | Search images and video frames by room, style, material, and element |
| Design canvas | Arrange references, add notes, and compare visual directions |
| Review and decisions | Discuss locations, resolve issues, and approve choices |

## What works today

- **Blueprint to 3D.** Open a JPG, PNG, or WebP on localhost. The browser detects likely walls and some window marks, and the Blueprint view overlays detections on the original. A generic draft uses a provisional scale until you enter the measured overall width. PDFs can be opened for reference.
- **Two-floor example and furniture.** The supplied two-panel plan opens as ground and upper floor drafts. In its living-room area, move or rotate the sofa directly in 3D. The floating toolbar switches floors, shows or hides furniture, and opens planning tools.
- **Local planning tools.** Try a sofa-versus-socket clearance check and attach a local photo and note to a wall. The socket is for testing. Draft changes and references reset on reload.
- **Project and private file foundation.** Developer B implemented Auth0 token verification, project membership, PostgreSQL migrations, private signed upload and read links, and a worker that verifies stored uploads. The web project panel calls these routes when configured. Working end-user sign-in and the live private upload flow remain open.
- **Checks run so far.** The workspace build passed. Local Chrome checks covered the original two-floor plan, several public raster examples, furniture movement, and desktop and mobile canvas layout. Targeted checks also used a watermarked plan to reduce false walls and recover window traces.

## Open product work

| Capability | Still to build or verify |
| --- | --- |
| Sign-in and private projects | Configure Auth0 for the environment, finish and verify the end-user sign-in and sign-out experience, and confirm that an authorized user can upload and reopen a file while another account has no access. The client and backend integration code is in place. |
| Toolbar furniture and 3D objects | Add a catalogue to the canvas toolbar. Users should be able to select a sofa, table, or other 3D object, place it in a room, move or resize it, and reopen the saved layout. The current sofa is preloaded. |
| Pinterest and Instagram intake | Accept Pinterest pins and boards and Instagram posts, reels, and carousels through verified access paths. Support saved-item exports and user uploads where provider media is unavailable. Show missing items and partial coverage. |
| Process imported media | Turn accessible images and carousel slides into browsable reference items. Extract distinct views from videos, retain timestamps and source links, and let users review duplicates and organize results. |
| Link images to the model | Attach a processed reference image with a note to a specific placed 3D object, furniture item, wall, or room. Browse the same references by room, style, source, or linked object and reload placements and links together. |

## Planned capabilities

- **Editable house model:** Scale a floor plan, trace irregular rooms, correct openings, and generate matching 2D and 3D views.
- **Furniture and 3D object placement:** Browse the toolbar catalogue, place objects, preview placement, drag, rotate, resize, snap to walls, enter dimensions, and undo changes.
- **Existing-condition mapping:** Record electrical, plumbing, and AC points with source evidence and verification status.
- **Social inspiration imports:** Add Pinterest board/pin links and Instagram reel/post links, import supported account exports, and resolve unavailable media through user-assisted uploads.
- **Reference organization:** Preserve source boards and collections, review distinct video frames and carousel slides, and filter by room, style, material, element, source, and linked 3D object.
- **Contextual annotations:** Attach a reference or a selected detail within it to a room, wall, placed 3D object, or floor position. Show the linked images and notes when the user selects the object.
- **Design alternatives:** Duplicate layouts and compare arrangements without overwriting earlier options.
- **Constraint checks:** Identify overlaps, obstructed openings, access problems, and height conflicts.
- **Shared review:** Invite collaborators, add anchored comments, save checkpoints, and track decisions.

Photorealistic rendering, automatic reconstruction from walkthrough videos, and construction-ready drawings are outside the initial scope. Measurements and site verification remain necessary for final execution.

## Technology stack

| Unit | In use | Responsibility |
| --- | --- | --- |
| Workspace | Node.js, pnpm workspaces, TypeScript | Run the apps, link internal packages, and share type definitions |
| Browser app | React, Vite, CSS, Fontsource Barlow Condensed | Full-screen canvas, floating navigation, tool rail, and local editor state |
| Blueprint processing | Browser Canvas, TypeScript raster scanning, SVG overlays | Read pixels, estimate wall and window geometry, and show the evidence on the source image |
| 3D planner | Three.js, OrbitControls | Build meshes, orbit the model, and move or rotate the sofa |
| Shared contracts and geometry | Zod, TypeScript | Check declared data shapes and share measurements and coordinate conversions |
| API and identity | Fastify, Auth0 | Authenticate requests, check project membership, and manage projects and signed file links |
| Database and queue | PostgreSQL, Drizzle, pg-boss | Store accounts, projects, assets, and jobs and run background verification |
| Private file storage | S3-compatible storage, MinIO in Docker Compose | Store uploaded originals and serve them through temporary signed links |
| Verification | TypeScript build, targeted parser checks, local Chrome checks | Check builds and exercise the blueprint and planner flows |

Provider adapters, distinct video-frame extraction with FFmpeg and Sharp, a persistent inspiration canvas, CI, and a shared deployment are future work.

## System architecture

Local file analysis runs in the browser. A signed-in workspace also sends project operations to the API and uploads files directly to private object storage.

```mermaid
flowchart LR
    User --> Web[React workspace]
    Web -->|Local blueprint pixels| Scan[Raster detector]
    Scan -->|Draft geometry| Model[Three.js planner]
    Web -->|Auth0 access token| API[Fastify API]
    API --> Auth[Auth0 token verification]
    API --> DB[(PostgreSQL)]
    API -->|Signed upload and read links| Web
    Web -->|Signed upload or read| Storage[(Private object storage)]
    DB --> Queue[pg-boss queue and database outbox]
    Queue --> Worker[Upload verification worker]
    Worker --> Storage
    Worker -->|Asset and job status| DB
```

The domain model, saved furniture sequence, and import flows below describe the target shared application. The current worker verifies uploads. Provider discovery and media processing are later milestones.

## Domain model: UML class diagram

This diagram describes domain relationships. Rooms, walls, openings, and existing fixtures are embedded in immutable floor revision documents; they do not each require a database table initially.

```mermaid
classDiagram
    class User {
        +UUID id
    }
    class ExternalIdentity {
        +UUID id
        +string issuer
        +string subject
    }
    class ProjectMembership {
        +UUID projectId
        +UUID userId
        +string role
    }
    class Project {
        +UUID id
        +string name
        +UUID ownerId
    }
    class Floor {
        +UUID id
        +UUID currentRevisionId
        +string name
    }
    class FloorRevision {
        +UUID id
        +int revision
        +JSON geometry
        +UUID authorId
    }
    class Room {
        +UUID id
        +string name
        +string usage
    }
    class Wall {
        +UUID id
        +UUID startVertexId
        +UUID endVertexId
        +int thicknessMm
        +int heightMm
    }
    class Opening {
        +UUID id
        +string type
        +int distanceAlongWallMm
        +int widthMm
        +int heightMm
        +int sillHeightMm
    }
    class ExistingFixture {
        +UUID id
        +string type
        +JSON anchor
        +string verificationStatus
        +UUID evidenceAssetId
    }
    class DesignOption {
        +UUID id
        +UUID floorRevisionId
        +string name
        +string status
    }
    class FurnitureInstance {
        +UUID id
        +string catalogueItemId
        +JSON transform
        +JSON dimensionsMm
        +int version
    }
    class ServiceProposal {
        +UUID id
        +UUID existingFixtureId
        +JSON proposedChange
        +string status
    }
    class MediaAsset {
        +UUID id
        +UUID parentAssetId
        +string storageKey
        +string processingStatus
    }
    class ReferenceItem {
        +UUID id
        +UUID assetId
        +int timestampMs
        +string description
    }
    class ReferencePin {
        +UUID id
        +JSON targetAnchor
        +JSON imageMarkup
        +string adaptationNote
        +string status
    }
    class SourceCollection {
        +UUID id
        +string provider
        +string externalId
        +string title
        +string canonicalUrl
    }
    class SourceItem {
        +UUID id
        +string provider
        +string externalId
        +string canonicalUrl
        +string availability
    }
    class ImportRun {
        +UUID id
        +string status
        +string cursor
        +JSON itemCounts
    }

    User "1" --> "0..*" ExternalIdentity : signs in through
    User "1" --> "0..*" ProjectMembership : has access
    Project "1" --> "0..*" ProjectMembership : grants access
    User "1" --> "0..*" Project : owns
    Project "1" --> "0..*" Floor : contains
    Floor "1" --> "1..*" FloorRevision : versions
    FloorRevision "1" *-- "0..*" Room
    FloorRevision "1" *-- "0..*" Wall
    FloorRevision "1" *-- "0..*" Opening
    FloorRevision "1" *-- "0..*" ExistingFixture
    Wall "1" --> "0..*" Opening : anchors
    FloorRevision "1" --> "0..*" DesignOption : supports
    DesignOption "1" *-- "0..*" FurnitureInstance
    DesignOption "1" *-- "0..*" ServiceProposal
    ServiceProposal "0..*" --> "1" ExistingFixture : proposes change to
    Project "1" --> "0..*" MediaAsset : owns
    Project "1" --> "0..*" ReferenceItem : collects
    ReferenceItem "0..*" --> "0..1" MediaAsset : displays
    DesignOption "1" *-- "0..*" ReferencePin
    ReferencePin "0..*" --> "1" ReferenceItem : uses
    Project "1" --> "0..*" SourceCollection : imports
    Project "1" --> "0..*" SourceItem : tracks
    Project "1" --> "0..*" ImportRun : records
    SourceCollection "0..*" --> "0..*" SourceItem : groups
    SourceItem "0..1" --> "0..*" ReferenceItem : yields
```

Additional planned persistence records include source collection memberships, per-item import results, provider connections, tag assignments, boards and board items, comments, decisions, activity events, and named checkpoints. Derived assets retain their original asset ID for provenance. A source item can yield multiple reference items, such as reel frames or carousel slides. Link-only references may have no local media asset and must be labelled accordingly.

## Spatial and versioning rules

- Store dimensions in **millimetres**. Use `x` and `z` for floor position and `y` for height; convert to metres at the 3D rendering boundary.
- Use a documented floor origin and rotation convention. Screen pixels are view coordinates and must never be saved as building geometry.
- Represent shared walls once. Room boundaries reference stable wall or vertex IDs.
- Anchor wall-mounted points using distance along the wall and mounting height. Calculate their world positions from wall geometry.
- Keep stable IDs for geometry elements across revisions where possible.
- Save building edits as new floor revisions. Existing design options remain attached to their original revision until deliberately migrated.
- Preserve observed fixture locations. Record proposed relocations separately, with their own approval status.
- Mark inferred dimensions and points as unverified, with evidence and uncertainty information.

The planner owns furniture positions and passes them to the Three.js renderer. A future editable plan view should use the same positions.

## Planned furniture save flow

```mermaid
sequenceDiagram
    actor User
    participant Editor as Plan editor
    participant Rules as Shared geometry and constraints
    participant API as API
    participant DB as PostgreSQL

    User->>Editor: Drag selected furniture
    Editor->>Rules: Calculate snapping and local checks
    Rules-->>Editor: Preview transform and issues
    User->>Editor: Release pointer
    Editor->>API: PATCH furniture with expected version
    API->>API: Authorize and validate payload
    API->>Rules: Validate proposed placement
    API->>DB: Update if entity version matches
    alt Version matches
        DB-->>API: Updated entity and version
        API-->>Editor: Saved furniture and validation issues
        Editor-->>User: Saved
    else Another editor changed the item
        DB-->>API: Version mismatch
        API-->>Editor: 409 Conflict and current entity
        Editor-->>User: Preserve local change and request review
    end
```

Pointer movement updates local preview state. Persist the completed operation rather than every drag frame. Reject malformed geometry; report design conflicts as reviewable issues so users can explore unfinished layouts.

## Editing, saving, and collaboration

The local planner exposes **View only** and **Edit furniture**. The planned shared editor expands these into **View**, **Place furniture**, **Move furniture**, **Edit building**, **Edit services**, and **Place reference**. Escape cancels an unfinished action or returns to View mode. Keyboard shortcuts must respect focused text inputs.

| State category | Examples | Owner |
| --- | --- | --- |
| Shared project state | Geometry, furniture, pins, comments | Server |
| Temporary interaction state | Drag preview, hover, active tool | Client |
| Personal view preferences | Camera, filters, visible layers | Local or per-user settings |

The first shared-editing implementation will use optimistic updates and entity versions. Stale writes return `409 Conflict` instead of overwriting another person's work. Geometry saves check the expected floor revision. Temporary local edits remain recoverable after connection failures.

Provide visible **Saving**, **Saved**, **Offline**, and **Conflict** states, undo/redo, and named checkpoints. Later, add live change notifications and presence. Shared editing does not initially require simultaneous live dragging.

## Planned inspiration and media pipeline

**Add source → discover items → acquire available media → extract useful views → review → tag → publish → pin to the house.**

### Supported source experiences

| Input | Intended import experience | Required fallback |
| --- | --- | --- |
| Pinterest board URL, including short links | Resolve the board, discover accessible pins, and preserve board title and pin sources | Import available items; identify missing items and accept exports or uploads |
| Pinterest pin URL | Create a reference with accessible image/video media and source metadata | Keep a labelled link-only item when media cannot be acquired |
| Instagram reel URL | Preserve caption and creator attribution, acquire accessible video, and extract distinct interior views | Ask for a user-provided video when only metadata or an embed is available |
| Instagram post/carousel URL | Preserve post identity, accessible media, and slide ordering | Report partial slide coverage and accept missing images as uploads |
| Account export or saved-item list | Parse supported formats, preview named boards/collections, and let the user choose what to import | Treat exported URLs as sources to resolve; an export may not contain the underlying media |
| Uploaded images and videos | Process user-provided media directly, optionally linked to an existing social source | Keep unsupported files visible with an actionable error |

Direct URL entry belongs in the first-release interface. Full media acquisition depends on the provider's available APIs, account permissions, and content access. A public link or successful embed does not guarantee downloadable media. Support should be verified through an early integration spike, and published capability limits should reflect what has actually been tested.

Use provider-supported APIs and authorization where available. Consumer saved collections and private boards may require exports or user-assisted uploads; do not assume account connection grants access to every saved item. Keep provider connection credentials encrypted and separate from application login. Users should not need to submit social passwords or session cookies.

### Importer architecture

Define a connector contract for URL resolution, capability reporting, paginated item discovery, metadata retrieval, and permitted media acquisition. Each connector reports which operations are available for a particular source. Export-file and direct-upload importers feed the same downstream pipeline.

Separate discovery from media acquisition: knowing that a reel exists is different from having its video available for analysis. Store a durable `SourceItem` before media processing so inaccessible items remain reviewable.

Each import run should record:

- The project, requesting user, source, selected collection, and access method.
- The persisted pagination cursor and per-item progress for resumable imports.
- Counts for discovered, imported, duplicate, link-only, unavailable, failed, and awaiting-action items.
- Provider-reported totals when available, with an explicit unknown-total state otherwise.
- Whether all source pages/slides were traversed, plus any configured limits or interrupted discovery.

Use statuses such as `queued`, `discovering`, `processing`, `awaiting_user_action`, `completed`, `partial`, `failed`, and `cancelled`. Respect provider rate limits and retry guidance. Retries should resume failed work without duplicating successful items.

Within a project, deduplicate source items using provider identity and external ID, with canonical URL fallback. Track source collection membership separately so one pin can belong to multiple imported boards. Use content hashes for identical media and perceptual similarity to suggest near duplicates; preserve provenance when grouping them.

Reimporting a source should add newly discovered items and update availability while preserving local tags, notes, shortlists, and spatial pins. An item disappearing remotely must not silently remove planning work. Store acquired media when permitted and available; remote media URLs can expire.

### Social import flow: UML sequence diagram

```mermaid
sequenceDiagram
    actor User
    participant Web as Import interface
    participant API as API
    participant Worker as Import worker
    participant Source as Provider connector
    participant Library as Project library

    User->>Web: Paste board, reel, or post URL
    Web->>API: Create import with idempotency key
    API-->>Web: Import ID and queued status
    API->>Worker: Enqueue import
    Worker->>Source: Resolve source and discover accessible items
    Source-->>Worker: Metadata, capabilities, and item cursor
    loop Each discovered item
        Worker->>Source: Request available media
        alt Media accessible
            Source-->>Worker: Images or video
            Worker->>Library: Save media and candidate frames or slides
        else Media unavailable
            Worker->>Library: Save link-only item and required action
        end
    end
    Web->>API: Read import progress and results
    API-->>Web: Counts, completeness, and items needing attention
    User->>Web: Review frames or supply missing media
    Web->>API: Confirm selected references
    API->>Library: Publish selections for tagging and pinning
```

### Frame selection and contextual organization

- Preserve original media, source URLs, creator attribution, captions, collection membership, and import timestamps. Extracted frames retain source timestamps and parent asset IDs; carousel slides retain their indices.
- Use scene changes, image quality, and perceptual similarity to suggest distinct frames. A whole-house tour should retain different spaces; a kitchen pan should collapse repetitive views. Avoid fixed frame counts or silent carousel truncation.
- Let users scrub videos, capture additional frames, recover rejected images, and confirm import completeness. Show processing progress and per-item failures.
- Keep each reel/post as a parent group so users can trace a crop or frame back to its original context.
- Suggest room, style, material, and element tags, then let users correct them. Track tag author, confidence, and confirmation status. Provider metadata can be imported immediately; visual tagging requires a separately selected analysis model or service.
- Search and filter by source board/collection, creator, room, style, material, element, and decision status. Semantic search is a later extension.
- Offer reviewed references for wall and room pinning with adaptation notes. Keep manual approval before changing layouts.

Reference pins support room, wall, furniture, and free-position anchors. Image markup uses normalized image coordinates so crops and callouts survive thumbnail resizing. If an anchor is removed or invalidated, flag the pin for review.

## Planned constraint engine

Inputs are a floor revision, design option, furniture definitions, and configurable clearance rules. Each result includes a rule ID, severity, affected objects, explanation, relevant geometry, and the input revision.

Initial rules cover furniture overlap, placement outside usable boundaries, blocked door swings and sliders, circulation gaps, service access, and height clashes. Use rotated footprints and vertical intervals for furniture checks.

Client checks provide immediate feedback; server checks validate committed changes. Results become stale when their inputs change. A layout with no detected issues is not automatically site-verified or construction-approved.

## API outline

The implemented API includes the public `GET /health` endpoint, project creation and listing, project and asset reads, signed uploads, upload confirmation, signed downloads, and job status. See the [backend guide](docs/architecture/backend-foundation.md#project-and-upload-flow) for the exact routes. The table below also includes planned operations for saved layouts and imports.

| Method and route | Purpose |
| --- | --- |
| `POST /projects` | Create a project |
| `GET /projects` and `GET /projects/:projectId` | List memberships and read project metadata |
| `POST /floors/:id/revisions` | Save a building revision |
| `POST /design-options` | Create or duplicate an option |
| `GET /design-options/:id` | Load a layout and its annotations |
| `PATCH /furniture/:id` | Update dimensions or placement |
| `POST /design-options/:id/validate` | Run constraint checks |
| `GET /projects/:projectId/assets` | List a project’s uploaded files |
| `POST /projects/:projectId/assets/upload-url` | Request a signed upload policy |
| `GET /assets/:assetId/download-url` | Request a signed download URL |
| `POST /assets/:assetId/complete` | Confirm the client upload and queue verification |
| `GET /jobs/:jobId` | Read processing progress |
| `POST /projects/:id/imports` | Start a URL, export-file, or uploaded-media import |
| `GET /imports/:id` | Read source coverage, progress, and item results |
| `POST /imports/:id/retry` | Resume retryable or newly resolved items |
| `POST /imports/:id/cancel` | Cancel outstanding work |
| `POST /source-items/:id/media` | Attach user-provided media to an unresolved source |
| `POST /source-collections/:id/refresh` | Reimport without discarding local planning work |
| `GET /projects/:id/references` | Search and filter references |
| `POST /reference-pins` | Attach inspiration to a location |
| `POST /comments` | Add an anchored comment or reply |
| `POST /design-options/:id/checkpoints` | Save a named checkpoint |

Use shared Zod contracts and a consistent error envelope. Authorize every project-scoped operation. Require expected versions for mutable records, make retry-sensitive operations idempotent, and paginate collections.

## Repository structure

```text
apps/
  web/                  # React workspace, image parsing, and Three.js planner
  api/                  # Fastify routes, Auth0 verification, and signed storage links
  worker/               # pg-boss upload verification
packages/
  contracts/            # Shared Zod schemas and API and geometry types
  geometry/             # Shared coordinate and wall calculations
  database/             # Drizzle schema and PostgreSQL migrations
docs/
  architecture/         # Phase plan, spatial contracts, and backend setup
```

## Two-developer ownership

Split ownership by feature area while reviewing shared contracts together. Each milestone should produce an integrated workflow.

| Area | Developer A | Developer B |
| --- | --- | --- |
| Foundation | Web shell, editor state, coordinates | API, auth, database, storage |
| House model | Geometry, tracing, openings | Persistence and geometry revisions |
| Planner | 2D/3D, furniture manipulation | Catalogue and layout APIs |
| Inspiration | Spatial pins, frame review, and annotation interactions | Pinterest/Instagram adapters, imports, library, search, canvas |
| Validation | Geometry and constraint calculations | Server integration and issue persistence |
| Collaboration | Save states and conflict resolution UI | Membership, comments, version checks |
| Delivery | Planner browser workflows | CI, deployment, monitoring, workers |

Agree on coordinate conventions and contracts before parallel implementation. Share sample-home fixtures, use short-lived branches, and review schema and contract changes together. Add migrations through version control and integrate frequently.

### Next work by developer

| Priority | Developer A · Planner and UI | Developer B · Backend and data | Done when |
| --- | --- | --- | --- |
| 1. Sign-in and private uploads | Finish the sign-in, sign-out, upload status, and error states in the app. | Configure Auth0, PostgreSQL, and storage. Verify permissions and worker processing. | One user can sign in, upload, and reopen a blueprint. A second account is denied access. |
| 2. Editable plans and furniture | Let users correct detected walls and openings. Add a toolbar catalogue to place, move, and rotate furniture and other 3D objects. | Add APIs and database records for floor revisions, catalogue items, and placed objects. | A corrected plan and a TV unit placed from the toolbar survive reopening. |
| 3. Pinterest and Instagram imports | Build screens to add sources, review results, tag references, and handle missing items. | Verify which links and exports work. Build import jobs that process images, preserve carousel order, and extract distinct reel frames. | A Pinterest board and Instagram reel produce reviewable references, with any missing media shown. |
| 4. Link references to 3D objects | Let users attach an imported image and note to an object or wall and open it from the model. | Save those links and support filtering by object, room, style, and source. | An image linked to the TV unit can be found from both the model and the library after reopening. |

Developer A can start toolbar placement with sample catalogue items while Developer B configures sign-in and verifies social source access. Agree together on how placed objects and their reference links are identified before connecting the editor to shared saving.

## Implementation roadmap

The phases track shared acceptance gates. Prototype work can advance out of order, and the phase plan records that progress.

| Phase | Where we are | Next gate |
| --- | --- | --- |
| 1. Validate and agree | Developer A's spatial schemas, coordinate conventions, and first-room fixture are in place. Basic project and upload contracts are in use. | Verify Pinterest and Instagram access paths and fallbacks, and finish shared import, pin, and revision contracts. |
| 2. Foundation | Developer B built the API, identity mapping, migrations, private storage flow, and worker. Developer A built the web workspace and wired up the project and file flows. | Configure the local services, verify sign-in and private upload/reopen with two accounts, and add repeatable integration checks. |
| 3. Plan and inspiration | Developer A prototyped image-to-3D drafts and image overlays. Developer B’s upload worker verifies file metadata. | Correct and save a measured floor revision. Build Pinterest and Instagram intake and process images, carousel slides, and distinct reel frames into a reviewable library. |
| 4. Interactive layouts | Developer A prototyped direct 3D sofa drag, rotate, orbit, and furniture visibility. | Add furniture and 3D objects from the toolbar, then place and save multiple items. Verify that reference cards and notes survive reload. |
| 5. Contextual planning | Local wall photos and notes and a test-socket clearance check work in the living-room draft. | Attach processed images and notes to placed objects and walls, organize references by their linked object, and save verified fixtures and clearance results. |
| 6. Shared beta | Planned. | Verify alternatives, comments, conflict handling, and checkpoint recovery with two users. |
| 7. AI inspiration assistance | Planned. | Evaluate suggested tags and distinct frames, and let users correct them. |
| 8. AI drafting and recommendations | A rules-based blueprint draft exists from Phase 3. AI recognition and recommendations remain planned. | Evaluate assisted recognition and reviewable layout ideas against diverse examples. |

See the [detailed phase plan](docs/architecture/implementation-phases.md) for ownership, dependencies, and acceptance criteria.

**First shared planning acceptance scenario.** Open a blueprint and review the generated living-room draft. Correct a door, place two sofas and a TV unit from the toolbar, attach processed reference images to the TV unit and wall, identify a socket conflict, save an alternative layout, and reopen everything.

**Social import acceptance scenario.** Import a Pinterest board and an Instagram house-tour reel through verified access paths. Keep distinct room views, review missing media, tag the references, and pin a detail to the living room. Reimport without duplicates or lost notes. Check a link-only or upload fallback and a partially available carousel.

## Quality, security, and operations

The following checks and release practices are part of the shared beta plan.

- Test geometry transforms, rotated footprints, snapping, opening clearances, and height-sensitive conflicts with Vitest.
- Test authorization, version conflicts, persistence, and job transitions against PostgreSQL.
- Test provider adapters with sanitized recorded fixtures, including pagination, short-link resolution, expired media, authentication failures, rate limits, duplicate retries, and partial carousel results. Keep live provider checks separate from deterministic CI tests.
- Use Playwright for the first acceptance scenario, save/reload behavior, and recovery from failed requests.
- Run type checks, linting, tests, and builds in CI once the application is scaffolded.
- Keep the blueprint preview and project data accessible if the 3D renderer fails. Add error boundaries and actionable error messages.
- Keep media private, use signed URLs, validate uploads, and bound worker execution time and resource usage.
- Validate source URLs and every redirect; block internal-network destinations. Authorize access to imported private content per project and keep provider credentials out of logs and exports.
- Store secrets outside version control. Add structured logs, browser error reporting, job failure reporting, and database backups with restore verification.

## Local development

Use Node.js 22.12 or newer and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173). Choose **Open a blueprint** to open a local JPG, PNG, WebP, or PDF. This does not send the file to the server.

Selecting `1735906155.webp` analyzes both floor drawings and opens the ground floor in **3D planner**. Use the floor selector to see the upper floor or the editable living-room detail. The **Blueprint** tab overlays the wall and window bands recovered from the image. The parser is tailored to this drawing style, uses the printed 19 ft width as its scale, and assumes vertical dimensions. Both floor overviews are draft shells. Furniture editing is limited to the living-room area. Draft edits and references reset on reload.

Other JPG, PNG, and WebP plan drawings can generate a 3D wall draft using the raster wall detector. For those imports, enter the measured overall width to set the scale. Compare the **Blueprint** overlay against the source before relying on the draft. The generic detector handles mostly straight horizontal and vertical walls and can miss doors, windows, or low-contrast lines.


Run `pnpm build` to type-check the workspace and build the web app, API, worker, and their shared dependencies.

The React/Vite shell and local editor state live in `apps/web`. In the prepared living-room detail, the northwest corner is the origin, positive x points right, positive z points down, and positive y points up. The 3D renderer converts millimetres to metres.

See the [Phase 1 spatial contracts](docs/architecture/spatial-contracts.md) for the shared floor and furniture conventions.

The next planner milestone is to correct generated walls and openings and save a validated floor revision. The next shared foundation check is sign-in, private upload, worker verification, and reopening from the project drawer.

### Local sign-in and private uploads

1. In your Auth0 tenant, create a **Single Page Web Application** named HomeSpace. Add `http://localhost:5173` to its **Allowed Callback URLs**, **Allowed Logout URLs**, and **Allowed Web Origins**.
2. In the same tenant, register a custom API using RS256 and set its identifier to `https://api.homespace.local`.
3. Copy `.env.example` to `.env`. Set `AUTH0_DOMAIN` and `AUTH0_CLIENT_ID` to the values from the SPA settings and `AUTH0_AUDIENCE` to the API identifier.

Use the [Auth0 tenant setup guide](docs/architecture/auth0-setup.md) for the dashboard steps and the [backend foundation guide](docs/architecture/backend-foundation.md) for token and membership rules. With Docker Desktop running, start the data services and API.

```sh
docker compose up -d --wait
pnpm db:migrate
pnpm dev:api
```

Run `pnpm dev:worker` and `pnpm dev` in separate terminals. The browser signs in via Auth0 and uses the local API to list projects and request private file uploads. The local worker verifies uploaded files. Open an available image from the Projects drawer to use it as the planner source. Local draft edits still reset on reload. The last live verification attempt lacked an Auth0 app, and Docker did not pull the local MinIO image in that environment. The browser-only planner runs independently of those services.

## Code walkthrough

HomeSpace takes a blueprint image, finds likely walls, and builds a 3D draft that you can inspect. The browser can do this for a local file without signing in. Auth0 and the backend are used for shared project files.

| Step | Where to start | What the code does |
| --- | --- | --- |
| Open a file | [Workspace navigation](apps/web/src/WorkspaceNav.tsx), [workspace state](apps/web/src/useBlueprintWorkspace.ts) | The navigation sends the selected file to a React hook, a function that keeps data across screen updates. The hook makes a temporary browser link for the preview, cancels old work when another file is opened, and launches the scan. |
| Read the image | [Blueprint extraction](apps/web/src/blueprint-extraction.ts), [raster line scanning](apps/web/src/raster-lines.ts) | The browser decodes the image into pixels. Shared scanning code looks for neighboring rows or columns with matching marks. The original two-panel plan has a more detailed detector. Other plans use the [generic wall detector](apps/web/src/generic-floor-plan.ts). |
| Turn detections into a plan | [Panel conversion](apps/web/src/blueprint-panels.ts), [source preview](apps/web/src/BlueprintPreview.tsx) | The panel conversion turns wall bands into millimetres and keeps the original pixel coordinates. The preview uses those pixel coordinates to draw lines over the upload, so you can compare the model with its source. |
| Check the data and calculate positions | [Shared contracts](packages/contracts/src/spatial.ts), [geometry math](packages/geometry/src/index.ts), [living-room rules](apps/web/src/living-room-draft.ts) | Zod checks values such as wall heights and opening widths. Geometry functions calculate wall lengths and positions. The living-room rules keep the sofa inside the room and check whether it blocks a test socket. |
| Render and interact in 3D | [Model viewport](apps/web/src/ModelViewport.tsx), [3D controller](apps/web/src/Room3D.tsx), [3D shapes](apps/web/src/room-meshes.ts) | The viewport loads Three.js when needed. The mesh code builds walls, windows, and furniture. The controller moves the camera and converts a pointer movement on the screen into a position on the floor. The [static cutaway](apps/web/src/DraftModel.tsx) is a fallback for the living-room detail when WebGL is unavailable. |
| Edit or set the scale | [Draft planner](apps/web/src/DraftPlanner.tsx), [general blueprint model](apps/web/src/BlueprintOverview.tsx), [canvas tools](apps/web/src/CanvasTools.tsx) | The draft planner holds the sofa position, selected floor, and test socket. General uploads let you set the width. Both use the same model viewport, tool buttons, and floating panels. The [wall selector](apps/web/src/WallSelect.tsx) is used by both the test socket and [reference notes](apps/web/src/WallReferences.tsx). |
| Compose and style the interface | [App entry](apps/web/src/main.tsx), [styles](apps/web/src/styles.css), [HomeSpace mark](apps/web/public/homespace-mark.svg) | The app entry puts the canvas, navigation, and projects drawer together. The wordmark uses a locally served Barlow Condensed font. The same icon appears in the navbar and browser tab. |
| Use shared projects | [Projects panel](apps/web/src/Projects.tsx), [browser API client](apps/web/src/projects-api.ts), [Developer B's backend walkthrough](docs/architecture/devB-foundation-walkthrough.md) | The panel gets an Auth0 access token. The API client uses it to load projects and ask for a temporary private upload link. The Fastify API checks membership, PostgreSQL stores project and file records, and the worker checks that the uploaded file arrived in object storage. |

When adding a feature, start where its responsibility belongs. For example, changing how a window looks in 3D belongs in the mesh code. Changing which image marks count as windows belongs in the detector. Both can use the same window data.

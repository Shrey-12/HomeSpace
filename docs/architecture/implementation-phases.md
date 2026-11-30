# HomeSpace implementation phases

Phases 1–6 describe the gates for the first shared beta. Phases 7–8 cover AI enhancements. Developer A delivered the spatial foundation and prototyped several later interactions while Developer B built the service foundation. The phase numbers describe acceptance dependencies. Local prototypes and service code can progress in parallel.

The product and technical design are documented in the [README](../../README.md).

## Progress at a glance

| Phase | Developer A | Developer B | Gate |
| --- | --- | --- | --- |
| 1. Contracts and access | Spatial schemas, scale and rotation conventions, and a dimensioned living-room example. The user confirmed agreement on shared contracts for development. | Project and upload request schemas. Social access and remaining shared import contracts are open. | Open |
| 2. Foundation | React workspace, shared-package integration, and project, sign-in, and file UI wired to the API. | Auth0 verification and internal identities, membership, the Fastify API, PostgreSQL migrations, signed private file operations, and an upload worker. | Code integrated locally. Working end-user sign-in and private upload/reopen are open. |
| 3. Plan and inspiration | Browser-side image-to-geometry prototype, source overlay, width calibration, and two-floor drafts for the supplied example. | Upload verification is available as the foundation for media ingestion. Pinterest and Instagram intake, image processing, distinct reel frames, and carousel review are open. | Open |
| 4. Interactive layouts | Local 3D orbit, zoom, sofa movement and rotation, furniture visibility, and view-only mode. Toolbar placement of furniture and other 3D objects is open. | Catalogue and layout persistence and the reference canvas are planned. | Local prototype |
| 5. Contextual planning | Local wall photos and notes and a height-aware sofa versus test-socket check. Linking images to placed objects in the planner is open. | Persistence of object-to-reference links, evidence-backed fixtures, and server-side constraint results is open. | Local prototype |
| 6–8. Beta and AI | Shared review, recovery, and AI-assisted review are planned. | Collaboration services, provider-backed AI jobs, and release hardening are planned. | Planned |

The local Chrome checks exercised the supplied two-floor plan, multiple public raster examples, and a watermarked plan. They also covered furniture movement and the desktop and mobile canvas. The workspace build passed. The live authenticated project flow remains unverified. The last attempt lacked an Auth0 application and Docker could not pull the MinIO image.

Developer B's backend foundation is recorded in `devB` commits `99822b7` and `e4df65b`. The local integrated workspace includes that backend code plus the frontend and local storage compatibility changes.

## Delivery approach

- Developer A leads geometry, the 2D/3D planner, and spatial interactions.
- Developer B leads the backend, social imports, media processing, and library workflows.
- Both review shared contracts, coordinate conventions, database migrations, and integrated acceptance flows.
- Keep developing the planner and inspiration tracks in parallel. Use shared fixtures and close each integrated gate when its dependencies are ready.
- Keep every phase demonstrable. Include relevant tests, authorization, failure states, and documentation as the feature is built.
- Size provider integration work once representative access and fallback checks establish what each source allows.

## Phase 1 — Validate access and agree on contracts

**Current status.** Developer A's spatial portion is in place. The shared TypeScript and Zod schemas cover points, walls, rooms, openings, and furniture transforms. The coordinate conventions and first living-room example are linked from the [spatial contracts](spatial-contracts.md). The user confirmed agreement on the shared contracts for development. Floor revision envelopes, import records, and reference-pin contracts still need their final shared review.

Public Instagram reels, posts, and carousels and public Pinterest boards and pins are intended inputs. The Claude prototype is evidence that some content was accessible in its browser. HomeSpace still needs to record its own verified metadata, media access, and fallback results.

**Goal:** Resolve the largest integration risks and establish a shared domain model before building dependent features.

**Developer A:** Define coordinates, wall/opening geometry, furniture transforms, and a small dimensioned sample room. Specify editor modes and the first acceptance journey.

**Developer B:** Validate Pinterest board/pin and Instagram reel/post/carousel access paths, supported exports, authentication requirements, and user-upload fallbacks. Draft import and persistence contracts.

**Deliverables:**

- A source-capability matrix recording actual tested access, unsupported cases, and fallback behavior.
- Shared schemas for building geometry, furniture, source items, imports, and reference pins.
- Decisions on authentication, hosting, local services, initial catalogue format, and media storage.
- Sanitized fixtures covering a room, board, reel, carousel, duplicates, and unavailable media.
- A prioritized issue backlog divided between both developers.

**Completion gate:** Both developers agree on contracts and can explain the verified path for each source type. API or account restrictions are reflected in scope rather than hidden behind an assumed integration.

## Phase 2 — Build the project foundation

**Gate dependency.** Use the agreed foundation contracts. Access checks for social sources can continue in parallel.

**Current status.** The web workspace and Developer B's service foundation are integrated locally. The [backend guide](backend-foundation.md) describes Auth0 identity mapping, project membership, signed uploads, migration commands, and the verification worker. The browser project panel calls those routes. Working end-user sign-in is open. Configure the Auth0 application and API, verify login, logout and session recovery in the workspace, and run the private project and upload acceptance checks. Repeatable integration checks, CI, and shared environment setup are also open.

**Developer A:** Scaffold the React application, navigation, project shell, editor state, and API client integration.

**Developer B:** Scaffold the API and worker, PostgreSQL migrations, managed authentication, project membership, signed uploads, and job infrastructure.

**Deliverables:**

- pnpm monorepo with shared contracts and a reproducible local setup.
- Sign-in, project creation, authorized project access, and plan uploads.
- Asset records, job status, structured errors, and basic logging.
- CI checks and an initial shared development environment.

**Completion gate:** Both developers can run the application. A user can create a project, upload a plan, sign out, and reopen it. Another unauthorized account cannot access its data or media.

## Phase 3 — Build the plan and inspiration tracks in parallel

**Gate dependency.** Phase 2 for saving and reopening shared work.

**Current status.** Image uploads generate local 3D drafts. The browser can highlight detected wall and opening marks on the source image and accept a measured width for general uploads. The supplied two-panel drawing produces both floors and a more detailed living room. Readable drafts across varied layouts are still a work in progress.

**Developer A: Plan track**

- Extend wall and opening detection and make uncertain geometry easy to review.
- Set floor-plan scale and orientation, and let users correct walls, rooms, doors, sliders, and windows.
- Provide manual drawing for missing geometry and display measured or assumed dimensions.
- Save validated floor revisions and provide basic edit recovery.

**Developer B: Inspiration track**

- Accept Pinterest board and pin URLs and Instagram reel, post, and carousel URLs through the access methods validated in Phase 1.
- Support saved collections or account exports and direct uploads where provider media is unavailable. Keep link-only references visible for review.
- Add durable source records, resumable import jobs, provenance, and partial-result reporting.
- Process images and produce previews. Preserve carousel slide order and select distinct room or detail views from reels and videos, keeping source and timestamps.
- Provide review, duplicate handling, manual room/style/element tags, filters, and search.

**Completion gate:** A corrected room and reviewed references survive save/reload. Imports expose missing media and collection completeness. Reimporting a source does not duplicate successful items or erase user notes. No AI service is required for these workflows.

## Phase 4 — Add interactive layouts and the reference canvas

**Depends on:** Phase 3 for the corresponding track; integrate both tracks before completion.

**Current status.** The 3D-first canvas supports floor selection, orbit, zoom, direct sofa dragging, on-object rotation, and view-only mode. The source blueprint and its detection overlay remain available as a comparison view. The test sofa is preloaded. Adding furniture and other 3D objects from the toolbar, sizing, snapping, undo, and saving are open.

**Developer A:** Add a toolbar catalogue for furniture and other 3D objects. Support choosing an item, previewing placement in a room, selecting it after placement, resizing, numeric fields, snapping, and undo/redo. Any future editable plan view should use the same geometry and furniture positions.

**Developer B:** Build catalogue/layout persistence and the reference canvas, including draggable cards, groups, notes, filters, and saved board positions.

**Deliverables:**

- Toolbar catalogue items create dimensioned furniture or 3D object instances the user can select and move.
- One spatial model drives placement across 3D views and any future editable plan view.
- Explicit View and Move modes, Escape to cancel, and keyboard movement.
- Independent visibility controls for furniture, dimensions, and annotations.
- Visible save status and recoverable errors.
- A canvas for arranging inspiration without altering architectural geometry.

**Completion gate:** Add two sofas and a TV unit from the toolbar, move and rotate them, switch views, then reload. Positions remain consistent. Rearranged reference cards and notes are also restored. The source blueprint and project files remain accessible if WebGL is unavailable.

## Phase 5 — Connect inspiration to the actual house

**Depends on:** Phase 4.

**Current status.** The living-room prototype can associate an in-memory photo and note with a wall and flag a sofa blocking a configurable test socket. Linking processed reference images to particular placed objects is open, as are real fixture positions, video evidence, persistent anchors, and broader validation.

**Developer A:** Build wall/room/furniture anchors, image callouts, electrical-point editing, clearance visualization, and deterministic geometry checks.

**Developer B:** Persist anchors and fixture evidence, integrate server validation, store service-change proposals, and expose issue status in the project API.

**Deliverables:**

- Pin a processed reference or selected image detail to a placed 3D object, furniture item, wall, room, or floor position.
- On selecting an object, show its images and notes. Let the library filter by linked object, room, style, element, and source so users can organize and find the same items from either view.
- Record what to borrow from the reference and how it should be adapted.
- Add electrical and other existing fixtures with heights, source evidence, and verification state.
- Detect rotated furniture overlap, blocked openings, service obstruction, circulation gaps, and height conflicts.
- Keep observed fixtures separate from proposed relocations.
- Flag deleted or invalidated anchors for review.

**Completion gate:** Process a reference image, place a TV unit from the toolbar, and attach the picture and note to the unit. Find the picture by filtering the library for that object and by selecting the object in the planner. Reopen and verify both links persist, then explain a socket conflict using the fixture evidence. Moving a fixture is recorded as a proposal. Correcting geometry either preserves valid pins or explicitly requests anchor review.

## Phase 6 — Release a shared planning beta

**Depends on:** Phase 5.

**Developer A:** Build design-option comparison, review panels, conflict-resolution UI, checkpoint recovery, and export interactions.

**Developer B:** Add comments, roles, entity-version checks, checkpoints, export APIs, backup/restore procedures, monitoring, and deployment configuration.

**Deliverables:**

- Duplicate layouts, compare alternatives, and record selected decisions.
- Anchored comment threads with clear author and location context.
- Concurrent-edit detection without silent overwrites; recoverable unsaved work.
- Named checkpoints and portable project-data exports.
- CI coverage of critical journeys, private-media access, failure recovery, and tested database restoration.

**Completion gate:** Two users review the same project, create alternatives, encounter and resolve a stale edit, and restore a checkpoint. The complete living-room and social-import acceptance scenarios in the README pass in the shared environment.

**Release boundary:** This is the first usable shared product. AI phases are optional enhancements and do not block this release. Live presence and simultaneous dragging remain later improvements unless beta feedback makes them necessary.

## Phase 7 — Add AI assistance for inspiration

**Depends on:** Phase 6, a reviewed evaluation set, and an explicit model/provider and budget decision.

**Developer A:** Build suggestion review, correction, confidence/provenance displays, and manual fallbacks.

**Developer B:** Add model adapters and queued analysis for room/style/material/element suggestions and more useful semantic video-frame selection. Track job cost, latency, and failures.

**Deliverables:**

- Suggested tags and frame selections remain separate from user-confirmed decisions.
- Evaluate against representative interiors, house tours, single-room pans, and distracting frames.
- Cache results, set processing limits, and retry safely without duplicate billing where supported.
- Define which project media may be sent to the chosen service and expose this setting.

**Completion gate:** Agree on evaluation targets before enabling the feature, then meet them on held-out samples. Users can correct suggestions, inspect their source, and continue manually if the model is unavailable.

## Phase 8 — Add AI blueprint drafting and design recommendations

**Depends on:** Phase 6 for the reliable editor and validation engine; reference-based recommendations also use the reviewed analysis from phase 7. Geometry recognition can be investigated separately.

**Current status.** The Phase 3 prototype already produces a rules-based draft from some blueprint images. Phase 8 covers model-assisted recognition and design recommendations.

**Developer A:** Extend review and correction tools for proposed walls, rooms, openings, and scale assumptions.

**Developer B:** Add recognition and recommendation jobs that return typed drafts, reference evidence, assumptions, and suggested design alternatives.

**Deliverables:**

- Convert recognized geometry into the existing editable spatial model.
- Require user verification of dimensions and ambiguous openings.
- Recommend references for specific spaces using the room brief, dimensions, styles, and storage needs.
- Save accepted recommendations as new design options; run existing deterministic checks.
- Evaluate blueprint accuracy and recommendation usefulness separately.

**Completion gate:** A user can correct an automatically drafted room and inspect why an idea was proposed. Suggestions preserve the original plan and existing conditions, and no unreviewed recommendation becomes an approved design.

## Later backlog

Consider live presence, richer semantic search, detailed materials/lighting, and photorealistic presentation after beta feedback. Construction-ready drawings and accurate reconstruction from ordinary walkthrough videos require separate scope and validation.

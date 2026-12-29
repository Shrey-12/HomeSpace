# HomeSpace

Explore a floor plan in 3D and collect design ideas for the home you’re planning. Try a blueprint in your browser, or sign in to save files and build a moodboard for each project.

## How a project works

```mermaid
flowchart TD
    P[Project] --> A[Planner]
    P --> B[Moodboard]
    A --> C[Open a floor plan image] --> D[Explore the 3D draft]
    B --> E[Import Pinterest or Instagram links] --> F[Link ideas to furniture]
    F --> G[See matching ideas in the planner]
    B --> H[Share a view-only board]
```

- **Planner** — Open a JPG, PNG or WebP floor plan. Compare the detected walls with the original, set the scale where available, and change **Wall view** to see inside. You can also save and open PDFs.
- **Moodboard** — Upload a JSON, HTML, CSV or TXT export containing Pinterest board, Pin or Instagram post links. Select a card’s title to link it to an item. For example, link a Pin to **Sofa**, then select **Sofa** in the planner catalogue to see it.
- **Sharing** — Owners can share one project’s moodboard for 7 or 30 days and revoke the link early. Anyone with the link can see that board, including new ideas added while the link is active.

**What gets saved?** Signed-in projects keep uploaded files, moodboard cards and furniture links. The browser rebuilds the 3D draft from the image. Scale and furniture edits reset on reload. Furniture placement currently supports the sofa in the prepared living-room layout.

## Run locally

Use Node.js 22.12+ and pnpm 10.30.0. Run commands from the repository root.

### Preview a floor plan

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:5173](http://localhost:5173) and select **Try your floor plan**. The browser processes the image locally. A clear top-down drawing with straight, high-contrast walls works best.

### Enable sign-in, projects and uploads

1. Install dependencies as above and start Docker.
2. If you’re setting up a new checkout, copy [`.env.example`](.env.example) to `.env`. Check the Auth0 domain, SPA client ID and API audience against the [Auth0 setup guide](docs/architecture/auth0-setup.md). Use `http://localhost:5173` for the callback, logout URL and web origin.
3. Start PostgreSQL and MinIO, then apply the database migrations.

```sh
docker compose up -d --wait
pnpm db:migrate
```

4. Run each command in a separate terminal. Restart the web server if you changed `.env`.

| Command | What it runs |
| --- | --- |
| `pnpm dev:api` | Fastify API on port 3001 |
| `pnpm dev:worker` | Background worker that verifies uploads |
| `pnpm dev` | Web app on port 5173 |

Sign in, create a project and choose a blueprint. Click **Save to project**. Once verification finishes, you can reopen it from **Project files**.

## How it fits together

```mermaid
flowchart LR
    Web[React + Three.js] -->|Sign in| Auth[Auth0]
    Web -->|Access token| API[Fastify API]
    API -->|Projects, permissions and jobs| DB[(PostgreSQL)]
    API -->|Signed file links| Web
    Web -->|Upload or download| Files[(MinIO / S3)]
    Worker[Verification worker] -->|Check file| Files
    Worker <-->|Jobs and upload status| DB
```

Start in [the web app](apps/web/src) for the UI and 3D planner, [the API](apps/api/src/app.ts) for project access and sharing, or [the worker](apps/worker/src) for upload verification. The [database schema](packages/database/src/schema.ts) and [spatial conventions](docs/architecture/spatial-contracts.md) describe how data and measurements are represented.

Run `pnpm build` to type-check and build the workspace.

## Roadmap

- [ ] Correct detected walls, doors and windows directly on the floor plan.
- [ ] Save layout revisions and compare two furniture arrangements side by side.
- [ ] Place, rotate and resize more catalogue items in any room.
- [ ] Select an object in 3D to see ideas linked to that specific piece.
- [ ] Detect floor plans in PDFs and improve angled wall detection.
- [ ] Add automated checks for sign-in, uploads and project isolation to CI.

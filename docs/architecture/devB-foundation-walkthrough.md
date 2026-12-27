# Developer B foundation walkthrough

This guide explains the backend foundation developed on `devB`, what each part does, how the pieces work together, and what is still needed before the foundation is complete.

## Branch and commits

The backend foundation was merged into `main` in pull request #1. This guide describes that backend slice and its handoff to the planner.

- `99822b7` — Build backend foundation and Auth0 identity mapping.
- `e4df65b` — Resolve API type error and lock workspace dependencies.

## What the foundation does

HomeSpace currently has a backend foundation for creating projects and storing private house-plan files. The API authenticates users through Auth0, checks project membership, issues short-lived storage forms, and tracks upload-verification jobs. A worker verifies the uploaded object before the API makes it available for reading.

The React app and sign-in screen are not part of this code yet. Developer A will integrate the Auth0 React experience and call these API endpoints.

## Request flow

### 1. Sign-in and internal identity

Auth0 handles sign-in. The web app will request an access token for the HomeSpace API and send it as a bearer token. The API checks:

- The token signature against Auth0's public signing keys.
- The Auth0 issuer and HomeSpace API audience.
- The token's authorized-party (`azp`) claim against the configured SPA client ID.

On the user's first valid API request, HomeSpace creates an internal UUID in `users` and links the Auth0 `(issuer, subject)` pair to it in `external_identities`. Project owners, memberships, and upload authors refer to this internal UUID rather than Auth0's ID. The code does not merge accounts by email.

### 2. Project access

`POST /projects` creates a project and its owner's membership in one database transaction. `GET /projects` lists projects the caller belongs to, and `GET /projects/:projectId` reads a specific project. Read requests require any membership; upload changes require an `owner` or `editor` role. Unauthorized project lookups return `404` so the API does not reveal whether another user's project exists.

Project and asset lists use cursor pagination. The default page size is 50, with a maximum of 100.

### 3. House-plan upload

1. The client calls `POST /projects/:projectId/assets/upload-url` with the filename, content type, and exact size.
2. The API creates a pending asset row and returns a short-lived signed S3-compatible form policy. The policy restricts the size and content type.
3. The client sends the returned fields and file directly to private object storage.
4. The client calls `POST /assets/:assetId/complete`. The API marks the asset as processing and inserts a job row in the same transaction.
5. The worker publishes queued database jobs to pg-boss. It checks the object's stored size and content type, then marks the asset and job as available/completed or failed.
6. The client polls `GET /jobs/:jobId`. Once the asset is available, it can request a short-lived read link with `GET /assets/:assetId/download-url`.

The database job row acts as an outbox: a job is committed before it is sent to pg-boss. That avoids losing work if the queue is temporarily unavailable. The worker retries transient storage errors through pg-boss.

## Files by area

### Workspace and local services

- `package.json` — Root workspace commands for typechecking, building, database migrations, and running the API or worker.
- `pnpm-workspace.yaml` — Declares `apps/*` and `packages/*` as workspace packages.
- `pnpm-lock.yaml` — Locks exact dependency resolutions for repeatable installs.
- `tsconfig.base.json` — Shared strict TypeScript configuration.
- `.gitignore` — Excludes local environment files, installed dependencies, and build output.
- `.env.example` — Local database, Auth0, S3-compatible storage, and API settings. The Auth0 domain, SPA client ID, and API audience are the current provisioned public values; local infrastructure credentials are for development only.
- `docker-compose.yml` — Starts PostgreSQL and MinIO for local development.

### API (`apps/api`)

- `package.json` — API runtime dependencies and `dev`, `build`, and `typecheck` scripts.
- `tsconfig.json` — API TypeScript compiler settings.
- `src/main.ts` — Connects PostgreSQL and object storage, starts Fastify, and closes resources on shutdown.
- `src/app.ts` — API routes, membership authorization, user provisioning, pagination, and consistent error responses.
- `src/auth.ts` — Auth0 JWT verification and creation of the authenticated request principal.
- `src/config.ts` — Reads and validates API environment variables.
- `src/errors.ts` — Typed HTTP errors used by routes and the error handler.
- `src/storage.ts` — Creates the private bucket, configures browser CORS, and creates signed upload and download requests.

### Worker (`apps/worker`)

- `package.json` — Worker dependencies and scripts.
- `tsconfig.json` — Worker TypeScript compiler settings.
- `src/main.ts` — Polls the database outbox, publishes jobs to pg-boss, verifies uploaded object metadata, and updates job and asset status.

### Shared contracts (`packages/contracts`)

- `package.json` — Package metadata and Zod dependency.
- `tsconfig.json` — Shared-contract compiler settings.
- `src/index.ts` — Zod schemas for project creation, upload requests, pagination, and API errors.

### Database (`packages/database`)

- `package.json` — Drizzle, PostgreSQL, and migration dependencies and scripts.
- `tsconfig.json` — Database package compiler settings.
- `drizzle.config.ts` — Points Drizzle Kit to the schema, migrations folder, and database URL.
- `src/index.ts` — Creates the PostgreSQL pool and typed Drizzle connection.
- `src/schema.ts` — Defines `users`, `external_identities`, `projects`, `project_memberships`, `assets`, and `jobs`.
- `migrations/0001_foundation.sql` — Creates the original project, membership, asset, and job tables.
- `migrations/0002_internal_user_identities.sql` — Adds internal users, links external identities, and migrates prior owner/member/uploader IDs to internal UUIDs.
- `migrations/meta/_journal.json` — Tells Drizzle Kit which migrations to apply and in what order.

### Documentation

- `README.md` — Updates the project status, domain model, API outline, and local setup.
- `docs/architecture/implementation-phases.md` — Tracks phase progress and makes clear that Phase 2 is not complete yet.
- `docs/architecture/backend-foundation.md` — Documents the Auth0 settings, user mapping, authorization rules, and upload/job sequence.
- `docs/architecture/auth0-setup.md` — Gives the Auth0 Dashboard steps for the SPA, API, local callbacks, and optional Google login.
- `docs/architecture/devB-foundation-walkthrough.md` — This file.

## Local checks and manual smoke test

Install dependencies from the repository root:

```sh
pnpm install --frozen-lockfile
```

Run the compiler checks and builds:

```sh
pnpm typecheck
pnpm build
```

Create `.env` from `.env.example`, fill in the Auth0 domain, API audience, and SPA client ID, then start PostgreSQL and MinIO and apply migrations:

```sh
docker compose up -d
pnpm db:migrate
```

Run these in separate terminals:

```sh
pnpm dev:api
```

```sh
pnpm dev:worker
```

Check the public health route:

```sh
curl -i http://localhost:3001/health
```

For authenticated calls, obtain an **access token for the HomeSpace API audience** from the configured Auth0 SPA. Do not use an ID token. In Postman, use OAuth 2.0 Authorization Code with PKCE; add Postman's callback URL to the Auth0 SPA's allowed callback URLs.

Then verify the flow:

1. `POST /projects` with `{"name":"Test home"}` and save the returned project ID.
2. `GET /projects` and `GET /projects/:projectId` to confirm project creation and access.
3. Request an upload form, submit all returned form fields and the file directly to the returned storage URL, then call `POST /assets/:assetId/complete`.
4. Poll `GET /jobs/:jobId` until it reports `completed`; list the asset and request its download URL.
5. Confirm that an unauthenticated call returns `401`, and that a second Auth0 user without project membership cannot read the project.

## Current limits

- The React app and Auth0 SPA/API are now in place. Sign-in still needs end-to-end verification after confirming the username-password database connection is enabled and local services are running.
- The worker verifies file metadata only; it does not parse plans, extract media, or scan file contents.
- The local setup passed migrations, signed upload, worker processing, download and nonmember access checks with two temporary test identities. The Auth0 redirect worked. Browser sign-in, sign-out and reopening with real accounts still need verification. There are no automated tests or CI workflow yet.
- Hosting and deployment settings remain undecided.

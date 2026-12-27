# Backend foundation

Developer B implemented the project and private upload foundation on `devB` in commits `99822b7` and `e4df65b`. Pull request #1 merged Developer B’s backend foundation into `main`. The integrated workspace includes this code and Developer A's React project panel. The workspace build and a simulated browser upload sequence passed. Live Auth0 sign-in and private file verification still need a configured tenant and running PostgreSQL and MinIO services.

## Runtime pieces

- `apps/api`: Fastify routes, bearer-token verification, project authorization, and signed upload/read URL operations.
- `apps/worker`: pg-boss consumer and database outbox publisher for upload verification.
- `packages/contracts`: shared Zod input and error schemas.
- `packages/database`: Drizzle schema, PostgreSQL connection, and versioned SQL migration.
- PostgreSQL: internal users, external identities, project memberships, upload metadata, and durable job/outbox records.
- S3-compatible storage: private object bucket; local development uses MinIO.

## Authentication and authorization

Auth0 owns sign-in, email verification, account recovery, and browser sessions. The React workspace uses the Auth0 React SDK to sign in and request an access token for the HomeSpace API audience. The API accepts only RS256-signed access tokens with the configured audience, exact Auth0 issuer, and configured SPA client ID (`azp`); it gets signing keys from that tenant's JWKS endpoint. The API does not store passwords, accept ID tokens as API credentials, or depend on Auth0 cookies.

The provisioned Auth0 **Single Page Application** and **API** use the public values in `.env.example`. The API identifier is `AUTH0_AUDIENCE`, the tenant domain without `https://` is `AUTH0_DOMAIN`, and RS256 signing is required. The SPA allows `http://localhost:5173` as its callback, logout URL, and web origin; add deployed URLs when hosting is chosen. The React client uses the same domain, SPA client ID, and API audience; it does not need a client secret. The API checks the SPA client ID against the token's authorized-party (`azp`) claim.

HomeSpace assigns every person an internal UUID in `users`. `external_identities` links the Auth0 `(issuer, subject)` pair to that UUID, and project owners, memberships, and upload records refer to the internal UUID. A valid first API request provisions the internal user. This keeps HomeSpace data independent of Auth0's user IDs and allows multiple external identities to be linked later. Identities are not automatically merged by email; account linking needs an explicit, verified flow.

Every project and asset operation checks project membership. A project creator receives the `owner` role. Read access requires membership; upload mutations require `owner` or `editor`. Membership roles are `owner`, `editor`, and `viewer`; role administration will be added with collaboration features. Unauthorized project lookups return `404` to avoid disclosing project existence.

Required environment variables are `DATABASE_URL`, `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_AUDIENCE`, and `S3_BUCKET`. See `.env.example` for local values and the full configuration list. No development token bypass is included.

## Project and upload flow

1. `POST /projects` creates a project and owner membership in one database transaction.
2. `GET /projects` lists the caller's memberships; `GET /projects/:projectId` reads an authorized project.
3. `POST /projects/:projectId/assets/upload-url` validates the declared type and size, writes a pending asset record, and returns a short-lived signed `POST` policy restricted to the exact declared byte count and content type.
4. The client submits the returned policy fields plus the file in a multipart form directly to private object storage, then calls `POST /assets/:assetId/complete`.
5. The API atomically marks the asset as processing and writes a queued job to PostgreSQL. The worker publishes queued rows to pg-boss and verifies the stored object's content type and byte count.
6. The worker marks the asset available on success or failed on a permanent validation error. `GET /jobs/:jobId` exposes authorized progress; retryable storage errors use pg-boss retries.
7. `GET /projects/:projectId/assets` lists uploads. `GET /assets/:assetId/download-url` returns a short-lived signed `GET` URL after another membership check.

The API accepts JPEG, PNG, WebP, PDF, and MP4. The current Projects drawer accepts JPG, PNG, WebP, and PDF. The default maximum is 100 MiB. Browser CORS for the object bucket is restricted to `WEB_ORIGIN`. The API returns private file access through short-lived signed URLs.

`GET /projects` and `GET /projects/:projectId/assets` accept `limit` (default 50, maximum 100) and an opaque `cursor`; both return `nextCursor` for the next page.

## Local setup

1. Copy `.env.example` to `.env`. It contains the provisioned Auth0 domain, API audience, and SPA client ID; see the [Auth0 tenant setup guide](auth0-setup.md) for the client contract and connection setup.
2. Run `pnpm install --frozen-lockfile` and `docker compose up -d --wait`.
3. Run `pnpm db:migrate`, then `pnpm dev:api` and `pnpm dev:worker` in separate terminals.
4. Run `pnpm dev` and open the Projects drawer at `http://localhost:5173`. The web app sends the bearer access token through Vite’s local API proxy.

On macOS with Podman, start the VM with `podman machine start` if stopped. Use `podman-compose up -d` in place of Docker Compose. Wait for PostgreSQL to report healthy in `podman ps` and for `curl -fsS http://127.0.0.1:9000/minio/health/ready` to succeed before migrating.

The pinned MinIO image runs as UID and GID 65532. If the API gets `AccessDenied` during bucket creation with an existing Podman volume, check that this user can write to the root of the HomeSpace objects volume. For the default project name and rootless Podman VM, the following updates only that directory's ownership. Verify the volume name with `podman volume ls` first.

```sh
podman machine ssh 'dir=$(podman volume inspect home-space_homespace-objects --format "{{.Mountpoint}}") && test -n "$dir" && podman unshare chown 65532:65532 "$dir"'
```

Restart `pnpm dev:api` after correcting permissions. If you change the API port, keep `PORT` in `.env` and Vite's `API_PORT` in sync.

The Compose stack runs PostgreSQL and MinIO on loopback. The API creates the configured bucket on startup. Local MinIO allows the browser origin through its server-level CORS setting. The sample environment sets `S3_CONFIGURE_BUCKET_CORS=false` for that setup. Hosted S3 can use the API’s bucket-level CORS configuration. pg-boss sets up its queue schema when the worker starts. The local MinIO console is available at `http://localhost:9001`.

## Current boundary

The next acceptance check covers Auth0 sign-in, project creation, upload, worker completion, reopening, and verifying that a second account has no access to the private project. The current worker checks the stored content type and byte count. Blueprint analysis runs in the browser. Saved floor geometry and layouts, social imports, media extraction, invitations, role administration, account linking, and CI remain future work.

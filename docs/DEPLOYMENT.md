# How the live demo is deployed

[Leer en español](DEPLOYMENT.es.md)

## Access

| What | Where |
| --- | --- |
| Web app | https://blossom-shop-phi.vercel.app |
| API documentation (Swagger UI) | https://blossom-shop-api.onrender.com/swagger-ui.html |
| API health | https://blossom-shop-api.onrender.com/actuator/health |
| Source code | https://github.com/Zluifer21/blossom-shop |

Demo user: `user@shop.dev` / `User1234!`. You can also register your own account. The administrator password is not published; it is shared privately.

**First visit:** the free API and database sleep when idle, so the first request can take a minute or more. The web app shows a notice and waits.

## Architecture

```mermaid
flowchart LR
    U[Browser] -->|static files| V[Vercel<br/>React app]
    U -->|/api: JSON + JWT + cookie| V
    V -->|forwards /api| R[Render<br/>Spring Boot in Docker]
    R -->|JDBC over TLS| N[(Neon<br/>PostgreSQL)]
    R -->|signed upload| C[Cloudinary<br/>product photos]
    U -->|photos| C
    G[GitHub] -->|push to main| V
    G -->|manual deploy| R
    G -->|push| A[GitHub Actions<br/>tests]
```

| Service | Role | Plan | Deploys |
| --- | --- | --- | --- |
| Neon | PostgreSQL database | Free, Ohio | Schema applied by the API (Flyway) |
| Render | API (`backend/`, Docker) | Free, Ohio | Manual |
| Vercel | Web app (`frontend/`) | Free | Automatic on every push to `main` |
| Cloudinary | Uploaded product photos | Free | No deploy |
| GitHub Actions | Tests, lint and build | Free | On every push and pull request |

The database and the API are in the same region, to keep queries fast.

## Setting it up from scratch

The order matters: each step needs a value from the one before.

### 1. Database: Neon

1. Create a project in the same region the API will use.
2. From the connection details, take the host, database, user and password.
3. The API needs them as a JDBC address, with the user and password apart:
   `DB_URL=jdbc:postgresql://<host>/<database>?sslmode=require`

No SQL has to be run by hand. On startup, Flyway applies the migrations in `backend/src/main/resources/db/migration`: schema, demo catalog, and later changes. Hibernate only validates that the entities match.

### 2. Photo storage: Cloudinary

Create an account and, in **Settings → API Keys**, take the cloud name, API key and API secret. They become one value:

`cloudinary://<api_key>:<api_secret>@<cloud_name>`

Photos are saved as `blossom-shop/products/<id>`, so uploading again replaces the previous one. The database keeps only the address. On startup the API copies a sample photo from Unsplash for each demo product that has none, so a removed one comes back after a restart; `DEMO_PHOTOS=false` turns this off.

### 3. API: Render

1. **New → Web Service**, from the Git repository.
2. Root directory `backend`, runtime **Docker**, same region as the database.
3. Add the environment variables:

| Variable | Value |
| --- | --- |
| `DB_URL` | The JDBC address from step 1 |
| `DB_USERNAME`, `DB_PASSWORD` | From Neon (secret) |
| `JWT_SECRET` | `openssl rand -base64 32` (secret). Must be Base64 of at least 32 bytes |
| `CLOUDINARY_URL` | From step 2 (secret). The value starts with `cloudinary://` |
| `CORS_ALLOWED_ORIGINS` | The web app address from step 4, without a trailing slash |
| `JWT_EXPIRATION`, `REFRESH_EXPIRATION` | Optional. Access token `PT15M`, session `P7D` by default |
| `SEED_USERS` | `true` creates the demo accounts |
| `SEED_ADMIN_PASSWORD` | A generated password (secret) |
| `JAVA_TOOL_OPTIONS` | `-XX:MaxRAMPercentage=75`, so the JVM uses the small instance well |

The image is built by `backend/Dockerfile` in two stages: Maven compiles the jar, then only the jar is copied into a Java 21 runtime that runs as a non-root user. `PORT` is read from the environment.

The service was connected as a public Git repository, so it does **not** redeploy on push: use **Manual Deploy → Deploy latest commit**.

### 4. Web app: Vercel

1. Import the repository and set the root directory to `frontend` (Vite is detected).
2. Put the API address in the `/api` rewrite of `frontend/vercel.json`. The browser only talks to the web app's domain, so the session cookie is first-party. `vercel.json` also builds with `VITE_API_URL` empty, so no variable is needed in Vercel.
3. Deploy, then put the resulting address in `CORS_ALLOWED_ORIGINS` on Render and redeploy the API.

Besides `/api`, `frontend/vercel.json` sends every route except `/assets/` to `index.html`, so reloading `/cart` works and a missing old file returns 404.

## Releasing a change

1. Run the checks: `./mvnw verify` in `backend/`, and `npm run lint && npm test && npm run build` in `frontend/`.
2. Push to `main`. Vercel publishes the web app; GitHub Actions runs the tests.
3. If `backend/` changed, run **Manual Deploy** on Render. New migrations are applied on startup.

GitHub Actions does not block the deployments, so check it before relying on a release. To go back, use **Rollback** on Render or promote an earlier deployment on Vercel. A rollback does not undo database migrations.

## Problems found while deploying

| Symptom | Cause and fix |
| --- | --- |
| The API doesn't start: JWT key too short | A generated hex string is too short once read as Base64. Use `openssl rand -base64 32` |
| The API doesn't start: `Illegal character in scheme name` | `CLOUDINARY_URL` had the variable name pasted inside the value. Keep only `cloudinary://…` |
| "We couldn't reach the server" on first use | The free services were asleep. The web app now waits and retries what is safe to repeat |
| "Failed to fetch dynamically imported module" | A tab open during a deployment asked for old files. The app now reloads itself once |

A failed deployment on Render leaves the previous version running.

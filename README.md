# Shop: full-stack e-commerce (Java + React)

## Try it online

### 👉 https://blossom-shop-phi.vercel.app

| | |
| --- | --- |
| **User** | `user@shop.dev` |
| **Password** | `User1234!` |
| **API docs (Swagger)** | https://blossom-shop-api.onrender.com/swagger-ui.html |

Press **Log in** with that account, or register your own. The first load can take a minute because the free server sleeps when idle; the web app shows a notice and waits.

Administrators also get an **Admin** link to manage products. The admin password of the live demo is shared privately.

*En español: abre el enlace, pulsa **Log in** y entra con esas credenciales, o crea tu cuenta. La primera carga puede tardar un minuto.*

**More:** [deployment guide](docs/DEPLOYMENT.md) · [guía de despliegue](docs/DEPLOYMENT.es.md) · [screenshots](docs/screenshots/README.md)

A small e-commerce app to manage products, users and orders. The API is Spring Boot with PostgreSQL and JWT security; the web app is React with TypeScript.

Users can register, log in, search the catalog by name, category and price, look at a product, fill a cart and place an order, then see their order history. Admins can create, update and delete products, change stock and upload photos, from the web app or the API.

> Answers to the theory questions are in [`docs/THEORY.md`](docs/THEORY.md).

## Stack

**Backend** (`backend/`)
- Java 21, Spring Boot 4.2 (Web MVC, Data JPA, Validation, Security, OAuth2 Resource Server)
- PostgreSQL 16, Flyway migrations, Hibernate 7
- JWT (HS256) access tokens validated by Spring Security's resource server, with rotating refresh tokens in an `HttpOnly` cookie
- springdoc-openapi (Swagger UI)
- JUnit 5, Mockito, MockMvc, Testcontainers, JaCoCo (build fails under 80% line coverage)

**Frontend** (`frontend/`)
- React 19, TypeScript, Vite
- Material UI, React Router
- Context API for auth and cart state (`useReducer` for the cart)
- axios, react-hook-form + zod for forms
- Vitest, React Testing Library, MSW

## Quick start with Docker

Needs Docker with Compose.

```bash
cp .env.example .env
# put a key in .env, for example:
echo "JWT_SECRET=$(openssl rand -base64 32)" >> .env
docker compose up --build
```

| What | URL |
| --- | --- |
| Web app | http://localhost:5173 |
| API | http://localhost:8080/api |
| Swagger UI | http://localhost:8080/swagger-ui.html |

## Run locally without Docker

**1. Database.** PostgreSQL 16 with a database `shop` owned by user `shop` (password `shop`), or only the database from compose:

```bash
docker compose up -d db
```

**2. Backend** (Java 21):

```bash
cd backend
export JWT_SECRET=$(openssl rand -base64 32)
export SEED_USERS=true   # optional: demo accounts
./mvnw spring-boot:run
```

Flyway creates the schema and the catalog on first start. Settings can be changed with environment variables: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION` (default `PT60M`), `CORS_ALLOWED_ORIGINS` (default `http://localhost:5173`), `SEED_USERS` (default `false`). With Docker, set `JWT_EXPIRATION`, `SEED_USERS` and `DB_PORT` (default `5432`) in `.env`.

**3. Frontend** (Node 22):

```bash
cd frontend
cp .env.example .env    # VITE_API_URL=http://localhost:8080
npm install
npm run dev
```

## Demo accounts

Only created when `SEED_USERS=true` (as in `.env.example`), because their passwords are public. Never enable it outside a local demo.

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@shop.dev | Admin123! |
| User | user@shop.dev | User1234! |

Anyone can also register from the web app. Self-registration always creates a regular user.

## API

Full, interactive docs are in Swagger UI. Log in with `POST /api/auth/login`, press **Authorize** and paste the token.

| Method | Path | Access | What it does |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create an account, returns an access token and sets the refresh cookie |
| POST | `/api/auth/login` | Public | Log in, returns an access token and sets the refresh cookie |
| POST | `/api/auth/refresh` | Refresh cookie | New access token, and a new cookie |
| POST | `/api/auth/logout` | Refresh cookie | Revoke the refresh token and clear the cookie |
| GET | `/api/products` | Public | Search: `name`, `categoryId`, `minPrice`, `maxPrice`, `page`, `size` (max 50) |
| GET | `/api/products/{id}` | Public | One product |
| POST | `/api/products` | ADMIN | Create a product |
| PUT | `/api/products/{id}` | ADMIN | Update a product. Send the `version` you read to get 409 instead of overwriting newer changes |
| DELETE | `/api/products/{id}` | ADMIN | Delete a product (409 if it's in an order) |
| PUT | `/api/products/{id}/image` | ADMIN | Upload or replace the photo (multipart `file`: JPEG, PNG or WebP, up to 2 MB) |
| DELETE | `/api/products/{id}/image` | ADMIN | Remove the photo |
| GET | `/api/categories` | Public | List categories |
| POST | `/api/orders` | USER, ADMIN | Create an order with one or more products. With an `Idempotency-Key` header, a retry returns the same order |
| GET | `/api/orders/me` | USER, ADMIN | Order history of the logged-in user, newest first |
| GET | `/api/orders/{id}` | USER, ADMIN | One of the logged-in user's orders (404 for anyone else's) |

Every error is an [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem detail, for example:

```json
{
  "status": 400,
  "title": "Validation failed",
  "detail": "One or more fields are invalid.",
  "errors": { "email": "must be a well-formed email address" }
}
```

Example product body (`type` is `PHYSICAL`, which needs `weightKg`, or `DIGITAL`, which needs `licenseType`):

```json
{ "type": "PHYSICAL", "name": "Desk Lamp", "price": 27.90, "stock": 35, "categoryId": 3, "weightKg": 1.1 }
```

## Product photos

Set `CLOUDINARY_URL` (`cloudinary://api_key:api_secret@cloud_name`, from the Cloudinary dashboard) and uploads go to Cloudinary; the database keeps only the address. Without it they are saved to a local folder (`IMAGES_DIR`, default `uploads`), which is only meant for development.

## Tests

**Backend**

```bash
cd backend
./mvnw verify
```

- 109 tests: service unit tests (Mockito), controller tests with MockMvc (including 401 and 403 cases), a real JWT round trip, and integration tests against PostgreSQL.
- Integration tests use Testcontainers when Docker is running. Without Docker, point them at an empty database with `TEST_DB_URL=jdbc:postgresql://localhost:5432/shop_test` (plus `TEST_DB_USERNAME` and `TEST_DB_PASSWORD`). With neither, they are skipped and the rest still runs.
- Coverage report: `backend/target/site/jacoco/index.html`. Line coverage is about 94% with the integration tests. The build fails under 80%. Only the main class and the `config` package are excluded.

**Frontend**

```bash
cd frontend
npm run lint
npm test
```

39 tests: the cart reducer, the data-loading hook, the wait for a sleeping server, the login form, the product list, the cart and checkout (success, rejection, logout) with the order history, the admin product screen, and the lazy-loaded routes. The API is faked with MSW.

## Design decisions

- **Package by feature.** `auth`, `user`, `product`, `order`, plus `common`, `security` and `config`. Each feature has its controller, service, repository and DTOs, so a reviewer finds everything about orders in one place.
- **Entities never leave the service layer.** Controllers take and return Java records. Mapping is a static `from()` on each response record, which is enough at this size.
- **Two inheritance examples.** `BaseEntity` is a `@MappedSuperclass` for id and timestamps. `Product` is an abstract entity with `PhysicalProduct` (weight) and `DigitalProduct` (license type) in a `SINGLE_TABLE` hierarchy, which is the fastest strategy for reads and polymorphic queries. Since subclass columns can't be `NOT NULL` in one table, the migration adds `CHECK` constraints tied to the discriminator.
- **`OrderItem` as a join entity.** An order has many products through `OrderItem`, which stores the quantity, unit price and product name at purchase time. A plain `@ManyToMany` couldn't hold either, and keeping the price means old orders don't change when a price does.
- **Money and stock are decided on the server.** The order total is computed from database prices with `BigDecimal`. Stock is checked and decreased in the same transaction with the product rows locked (`SELECT ... FOR UPDATE`, in id order to avoid deadlocks), so simultaneous orders queue up and never oversell. `@Version` protects admin edits from overwriting those changes.
- **Idempotent checkout.** The web app sends an `Idempotency-Key` with each order and reuses it when the same cart is retried, so a lost response can't create a second order. The API locks the user's row, looks the key up, and answers 409 if it was used for different items. A unique constraint on `(user_id, idempotency_key)` backs it up.
- **Search with Specifications.** One small `Specification` per filter, combined only for the filters that are present. The name filter escapes `%` and `_`, and the repository loads the category with an `@EntityGraph` to avoid N+1 queries. Open Session in View is turned off.
- **JWT with Spring Security's resource server.** The API signs tokens with `NimbusJwtEncoder` and validates them with `NimbusJwtDecoder` (signature, `exp`, `nbf`, `iss`), so there is no hand-written filter. Roles travel in a `roles` claim mapped to `ROLE_` authorities. The key must decode to at least 256 bits, and the app refuses to start without it.
- **Security details.** Passwords are hashed with BCrypt through Spring's delegating encoder, and capped at 72 characters because bcrypt ignores the rest. Login returns the same message, in about the same time, for an unknown email and a wrong password. Five failed attempts for an email from one address block it for 15 minutes (429). The counter lives in memory, so several instances or a reverse proxy would need a shared store and forwarded client addresses. Registration still answers 409 for a taken email, which does reveal that it exists. Public routes ignore tokens, so an expired one never blocks the catalog. Someone else's order answers 404, not 403. CORS allows only the frontend origin. Stack traces never reach the client.
- **Flyway owns the schema.** Hibernate runs with `ddl-auto=validate`, so a mapping that doesn't match the migrations fails at startup. Demo users are created by code with the app's password encoder, so no password hash lives in SQL.
- **Frontend state.** Context API was enough: `AuthProvider` for the user and token, `CartProvider` with a reducer for the cart. Server data stays in the page that needs it through a small `useAsync` hook with loading, error and retry. Product filters live in the URL, so refresh and back keep them.
- **One API error type in the frontend.** The axios client attaches the token, logs out on a 401, and turns problem details into an `ApiError`, so field errors from the API show under the right input.

## Design patterns

| Pattern | Where | Why |
| --- | --- | --- |
| Layered architecture | controller → service → repository | HTTP, business rules and data access change for different reasons |
| Repository | Spring Data interfaces | Services don't know how data is stored |
| DTO with static factory | request and response records, `from()` | The API contract is separate from the entities |
| Rich domain model | `Order.addItem`, `Product.decreaseStock` | Totals and stock rules live next to the data they protect |
| Specification | `ProductSpecifications` | Search filters combine without a query per combination |
| Dependency injection | constructor injection everywhere | Services are tested with mocks |
| Centralized error handling | `GlobalExceptionHandler` | One error format |
| Provider and reducer | `AuthProvider`, `CartProvider`, `cartReducer` | Shared state with pure, testable transitions |
| Custom hook | `useAsync` | Loading, error and retry written once |
| Interceptor | axios client | Token and error translation in one place |

## Idempotency

`GET`, `PUT` and `DELETE` leave the same state when repeated (a second `DELETE` answers 404, and a `PUT` repeated with an old `version` answers 409). `POST /api/orders` is idempotent when it carries an `Idempotency-Key`. Registering the same email twice answers 409 and creates nothing.

## Challenges and trade-offs

- **Spring Boot 4.** Boot 3.5 lost open-source support in June 2026, so the project uses Boot 4.2. Its modular starters (`spring-boot-starter-webmvc`, separate test starters) and Spring Security 7 changed a few things from the usual Boot 3 examples.
- **Session.** A 15-minute access token (JWT) kept in memory only, plus a refresh token in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie limited to `/api/auth`, so injected scripts can't read it. Refresh tokens are single use and rotated; only their hash is stored, seeing a used one again revokes that whole login, and logout revokes it too. Because the web app and the API are on different domains, Vercel forwards `/api` to the API, which makes the cookie first-party.
- **Deleting products.** A product that is part of an order can't be deleted (409), because order history must keep pointing at it. With more time I'd add an `active` flag and hide products instead.
- **Admin screen.** An ADMIN user gets an Admin link (`/admin/products`) to create, edit and delete products and change their stock. The role check in the web app only hides the screen; the API is what enforces it. Photos can be uploaded there; the seeded products show a stock photo matched by name until they get their own.
- **With more time:** order status changes (paid, cancelled) with stock returned on cancel, paginated order history, and end-to-end tests with Playwright.

## Project structure

```
backend/
  src/main/java/com/luiszapata/shop/
    auth/        register, login, DTOs
    user/        User entity, repository, demo users
    product/     Product hierarchy, Category, search Specifications, CRUD
    order/       Order, OrderItem, order creation and history
    security/    token issuing, JWT properties
    common/      BaseEntity, exceptions, global error handler
    config/      security, JWT, OpenAPI, clock
  src/main/resources/db/migration/   Flyway schema and seed data
frontend/
  src/
    features/    auth, products, cart, orders, admin
    components/  layout, loader, error and empty states, protected route
    providers/   auth and cart contexts, cart reducer
    lib/         API client, types, formatting, useAsync
docs/            theory answers, deployment guide, screenshots
compose.yaml     db, backend and frontend
```

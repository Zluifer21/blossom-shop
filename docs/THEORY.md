# Theory questions

## 1. How would you implement the Repository pattern in this project?

The Repository pattern puts data access behind an interface shaped like a collection of domain objects, so the business code asks for "the orders of this user" without knowing about SQL, connections or the ORM.

In this project each aggregate has one Spring Data repository interface:

- `UserRepository extends JpaRepository<User, Long>` with `findByEmailIgnoreCase` and `existsByEmailIgnoreCase`.
- `ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product>`. The dynamic search is built from small `Specification`s in `ProductSpecifications`, and `findAll(Specification, Pageable)` is overridden with an `@EntityGraph` so the category comes in the same query.
- `OrderRepository` with `findByUserIdOrderByCreatedAtDescIdDesc` and `findByIdAndUserId`, both with an entity graph for items and products. Scoping by user in the query itself is what keeps one user from reading another's orders.
- `CategoryRepository` for the catalog's categories.

Spring Data generates the implementations at startup. Services (`AuthService`, `ProductService`, `OrderService`) depend only on these interfaces, receive them through the constructor, and own the transactions. Controllers never touch a repository.

The benefits show up in the tests: service unit tests mock the repositories with Mockito, and the integration tests run the same repositories against a real PostgreSQL. If one query ever needs hand-written SQL, it can go in a custom fragment (`ProductRepositoryCustom` plus an `Impl` class) without changing the services.

## 2. What are the differences between JPA and Hibernate, and when would you use each?

**JPA** (Jakarta Persistence) is a specification: the annotations (`@Entity`, `@ManyToOne`, `@Inheritance`), the `EntityManager` API, JPQL and the Criteria API. It defines what an ORM must do, but it isn't code you can run by itself.

**Hibernate** is the most widely used implementation of JPA. It does the actual work (SQL generation, dirty checking, caching, lazy loading) and adds features beyond the spec, such as `@CreationTimestamp` and `@UpdateTimestamp`, `@BatchSize`, filters, `@Formula`, natural ids, statistics and a second-level cache.

How I use them:

- **Code against JPA by default.** Entities, repositories and queries use `jakarta.persistence` and Spring Data, which keeps the code portable and familiar to any Java developer.
- **Use Hibernate features on purpose, when they solve a real problem** and the coupling is worth it. In this project that's `@CreationTimestamp` and `@UpdateTimestamp` in `BaseEntity`. Other good cases are batch fetching to fix N+1 queries, or Hibernate statistics while tuning.
- **Spring Data JPA sits on top of both.** It generates repositories from interfaces, and in a Spring Boot app Hibernate is the JPA provider underneath.

## 3. What advantages does React offer compared to other frontend frameworks?

- **Components and hooks.** UI is built from small functions that take props and return markup, and logic is shared through hooks (`useAuth`, `useCart`, `useAsync` here). It's a simple model that scales well.
- **A library, not a full framework.** React handles rendering. Routing, forms and state come from libraries you choose (React Router, react-hook-form, Context or Redux), so the app takes only what it needs.
- **One-way data flow.** State flows down and events flow up, which makes it easy to see why something changed. A reducer like the cart's is a pure function and is easy to test.
- **Ecosystem and hiring.** It has the largest ecosystem of components (Material UI here), tools and answers, and the largest pool of developers, which matters for a team.
- **Reach.** The same knowledge carries to mobile with React Native and to server rendering with frameworks like Next.js.

Compared with others: **Angular** gives more out of the box (DI, routing, forms, HTTP) with stronger conventions, which suits large teams that want one way of doing things, at the cost of more weight and a steeper learning curve. **Vue** is gentler to learn and has a very readable template syntax, with a smaller ecosystem and job market than React.

## 4. How would you organize your time over 2 days to deliver this assignment?

The plan was to have a working, tested backend at the end of day 1, so day 2 could go to the frontend and documentation, with a list of what to cut if time ran short.

**Day 1: backend**
1. Setup: repository, Spring Boot project, PostgreSQL in Docker Compose, configuration (about 45 minutes).
2. Schema with Flyway and the entities, including the `Product` hierarchy and `OrderItem` (about 1 hour 15 minutes).
3. Products: CRUD, search with Specifications, global error handling (about 1 hour).
4. Registration, login and JWT security (about 1 hour 15 minutes).
5. Orders: creation in one transaction, history, ownership rules (about 45 minutes).
6. Tests up to 80% coverage: services, MockMvc controllers, one integration flow (about 1 hour 30 minutes).

**Day 2: frontend and delivery**
1. App shell: routing, API client, auth and cart contexts, shared states (about 1 hour).
2. Login, registration, product list with filters and product detail (about 1 hour).
3. Cart, checkout and order history, with loading, error and empty states everywhere (about 1 hour 15 minutes).
4. Docker for the whole app (about 30 minutes).
5. README, these answers, screenshots and the demo video (about 1 hour 30 minutes).

Each step should end with a checkpoint (for example, "create an order in Swagger and see it in the history") and a commit, so there is always a working version. If time runs short, the order to cut is: frontend tests, the video (screenshots are allowed), Docker for the app, the category table, Flyway, stock locking and pagination. The required features, JWT, the 80% coverage and the documentation were never on that list, since they carry most of the grade.

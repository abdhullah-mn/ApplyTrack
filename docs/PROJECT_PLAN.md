# ApplyTrack Workspace Review and Development Roadmap

## Summary and current status

Read-only inspection was completed before this roadmap was approved. No source files or configuration were changed during that inspection, and no tests, builds, or database migrations were run then.

- **Workspace:** Separate backend and frontend projects. The backend uses Spring Boot 4.1.2, Maven, Java target 21, and PostgreSQL 18. The frontend uses React 18, Vite 6, Tailwind 3, Axios, and React Router 6.
- **Toolchain:** The project declares Java 21, but only JDK 24 is installed and active. System Maven is 3.9.11; the Maven wrapper points to 3.10.0. Node 24.11.0 and npm 11.6.1 are active; the README specifies Node 22. PostgreSQL command-line tools and Docker are available. The PostgreSQL service and pgAdmin installation were not confirmed.
- **Implemented:** Spring health endpoint; Flyway migration for users; registration, login, BCrypt password hashing, JWT authentication, protected GET /api/users/me, validation, JSON security error responses, and a reusable current-user resolver. The React app has registration/login pages, an in-memory access token, a protected dashboard route, and profile display.
- **Verification update:** All six backend tests pass offline with system Maven 3.9.11 on JDK 24, using the in-memory H2 test database. Flyway V1 ran only against that temporary H2 database; PostgreSQL was not started or migrated. The frontend production build passed with the already-installed Node dependencies.
- **Partial or unverified:** Java 21 and the Maven wrapper build remain unverified. The health endpoint returns a static UP and does not report database readiness. The dashboard is an account placeholder. There are no application, notes, or status-history features, no frontend test setup, and no GitHub Actions workflow.
- **Configuration:** application.properties imports local .env files, requires database password and JWT secret values, enables Flyway, and sets Hibernate to validate the schema. A local backend/.env exists and is Git-ignored; its contents were not read.
- **Git state at initial inspection:** main tracked origin/main, with staged changes across 23 tracked paths. backend/pom.xml and the test properties file also had unstaged edits. The initial AuthService.java trailing whitespace was corrected during authentication hardening. Preserve all original staged work.
- **Implementation changes so far:** docs/PROJECT_PLAN.md and auth/CurrentUserService.java are new. AuthController.java, AuthService.java, SecurityConfiguration.java, and BackendApplicationTests.java have further working-tree edits alongside the pre-existing staged changes.
- **Blockers and risks:** JDK 21 is not installed, so the documented toolchain is not currently available. Tests passed under JDK 24 rather than the declared target runtime. The test log also showed Mockito dynamic-agent deprecation warnings and a Flyway warning that installed H2 2.4 is newer than its latest verified H2 version. The existing working tree has substantial uncommitted work that must not be reset or overwritten.

## Proposed architecture

Keep a modular monolith: a React/Vite client calls a Spring REST API; backend code is grouped by feature and separated into controller, service, repository, entity, and DTO layers. Keep JPA entities internal and use request/response DTOs for public APIs.

Use Flyway as the only schema-change mechanism and retain Hibernate schema validation. Applications belong to a user; every application, note, history, and dashboard query must derive ownership from the authenticated principal. Never accept an owner ID from the client.

The workspace already has JWT authentication. Recommended implementation order: Phase 1 foundation checks, Phase 3 authentication verification and hardening, Phase 2 CRUD, then Phases 4, 5, and 6. CRUD will use the existing JWT flow from its first endpoint. Do not add a temporary unsecured or development bypass.

**Assumptions:** Application status defaults to APPLIED; search is case-insensitive over company and job title; list pagination defaults to 20 items and permits sorting only by supported fields; profile editing changes the display name while email remains read-only in v1. The existing in-memory access-token behavior remains for v1, so a browser refresh returns the user to login.

## Six-phase roadmap

### Phase 1 — Project Foundation

**Status:** Partially complete. **Depends on:** None. **Effort:** 4–6 hours.

- [x] Inspect the workspace, existing configuration, and Git state.
- [x] Run the backend tests offline and build the frontend with installed dependencies. Backend: 6 tests passed on JDK 24 against H2; frontend: Vite production build passed.
- [ ] Align the Java 21 runtime/toolchain with the project declaration; use the Maven wrapper consistently. Installing JDK 21 requires separate approval.
- [ ] Check local PostgreSQL configuration and confirm the frontend can reach the existing backend health endpoint.
- **Files:** Review or update backend/pom.xml, backend/src/main/resources/application.properties, .env.example, frontend/.env.example, and README.md. No new database tables.
- **API and UI:** Keep GET /api/health. React/Vite, Tailwind, routing, and Axios scaffolding already exist. Confirm the API URL and CORS origin agree.
- **Concepts and security:** Java release versus runtime, Maven wrapper, environment-based configuration, CORS, and safe handling of local secrets. Do not commit .env files.
- **Verification and done criteria:** Run the agreed backend and frontend build checks in an approved milestone. Confirm the local toolchain, required environment variables, and health endpoint behavior. Do not treat the endpoint as a database-readiness check.
- **Suggested commit:** chore: align local toolchain and setup documentation
- **Risks:** JDK 21 is absent; database availability and credentials have not been tested. The existing Flyway migration runs when the application starts against a configured database.

### Phase 2 — Database and Application CRUD

**Status:** Pending. **Depends on:** Phase 1 and the authentication gate in Phase 3. **Effort:** 18–25 hours.

- [ ] Add the application table, entity, status enum, DTOs, repository, and service.
- [ ] Add authenticated CRUD endpoints and ownership checks.
- [ ] Build the protected applications list and create/edit/delete flows.
- **Files:** Add feature-based backend files under backend/src/main/java/com/applytrack/backend/application/, a versioned migration under backend/src/main/resources/db/migration/, and frontend application pages/components/API calls under frontend/src/.
- **Database:** Add applications with a user foreign key, company, job title, status, and timestamps. Add constraints and indexes needed for user ownership and listing. Do not add unrelated fields without a requirement.
- **API and UI:** Add GET /api/applications with search, status filter, pagination, and supported sorting; POST /api/applications; GET /api/applications/{id}; PUT /api/applications/{id}; and DELETE /api/applications/{id}. Build an applications list and validated create/edit form with loading, empty, and error states.
- **Concepts and security:** JPA relationships, DTO mapping, Bean Validation, repository query scoping, pageable queries, and HTTP status codes. Every operation must scope lookup by the authenticated user; inaccessible records should not disclose another user’s data.
- **Verification and done criteria:** Unit-test service rules and MockMvc-test validation and CRUD behavior. Verify two users cannot read, change, or delete each other’s records. Each successful CRUD flow works in the UI and database schema changes are Flyway-managed.
- **Suggested commits:** feat: add user-owned application CRUD; feat: build applications workspace
- **Risks:** Existing auth has not yet been verified. Do not expose CRUD until the Phase 3 security gate passes.

### Phase 3 — Authentication and Security

**Status:** Complete for the existing authentication and profile endpoints; add application ownership tests with Phase 2. **Depends on:** Phase 1; complete this before Phase 2 exposes CRUD. **Effort:** 6–10 hours.

- [x] Registration, login, password hashing, JWT filtering, protected profile endpoint, and frontend auth routes exist.
- [x] Tests for registration, login, duplicate email, invalid input, protected profile, missing/malformed/expired tokens, and health passed (6 tests total).
- [x] Return JSON responses for Spring Security 401/403 errors; test missing, malformed, and expired bearer tokens.
- [x] Add CurrentUserService and route the protected profile endpoint through it so domain services can resolve the authenticated account.
- **Files:** Review existing files under backend/src/main/java/com/applytrack/backend/auth/, backend/src/main/java/com/applytrack/backend/config/, backend/src/main/java/com/applytrack/backend/common/, and the existing backend tests. Reuse the current frontend auth context and API client rather than recreating them.
- **Database and API:** No new tables required. Keep POST /api/auth/register, POST /api/auth/login, and protected GET /api/users/me.
- **Concepts and security:** Stateless bearer authentication, password hashing, JWT expiry and signature validation, request validation, and consistent security errors. Keep email read-only in v1 because the current JWT subject is the account email. Retain the current in-memory token handling.
- **Verification and done criteria:** Cover registration, duplicate accounts, invalid input, successful and failed login, missing/invalid/expired tokens, protected profile access, and absence of password hashes in responses. All application routes must require authentication once added.
- **Suggested commits:** test: cover authentication and protected profile flows; fix: harden authentication error responses
- **Risks:** The current error handler covers validation and application exceptions, while Spring Security sends its own 401 response. Make API error responses consistent without exposing credentials or token data.

### Phase 4 — Dashboard and Search

**Status:** Pending. **Depends on:** Phases 2 and 3. **Effort:** 10–14 hours.

- [ ] Implement user-scoped aggregate queries and list filters.
- [ ] Build dashboard statistics, recent applications, and search controls.
- **Files:** Extend application repositories/services/controllers; add dashboard API code under a backend dashboard feature package; replace the placeholder dashboard and extend application list components.
- **Database:** No new tables expected. Add or adjust indexes through Flyway only if query behavior warrants them.
- **API and UI:** Add GET /api/dashboard for status counts and recent applications. Extend GET /api/applications with case-insensitive company/title search, status filtering, pagination, and allow-listed sorting. Build summary cards, recent-application list, search/filter controls, and pagination.
- **Concepts and security:** Aggregate queries, pagination, sorting allow-lists, empty states, and per-user query scoping.
- **Verification and done criteria:** Test counts, recent ordering, search, filters, pagination, sorting, empty accounts, and cross-user isolation. The dashboard and list must show only the signed-in user’s data.
- **Suggested commit:** feat: add dashboard analytics and application search
- **Risks:** Keep dashboard counts and list filters consistent; avoid loading all rows into memory to compute statistics.

### Phase 5 — Notes and Status History

**Status:** Pending. **Depends on:** Phases 2 and 3. **Effort:** 10–14 hours.

- [ ] Add note and status-history migrations and backend operations.
- [ ] Build application details, notes editor, and status timeline.
- **Files:** Add backend note/history feature files and a new Flyway migration; add application detail, note, and timeline components under frontend/src/.
- **Database:** Add application_notes and application_status_history, linked to applications. Record the initial APPLIED status at creation and a history row for each actual status change. Save status and history changes in one transaction. Deleting an application cascades its notes and history.
- **API and UI:** Add GET/POST /api/applications/{id}/notes, PUT/DELETE /api/applications/{id}/notes/{noteId}, PATCH /api/applications/{id}/status, and GET /api/applications/{id}/history. Build a details page with editable notes and a chronological timeline.
- **Concepts and security:** Transactions, child relationships, cascade behavior, status transitions, and nested-resource authorization. Verify both the application and child record belong to the authenticated user.
- **Verification and done criteria:** Test note creation/edit/delete, history ordering, unchanged-status behavior, transaction rollback, and access isolation. Status and history never disagree after a failed update.
- **Suggested commits:** feat: add application notes and status history; feat: build application details timeline
- **Risks:** Status changes must go through one service transaction; do not allow controller code to update the status without recording history.

### Phase 6 — Final Polish and Deployment Preparation

**Status:** Pending. **Depends on:** Phases 1–5. **Effort:** 12–18 hours.

- [ ] Add profile name editing and responsive polish.
- [ ] Complete docs, ER diagram, and CI workflow.
- [ ] Complete a security/readiness review and deployment preparation.
- **Files:** Update README.md; create docs/requirements.md, docs/architecture.md, docs/database.md, docs/api.md, and docs/PROJECT_PLAN.md; add .github/workflows/ci.yml; update profile and responsive frontend components.
- **Database and API:** No new table expected for display-name editing. Add PATCH /api/users/me for the name only; email remains read-only in v1.
- **Concepts and security:** Production configuration, migration safety, health/readiness checks, secret management, CORS, HTTPS expectations, and CI pipelines. Ensure the local environment file is never used as a production secret store.
- **Verification and done criteria:** CI runs backend tests against PostgreSQL, frontend tests with Vitest and React Testing Library, and a frontend production build. Document setup, requirements, architecture, schema, API examples, and a Mermaid ER diagram. Complete a final review of authorization, validation, error responses, and secret handling. Prepare deployment instructions without publishing or deploying.
- **Suggested commits:** docs: document requirements architecture database and API; ci: add backend and frontend checks; feat: polish profile and responsive layouts
- **Risks:** Dependency installation and external deployment require approval when those milestones arise. CI must use the same Java target and PostgreSQL major version intended for development.

## Dependencies, testing, and progress checklist

Recommended execution sequence:

1. [ ] Phase 1: confirm Java 21/Maven wrapper and local PostgreSQL configuration (backend tests and frontend build already passed on the available toolchain).
2. [x] Phase 3: verify and harden the existing authentication before adding protected user data.
3. [ ] Phase 2: implement user-owned CRUD behind JWT.
4. [ ] Phase 4: dashboard and search.
5. [ ] Phase 5: notes and history.
6. [ ] Phase 6: profile, documentation, CI, and deployment preparation.

Backend verification should combine service unit tests, MockMvc API tests, security/ownership cases, and PostgreSQL-backed migration/integration checks in CI. Frontend verification should use Vitest and React Testing Library for auth, forms, filters, loading/error states, and protected routes; CI should also run the production build. The existing Spring tests are present but unexecuted, and there is no frontend test setup yet.

## Recommended next task

The roadmap is saved here for progress tracking. Authentication hardening is complete for the existing endpoints, and its six backend tests pass. The remaining Phase 1 checks are the Java 21 runtime, Maven wrapper, and local PostgreSQL/frontend connectivity. JDK 21 installation requires separate approval. Before beginning Phase 2, resolve whether to install JDK 21 first or continue with the passing JDK 24 toolchain and keep JDK 21 as a documented setup task.

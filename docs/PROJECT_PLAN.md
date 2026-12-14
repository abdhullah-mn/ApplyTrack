# ApplyTrack Workspace Review and Development Roadmap

## Summary and current status

Read-only inspection was completed before this roadmap was approved. No source files or configuration were changed during that inspection, and no tests, builds, or database migrations were run then.

- **Workspace:** Separate backend and frontend projects. The backend uses Spring Boot 4.1.2, Maven, Java target 21, and PostgreSQL 18. The frontend uses React 18, Vite 6, Tailwind 3, Axios, and React Router 6.
- **Toolchain:** The project declares Java 21, but only JDK 24 is installed and active. System Maven is 3.9.11; the Maven wrapper points to 3.10.0. Node 24.11.0 and npm 11.6.1 are active; the README specifies Node 22. PostgreSQL command-line tools and Docker are available. The PostgreSQL service and pgAdmin installation were not confirmed.
- **Implemented:** Spring health endpoint; Flyway migrations for users and detailed job applications; registration, login, BCrypt password hashing, JWT authentication, protected GET /api/users/me, validation, JSON security error responses, and a reusable current-user resolver. Application listing now supports owner-scoped server-side search, combined filters, inclusive applied-date ranges, and allow-listed sorting. The React app has URL-backed filters, debounced search, cancellation and stale-response protection, and detailed create/list/view/edit/delete flows.
- **Verification update:** All 15 backend tests pass with the Maven wrapper on JDK 24, using the in-memory H2 test database. Flyway V1 through V3 ran against that temporary H2 database; PostgreSQL was not migrated. Eighteen frontend component tests and the frontend production build pass.
- **Partial or unverified:** Java 21 runtime and PostgreSQL-backed verification remain outstanding. The health endpoint returns a static UP and does not report database readiness. The dashboard is an account placeholder, and application pagination is not implemented yet. Multi-entry notes and status history are not implemented, and there is no GitHub Actions workflow.
- **Configuration:** application.properties imports local .env files, requires database password and JWT secret values, enables Flyway, and sets Hibernate to validate the schema. A local backend/.env exists and is Git-ignored; its contents were not read.
- **Git state at initial inspection:** main tracked origin/main, with staged changes across 23 tracked paths. backend/pom.xml and the test properties file also had unstaged edits. The initial AuthService.java trailing whitespace was corrected during authentication hardening. Preserve all original staged work.
- **Implementation changes so far:** docs/PROJECT_PLAN.md and auth/CurrentUserService.java are new. AuthController.java, AuthService.java, SecurityConfiguration.java, and BackendApplicationTests.java have further working-tree edits alongside the pre-existing staged changes.
- **Blockers and risks:** JDK 21 is not installed, so the documented toolchain is not currently available. Tests passed under JDK 24 rather than the declared target runtime. The test log also showed Mockito dynamic-agent deprecation warnings and a Flyway warning that installed H2 2.4 is newer than its latest verified H2 version. The existing working tree has substantial uncommitted work that must not be reset or overwritten.

## Proposed architecture

Keep a modular monolith: a React/Vite client calls a Spring REST API; backend code is grouped by feature and separated into controller, service, repository, entity, and DTO layers. Keep JPA entities internal and use request/response DTOs for public APIs.

Use Flyway as the only schema-change mechanism and retain Hibernate schema validation. Applications belong to a user; every application, note, history, and dashboard query must derive ownership from the authenticated principal. Never accept an owner ID from the client.

The workspace already has JWT authentication. Phase 3 authentication hardening and Phase 2 user-owned CRUD are complete. Continue with Phase 1 toolchain and PostgreSQL checks, then Phases 4, 5, and 6. Do not add a temporary unsecured or development bypass.

**Assumptions:** Application status defaults to APPLIED; search is case-insensitive over company and job title; list pagination defaults to 20 items and permits sorting only by supported fields; profile editing changes the display name while email remains read-only in v1. The existing in-memory access-token behavior remains for v1, so a browser refresh returns the user to login.

## Six-phase roadmap

### Phase 1 — Project Foundation

**Status:** Partially complete. **Depends on:** None. **Effort:** 4–6 hours.

- [x] Inspect the workspace, existing configuration, and Git state.
- [x] Run the backend tests offline and build the frontend with installed dependencies. Backend: 9 tests passed on JDK 24 against H2; frontend: Vite production build passed.
- [ ] Align the Java 21 runtime/toolchain with the project declaration; use the Maven wrapper consistently. Installing JDK 21 requires separate approval.
- [ ] Check local PostgreSQL configuration and confirm the frontend can reach the existing backend health endpoint.
- **Files:** Review or update backend/pom.xml, backend/src/main/resources/application.properties, .env.example, frontend/.env.example, and README.md. No new database tables.
- **API and UI:** Keep GET /api/health. React/Vite, Tailwind, routing, and Axios scaffolding already exist. Confirm the API URL and CORS origin agree.
- **Concepts and security:** Java release versus runtime, Maven wrapper, environment-based configuration, CORS, and safe handling of local secrets. Do not commit .env files.
- **Verification and done criteria:** Run the agreed backend and frontend build checks in an approved milestone. Confirm the local toolchain, required environment variables, and health endpoint behavior. Do not treat the endpoint as a database-readiness check.
- **Suggested commit:** chore: align local toolchain and setup documentation
- **Risks:** JDK 21 is absent; database availability and credentials have not been tested. The existing Flyway migration runs when the application starts against a configured database.

### Phase 2 — Database and Application CRUD

**Status:** Complete. **Depends on:** Phase 1 and the authentication gate in Phase 3. **Effort:** 18–25 hours.

- [x] Add the application table, entity, status enum, DTOs, repository, and service.
- [x] Add authenticated CRUD endpoints and ownership checks.
- [x] Build the protected applications list and create/edit/delete flows.
- [x] Add optional job details, dates, employment/work enums, salary text, personal notes, and a dedicated details page.
- **Files:** Add feature-based backend files under backend/src/main/java/com/applytrack/backend/application/, a versioned migration under backend/src/main/resources/db/migration/, and frontend application pages/components/API calls under frontend/src/.
- **Database:** Applications include a user foreign key, company, job title, status, timestamps, and nullable detailed job fields. V3 adds the optional columns and enum check constraints without rewriting existing records.
- **API and UI:** Add GET /api/applications; POST /api/applications; GET /api/applications/{id}; PUT /api/applications/{id}; and DELETE /api/applications/{id}. The list endpoint now supports search, combined filters, and sorting; pagination remains in Phase 4. Build an applications list and validated create/edit form with loading, empty, and error states.
- **Concepts and security:** JPA relationships, DTO mapping, Bean Validation, repository query scoping, pageable queries, and HTTP status codes. Every operation must scope lookup by the authenticated user; inaccessible records should not disclose another user’s data.
- **Verification and done criteria:** Backend MockMvc tests cover detailed-field validation, CRUD, authentication, and two-user isolation. Flyway migrations and Hibernate schema validation pass on in-memory H2. Frontend component tests and the production build pass. PostgreSQL-backed integration verification remains for CI.
- **Suggested commits:** feat: add user-owned application CRUD; feat: build applications workspace
- **Risks:** PostgreSQL-specific integration behavior still needs CI verification; the current tests use H2.

### Phase 3 — Authentication and Security

**Status:** Complete for the existing authentication and profile endpoints. **Depends on:** Phase 1. **Effort:** 6–10 hours.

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

**Status:** In progress. **Depends on:** Phases 2 and 3. **Effort:** 10–14 hours.

- [x] Implement owner-scoped application search, combined list filters, applied-date ranges, and allow-listed sorting with JPA Specifications.
- [x] Build responsive URL-backed search/filter controls with debouncing, request cancellation, stale-response protection, clear filters, and distinct result states.
- [ ] Add server-side pagination to the application list.
- [ ] Build dashboard statistics and recent applications.
- **Files:** Extend application repositories/services/controllers; add dashboard API code under a backend dashboard feature package; replace the placeholder dashboard and extend application list components.
- **Database:** No new tables expected. Add or adjust indexes through Flyway only if query behavior warrants them.
- **API and UI:** Add GET /api/dashboard for status counts and recent applications. GET /api/applications now has case-insensitive company/title search; status, employment type, work arrangement, location, and applied-date filters; and allow-listed sorting. Its array response remains backward compatible so pagination can be designed as a separate contract change. Build summary cards, a recent-application list, and pagination next.
- **Concepts and security:** Aggregate queries, pagination, sorting allow-lists, empty states, and per-user query scoping.
- **Verification and done criteria:** Test counts, recent ordering, search, filters, pagination, sorting, empty accounts, and cross-user isolation. The dashboard and list must show only the signed-in user’s data.
- **Suggested commit:** feat: add dashboard analytics and application search
- **Risks:** Keep dashboard counts and list filters consistent; avoid loading all rows into memory to compute statistics.

### Phase 5 — Notes and Status History

**Status:** Pending. **Depends on:** Phases 2 and 3. **Effort:** 10–14 hours.

- [ ] Add multi-entry note and status-history migrations and backend operations.
- [ ] Extend the existing application details page with a note journal and status timeline.
- **Files:** Add backend note/history feature files and a new Flyway migration; add application detail, note, and timeline components under frontend/src/.
- **Database:** Add application_notes and application_status_history, linked to applications. Treat the current `personal_notes` column as the application's single private memo unless a later migration explicitly moves it into the journal. Record the initial APPLIED status at creation and a history row for each actual status change. Save status and history changes in one transaction. Deleting an application cascades its notes and history.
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
3. [x] Phase 2: implement user-owned CRUD behind JWT.
4. [ ] Phase 4: search and filters complete; dashboard and pagination remain.
5. [ ] Phase 5: notes and history.
6. [ ] Phase 6: profile, documentation, CI, and deployment preparation.

Backend verification combines MockMvc API tests, security/ownership cases, and H2 migration checks; PostgreSQL-backed migration/integration checks remain for CI. Frontend verification now uses Vitest and React Testing Library for the detailed application form and view/edit/error flows; future auth, filter, and protected-route coverage should use the same setup. CI should run both suites and the production build.

## Recommended next task

Detailed application CRUD plus server-side search, filtering, and sorting are complete and verified against H2, with frontend component tests and a production build. Remaining Phase 1 checks include the Java 21 runtime and PostgreSQL-specific verification. The next Phase 4 work is pagination and dashboard analytics, followed by multi-entry notes/status history.

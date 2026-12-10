# SGRWallet

Spring Boot application with PostgreSQL and Flyway migrations.

The database model is represented by JPA entities in
`src/main/java/ro/mops/sgrwallet/model`. Flyway keeps the schema versioned and
reproducible for every developer.

## Run locally

From the project directory:

```powershell
Copy-Item .env.example .env
docker compose up -d postgres
mvn spring-boot:run
```

PostgreSQL runs in Docker on `127.0.0.1:5433`.
The application runs on `http://localhost:8080`.

To run the React frontend, open a second terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend uses `VITE_API_URL` from
`frontend/.env` and defaults to `http://localhost:8080/api`. OCR requests use
`VITE_OCR_URL` and default to `http://localhost:8000/api`.

The OCR service can be started together with PostgreSQL:

```powershell
docker compose up -d postgres ocr-service
```

It exposes `POST http://localhost:8000/api/scan-voucher`. The service uses
Gemini Vision when `GEMINI_API_KEY` is configured, with local OpenCV/Tesseract
and barcode decoding as a fallback. The API key must be kept only in `.env`.

## VS Code

Open the project root in VS Code. Use **Run and Debug** and select
**Debug Spring Boot + frontend** to start the frontend and debug Spring Boot.
Use **View OCR logs** in the same list to open a live terminal with OCR logs.
Alternatively, open **Terminal → Run Task** and select **start-full-stack**.
This starts PostgreSQL, the local OCR service and the frontend.

Project planning, the Gantt baseline and the requirements traceability matrix
are documented in [`PROJECT_PLANNING.md`](PROJECT_PLANNING.md).

The test tasks are also available from **Terminal → Run Task**:

- `run-all-tests` runs Java, frontend and OCR tests;
- `run-backend-coverage` generates `target/site/jacoco/index.html`;
- `run-frontend-coverage` generates `frontend/coverage/index.html`;
- `run-ocr-coverage` generates `ocr-service/htmlcov/index.html`.

Flyway creates the database tables automatically when the application starts.

Authentication is available through `POST /api/auth/register` and
`POST /api/auth/login` for regular users. Registration creates an active
`User` account, while login returns a JWT together with the user's role and
email.

Store representatives can submit a manager request through
`POST /api/auth/register-manager`. Those accounts are created with the
`MANAGER` role and `PENDING` status, and cannot log in until an administrator
approves them. The administrator user endpoints are `GET /api/admin/users`,
`PATCH /api/admin/users/{id}/block`, and `DELETE /api/admin/users/{id}`; they
require an administrator JWT. Pending manager requests can be approved with
`PATCH /api/admin/users/{id}/approve`. Existing account statuses are normalized to
`ACTIVE`, `PENDING`, or `BLOCKED` by Flyway migration V2.

To try the manager request locally, open `/register-manager`, submit a request,
and verify the confirmation. The request will appear as `PENDING` in the
administrator user list and its credentials will be rejected by login until
its status is changed by an administrator.

For local administrator testing, first register a regular account at
`/register` with the email `admin-local@example.com`, then promote only that
local account in PostgreSQL:

```sql
UPDATE users
SET role_id = (SELECT role_id FROM roles WHERE role_name = 'Admin')
WHERE email = 'admin-local@example.com';
```

Sign out and log back in so the new JWT includes the administrator role. Open
`/admin/users` (or use the **Utilizatori** link on the dashboard) to search,
block/unblock, and delete accounts. Deleting a user also deletes their
vouchers through the existing database cascade.

The dashboard displays each voucher's scannable barcode and available balance.
Marking a voucher as used updates its status and removes its value from the
available balance; a used voucher cannot be marked a second time.

No `.env` changes are required for local development. If you change the
password, update both `POSTGRES_PASSWORD` and `DB_PASSWORD` to the same value.
For a completely new database after changing credentials:

```powershell
docker compose down -v
docker compose up -d postgres
mvn spring-boot:run
```

## Stop

```powershell
docker compose down
```

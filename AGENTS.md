# FitSlot Project Conventions (AGENTS.md)

## 1. Tech Stack & Directory Structure
- **Backend**: Java 17, Spring Boot 3.3.5, Spring Data JPA, MySQL 8 (`fitslot-booking/backend/`). Run with `.\gradlew.bat bootRun` (Windows) or `./gradlew bootRun` (macOS).
- **Frontend**: React 18 + Vite 5 (`fitslot-booking/frontend/`). Run with `npm run dev`, build with `npm run build`.
- **Database**: MySQL 8 (`fitslot-booking/database/init.sql`).

## 2. Naming & Code Standards
- All new files, classes, methods, variables, database tables, and columns must use meaningful **English** names.
- UI labels and user-facing text in React are in **Vietnamese** matching existing UI style (`App.jsx`).
- Do not hardcode sample IDs, dates, times, or prices from `init.sql` in business logic; all calculations must work on any valid dataset.
- Keep `FITSLOT_TODAY` read from `.env` / `fitslot.today` (`2026-12-22` by default). Never use `LocalDate.now()` in business rules.

## 3. API & Error Handling Rules
- All API errors must be thrown via `ApiException(HttpStatus, message)` so `GlobalExceptionHandler` returns `{ "error": "..." }`:
  - `400 Bad Request`: invalid input format/value (e.g., invalid `category`, `newDate`, `newStartTime`, `cancelledBy`, `month`).
  - `404 Not Found`: resource (`Booking` or `Trainer`) does not exist.
  - `409 Conflict`: business rule or state violation (e.g., non-`BOOKED` status, wrong check-in date, trainer overlap, reschedule limit exceeded).
- Money values are integer VND. Rounding to nearest 1,000 VND: remainder `>= 500` rounds up, `< 500` rounds down (`((amount + 500) / 1000) * 1000`).

## 4. Verification & Git Hygiene
- After backend changes: run `./gradlew test` (or `.\gradlew.bat test`) and verify live API calls with `curl.exe` against MySQL.
- After frontend changes: run `npm run build` in `fitslot-booking/frontend/` and verify zero console errors in browser.
- Never commit `.env`, `backend/build/`, `backend/.gradle/`, `frontend/node_modules/`, `frontend/dist/`, or external exam files.
- Never modify `sample-agent.diff` or `database/init.sql` (unless explicitly required, keep `init.sql` compatible; new tables like `reschedule_logs` are created via JPA `ddl-auto=update` and/or `init.sql` if needed—note: keep `init.sql` untouched so grading with a custom `init.sql` works seamlessly with JPA `ddl-auto=update`!).


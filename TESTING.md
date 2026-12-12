# Testing

This document describes the testing approach used for Check-in 2 and the
US-06, US-09, US-12A, US-12B and US-13 implementations in Check-in 3.

## Automated test cases

### Backend (Spring Boot / JUnit)

**[`AuthServiceTest`](src/test/java/ro/mops/sgrwallet/service/AuthServiceTest.java) (5 tests)**

- [Registration normalization, hashing and role assignment](src/test/java/ro/mops/sgrwallet/service/AuthServiceTest.java#L54)
- [Duplicate email rejection](src/test/java/ro/mops/sgrwallet/service/AuthServiceTest.java#L71)
- [JWT creation and claims](src/test/java/ro/mops/sgrwallet/service/AuthServiceTest.java#L84)
- [Invalid password rejection](src/test/java/ro/mops/sgrwallet/service/AuthServiceTest.java#L104)
- [Blocked account rejection](src/test/java/ro/mops/sgrwallet/service/AuthServiceTest.java#L119)

**[`AuthControllerTest`](src/test/java/ro/mops/sgrwallet/controller/AuthControllerTest.java) (2 tests)**

- [Registration returns HTTP 201](src/test/java/ro/mops/sgrwallet/controller/AuthControllerTest.java#L29)
- [Login returns the authentication response](src/test/java/ro/mops/sgrwallet/controller/AuthControllerTest.java#L40)

**[`VoucherServiceTest`](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java) (17 tests)**

- [Valid manual voucher persistence](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L55)
- [Required voucher code validation](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L85)
- [Required store validation](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L104)
- [Positive amount validation](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L123)
- [Missing and impossible calendar dates](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L155)
- [Expired voucher rejection](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L187)
- [Issue/expiry date ordering](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L206)
- [Listing saved user vouchers](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L238)
- [Marking an active voucher as used](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L286)
- [Rejecting repeated use](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L300)
- [Rejecting another user's voucher](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L315)
- [Rejecting a duplicate voucher code](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L329)
- [Rejecting a duplicate code with whitespace or different case](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L351)
- [Calculating user totals at the current time](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java#L266)
- [US-12B: querying the last twelve calendar months](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java)
- [US-09: rejecting marking an expired voucher as used](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java)
- [US-09: reporting expired status in user voucher responses](src/test/java/ro/mops/sgrwallet/service/VoucherServiceTest.java)

**Automatic expiry (9 tests)**

- [`VoucherExpiryEvaluatorTest`](src/test/java/ro/mops/sgrwallet/service/VoucherExpiryEvaluatorTest.java) (5 tests) verifies overdue expiry detection, exact boundary instant expiry, active future vouchers, persisted expired flag precedence, and used vouchers.
- [`VoucherExpirySchedulerTest`](src/test/java/ro/mops/sgrwallet/service/VoucherExpirySchedulerTest.java) (2 tests) verifies the scheduled job marks overdue vouchers using the injected UTC clock and declares a valid Spring `@Scheduled` cron expression.
- [`VoucherExpiryRepositoryTest`](src/test/java/ro/mops/sgrwallet/repository/VoucherExpiryRepositoryTest.java) (1 test) verifies the bulk JPQL update marks only unused vouchers with `expiryDate <= now` as expired.
- [`VoucherExpiryMigrationTest`](src/test/java/ro/mops/sgrwallet/repository/VoucherExpiryMigrationTest.java) (1 test) verifies Flyway migration `V4__add_voucher_expired_flag.sql` adds `is_expired` and backfills already-expired unused vouchers.

**[`VoucherTotalsCalculatorTest`](src/test/java/ro/mops/sgrwallet/service/VoucherTotalsCalculatorTest.java) (5 tests)**

- [Grouping active voucher amounts by store and overall](src/test/java/ro/mops/sgrwallet/service/VoucherTotalsCalculatorTest.java#L22)
- [US-12A: summing all recorded vouchers for lifetime savings](src/test/java/ro/mops/sgrwallet/service/VoucherTotalsCalculatorTest.java)
- [Excluding vouchers expiring at the current instant](src/test/java/ro/mops/sgrwallet/service/VoucherTotalsCalculatorTest.java#L43)
- [Returning zero totals when no vouchers exist](src/test/java/ro/mops/sgrwallet/service/VoucherTotalsCalculatorTest.java#L54)
- [US-09: excluding persisted expired vouchers from available balance while preserving lifetime savings](src/test/java/ro/mops/sgrwallet/service/VoucherTotalsCalculatorTest.java)

**[`MonthlyVoucherTotalsCalculatorTest`](src/test/java/ro/mops/sgrwallet/service/MonthlyVoucherTotalsCalculatorTest.java) (1 test)**

- [US-12B: aggregating vouchers by added month and including empty months](src/test/java/ro/mops/sgrwallet/service/MonthlyVoucherTotalsCalculatorTest.java)

**[`VoucherControllerTest`](src/test/java/ro/mops/sgrwallet/controller/VoucherControllerTest.java) (6 tests)**

- [Add voucher returns HTTP 201](src/test/java/ro/mops/sgrwallet/controller/VoucherControllerTest.java#L41)
- [List vouchers returns HTTP 200](src/test/java/ro/mops/sgrwallet/controller/VoucherControllerTest.java#L71)
- [Mark used returns HTTP 200](src/test/java/ro/mops/sgrwallet/controller/VoucherControllerTest.java#L108)
- [Duplicate voucher returns HTTP 409](src/test/java/ro/mops/sgrwallet/controller/VoucherControllerTest.java#L130)
- [GET voucher totals returns total and per-store amounts](src/test/java/ro/mops/sgrwallet/controller/VoucherControllerTest.java#L93)
- [US-12B: GET monthly voucher totals](src/test/java/ro/mops/sgrwallet/controller/VoucherControllerTest.java)

**Monthly leaderboard (4 tests)**

- [`MonthlyLeaderboardQueryTest`](src/test/java/ro/mops/sgrwallet/repository/MonthlyLeaderboardQueryTest.java) verifies monthly voucher aggregation and excludes inactive and non-user accounts.
- [`MonthlyLeaderboardCalculatorTest`](src/test/java/ro/mops/sgrwallet/service/MonthlyLeaderboardCalculatorTest.java) verifies deterministic ranking and masked email display.
- [`MonthlyLeaderboardServiceTest`](src/test/java/ro/mops/sgrwallet/service/MonthlyLeaderboardServiceTest.java) verifies current-month UTC boundaries.
- [`MonthlyLeaderboardControllerTest`](src/test/java/ro/mops/sgrwallet/controller/MonthlyLeaderboardControllerTest.java) verifies the monthly leaderboard endpoint.

### Frontend (React / Vitest)

**[`DashboardPage.test.jsx`](frontend/src/pages/DashboardPage.test.jsx) (12 tests)**

- Barcode rendering, available balance and store totals
- Lifetime savings separate from available balance
- Monthly voucher totals and chart display
- Monthly leaderboard loading and display
- Marking vouchers used and expired voucher behavior
- Opening manual entry and scanning actions
- OCR errors and editable confirmation
- Refreshing totals, chart and leaderboard after adding vouchers
- Expiry date calculation from manually entered issue date

**[`VoucherList.test.jsx`](frontend/src/components/VoucherList.test.jsx) (5 tests)**

- US-07: Filtering vouchers by status pills (`Disponibile`, `Folosite`, `Expirate`) and updating visible counts
- US-07: Filtering vouchers by store selector and search query (store name or barcode)
- US-07: Sorting vouchers by value and expiry date
- US-07: Filtered empty state and resetting active filters
- US-07: Hiding the filter bar when the wallet has no vouchers

**[`voucherFilters.test.js`](frontend/src/utils/voucherFilters.test.js) (7 tests)**

- US-07: Voucher status classification, unique store extraction, combined filters, all sort modes, null expiry handling and date formatting

### OCR service (Python / pytest)

**[`tests/test_extractor.py`](ocr-service/tests/test_extractor.py) (6 tests)**

- [Select SGR/deposit amount](ocr-service/tests/test_extractor.py#L4)
- [Accept OCR currency mistake `HON`](ocr-service/tests/test_extractor.py#L8)
- [Reject invalid decimal noise](ocr-service/tests/test_extractor.py#L12)
- [Parse Romanian numeric date](ocr-service/tests/test_extractor.py#L16)
- [Parse text month date](ocr-service/tests/test_extractor.py#L20)
- [Detect known store](ocr-service/tests/test_extractor.py#L24)

**[`tests/test_api.py`](ocr-service/tests/test_api.py) (2 tests)**

- [Reject non-image upload with HTTP 400](ocr-service/tests/test_api.py#L10)
- [Return extracted fields from scan API](ocr-service/tests/test_api.py#L18)

These tests cover the acceptance criteria for US-01A, US-01B, US-04, US-16,
US-05A, US-05B, US-08, US-06, US-09, US-12A, US-12B and US-13.

### US-06, US-09, US-12A, US-12B and US-13 TDD cycles

The calculator tests were written first and initially failed because the
calculator and response type did not exist. The implementation was then added
to make the tests pass, followed by service, controller and dashboard tests for
the API and acceptance criteria.

For US-12B, the monthly aggregation and dashboard request tests were added first
and failed before the endpoint and chart existed. The backend now returns the
last twelve UTC calendar months based on voucher-added dates, including months
with no vouchers. The dashboard renders the values with a lazily loaded
Chart.js bar chart.

For US-12A, a calculator test first failed because the totals response did not
include lifetime savings. The calculator now sums all recorded voucher values,
including used and expired vouchers, while the available balance continues to
include only active vouchers. The dashboard displays both totals separately.

For US-13, the leaderboard query and ranking tests were written first. The
implementation adds a UTC calendar-month aggregation for active user accounts,
ranks by total voucher value with a stable user-ID tie-breaker, and masks email
addresses in the dashboard response.

For US-09, failing unit, repository, migration and service tests were written
first in the RED phase for overdue date checks, the `@Scheduled` UTC cron job,
and blocking expired voucher usage. The GREEN phase added Flyway migration V4
(`is_expired`), `VoucherExpiryEvaluator`, `VoucherExpiryScheduler`, and expiry
enforcement in `VoucherService` and `VoucherList`. The REFACTOR phase unified
expiry checks through `VoucherExpiryEvaluator` across `VoucherTotalsCalculator`
and `VoucherService`.

## Test tools

- **Spring Boot:** JUnit 5, Mockito and AssertJ through
  `spring-boot-starter-test`
- **Frontend:** Vitest, Testing Library and jsdom
- **OCR service:** pytest and FastAPI `TestClient`
- **Coverage:** JaCoCo, Vitest V8 coverage and pytest-cov

## Running tests

From VS Code, use **Run and Debug**:

- `Run all tests`
- `Run all tests and open report` runs all suites and opens a readable HTML
  summary with status, duration and expandable logs.
- `Run all coverage and open reports` runs all coverage commands and opens the
  three HTML reports automatically.
- `Open coverage reports` reopens the latest generated reports.
- `Run backend tests` / `Run backend coverage`
- `Run frontend tests` / `Run frontend coverage`
- `Run OCR tests` / `Run OCR coverage`

Equivalent commands:

```powershell
# Backend tests and JaCoCo report
mvn test
mvn verify
# target/site/jacoco/index.html

# Frontend tests, lint and coverage
cd frontend
npm test
npm run lint
npm run test:coverage
# frontend/coverage/index.html

# OCR tests and coverage
cd ..\ocr-service
python -m pytest -q
python -m pytest --cov=app --cov-report=term-missing --cov-report=html
# ocr-service/htmlcov/index.html
```
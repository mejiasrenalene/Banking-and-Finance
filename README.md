<<<<<<< HEAD
# Banking and Finance Management System API

ITEC 116 Final Project: Systems Integration Backend Prototype
Renalene S. Mejias, BSIT-4E

A REST backend for the Banking and Finance Management System designed in Laboratory Activities 03 to 06. It implements the database from Activity 04, the 29 endpoints from Activity 05 and the authentication and security design from Activity 06.

## Tech Stack

| Component | Technology |
|---|---|
| Backend Framework | NestJS 11 |
| ORM | TypeORM |
| Database | MySQL 8 |
| Authentication | JWT (passport-jwt) |
| Password Hashing | bcrypt (bcryptjs, 12 salt rounds) |
| Input Validation | class-validator |
| API Testing | Postman |
| Version Control | Git & GitHub |

## Setup

Requirements: Node.js 20 or newer, MySQL 8 (XAMPP's MariaDB also works with option A).

```bash
npm install
cp .env.example .env
```

Edit `.env` and set your MySQL username and password and a long random `JWT_SECRET`.

Create the database. Choose one:

**Option A: let TypeORM build the tables** (quickest)

```sql
CREATE DATABASE banking_finance_db;
```

Keep `DB_SYNC=true` in `.env`.

**Option B: run the SQL script** (includes the CHECK constraints from the data dictionary, e.g. `Balance >= 0`, `Amount > 0`)

```bash
mysql -u root -p < database/schema.sql
```

Set `DB_SYNC=false` in `.env`.

Run the server:

```bash
npm run start:dev
```

The API runs at `http://localhost:3000/api/v1`.

On first start a default Admin account is created from `.env`:

| Username | Password |
|---|---|
| admin01 | Admin@12345 |

## Sample Data

```bash
npm run seed
```

This **clears all tables** and fills them with demo data: 1 admin, 2 employees, 4 customers, 5 accounts, 9 transactions and their notifications. You can run it again any time to reset the database.

| Role | Username | Password |
|---|---|---|
| Admin | admin01 | Admin@12345 |
| Employee | maria.keller | Employee@123 |
| Employee | jose.rizal | Employee@123 |
| Customer | juan.delacruz | MyS3cure@Pass |
| Customer | maria.santos | MyS3cure@Pass |
| Customer | pedro.reyes | MyS3cure@Pass |
| Customer | ana.garcia | MyS3cure@Pass |

## Testing with Postman

1. Import `postman/Banking-Finance-API.postman_collection.json`.
2. Select "No environment" in Postman so another project's variables do not override this collection's.
3. Run the whole collection with the Collection Runner, or click the requests from top to bottom.

The login requests save `adminToken`, `employeeToken` and `customerToken` automatically, and create requests save the new IDs, so the requests after them work without copying anything. The collection has 46 requests covering all 29 endpoints plus error cases (401, 403, 400, 409, 404).

To run it a second time, drop and recreate the database first, since usernames must be unique.

## Roles

| Role | Can do |
|---|---|
| Customer | Register, manage own profile, view own accounts and transactions, withdraw and transfer from own accounts, read and delete own notifications |
| Employee | Create customer profiles, open accounts, change account status, link customers to accounts, process deposits, send notifications |
| Admin | Manage users (create Employees/Admins, change roles, deactivate), view all records, delete customers |

## Endpoints (29)

All paths start with `/api/v1`. Every endpoint except login and customer registration requires `Authorization: Bearer <token>`.

| # | Method | Endpoint | Description | Access |
|---|---|---|---|---|
| 1 | POST | /auth/tokens | Log in and receive an access token | Public |
| 2 | POST | /users | Register a user (Customer); Employee/Admin roles need an Admin token | Public / Admin |
| 3 | GET | /users | List users (paginated; filter `role`, `isActive`) | Admin |
| 4 | GET | /users/{id} | Get one user | Admin or self |
| 5 | PATCH | /users/{id} | Update email; role and isActive are Admin only | Admin or self |
| 6 | DELETE | /users/{id} | Deactivate a user (sets isActive = false) | Admin |
| 7 | POST | /customers | Create a customer profile for a user | Customer (own), Employee |
| 8 | GET | /customers | List customers (paginated; `search`) | Employee, Admin |
| 9 | GET | /customers/{id} | Get one customer | Employee, Admin, self |
| 10 | PUT | /customers/{id} | Replace all editable fields | Employee, self |
| 11 | PATCH | /customers/{id} | Update selected fields | Employee, self |
| 12 | DELETE | /customers/{id} | Remove a customer record | Admin |
| 13 | GET | /customers/{id}/accounts | Accounts of one customer | Employee, Admin, self |
| 14 | GET | /customers/{id}/notifications | Notifications of one customer (filter `isRead`) | Employee, Admin, self |
| 15 | POST | /accounts | Open a new bank account (customer becomes Owner) | Employee |
| 16 | GET | /accounts | List accounts (filter `status`, `accountType`) | Employee, Admin |
| 17 | GET | /accounts/{id} | Get one account and its balance | Employee, Admin, account holder |
| 18 | PATCH | /accounts/{id} | Change status or type (balance cannot be edited) | Employee |
| 19 | GET | /accounts/{id}/customers | Customers who can access an account | Employee, Admin, account holder |
| 20 | POST | /accounts/{id}/customers | Link a customer with an access role | Employee |
| 21 | DELETE | /accounts/{id}/customers/{customerId} | Unlink a customer | Employee, Admin, Owner |
| 22 | GET | /accounts/{id}/transactions | Transaction history of an account (filter type, `from`, `to`) | Employee, Admin, account holder |
| 23 | POST | /transactions | Deposit, withdrawal or transfer | Customer (own account), Employee |
| 24 | GET | /transactions | List transactions (filter type, status, referenceNumber, date) | Employee, Admin, Customer (own only) |
| 25 | GET | /transactions/{id} | Get one transaction | Employee, Admin, customer on the transaction |
| 26 | POST | /notifications | Send an alert through the SMS service | Employee, Admin |
| 27 | GET | /notifications/{id} | Get one notification | Employee, Admin, recipient |
| 28 | PATCH | /notifications/{id} | Mark a notification as read | Recipient |
| 29 | DELETE | /notifications/{id} | Delete a notification | Recipient, Admin |

List endpoints accept `page` and `limit` (1 to 50) and return:

```json
{ "data": [], "page": 1, "limit": 10, "totalItems": 0 }
```

Every error uses the same format:

```json
{
  "success": false,
  "statusCode": 403,
  "message": "Access denied.",
  "errors": ["You can only view your own customer profile."],
  "timestamp": "2026-11-19T10:00:00.000Z"
}
```

### Example requests

Login:

```json
POST /api/v1/auth/tokens
{ "username": "juan.delacruz", "password": "MyS3cure@Pass" }
```

Transfer:

```json
POST /api/v1/transactions
{
  "transactionType": "transfer",
  "sourceAccountId": 1,
  "destinationAccountId": 2,
  "amount": 1000,
  "description": "Move to checking"
}
```

## Database Design

Six tables, matching the Activity 04 data dictionary:

| Table | Primary Key | Foreign Keys |
|---|---|---|
| users | UserID | none |
| customers | CustomerID | UserID → users (unique, one-to-one) |
| accounts | AccountID | none |
| customer_accounts | (CustomerID, AccountID) | CustomerID → customers, AccountID → accounts |
| transactions | TransactionID | SourceAccountID → accounts, DestinationAccountID → accounts (both nullable) |
| notifications | NotificationID | CustomerID → customers, TransactionID → transactions (nullable) |

Relationships in the TypeORM entities:

- User 1 : 1 Customer (`@OneToOne`)
- Customer M : N Account through CustomerAccount (`@OneToMany` / `@ManyToOne` with an AccessRole: Owner, Joint Owner, Viewer)
- Account 1 : N Transaction, twice (as source and as destination)
- Customer 1 : N Notification
- Transaction 1 : N Notification

Allowed values (from Activity 05):

| Field | Values |
|---|---|
| role | Customer, Employee, Admin |
| accountType | Savings, Checking |
| account status | active, frozen, closed |
| transactionType | deposit, withdrawal, transfer |
| transaction status | pending, completed, failed |
| notificationType | Transaction Alert, Account Alert, System Message |
| accessRole | Owner, Joint Owner, Viewer |

## Security (Activity 06)

| Measure | How it is implemented |
|---|---|
| Password hashing | bcrypt with 12 salt rounds; `PasswordHash` is never returned in any response |
| JWT authentication | `POST /auth/tokens` returns a signed token containing the user ID and role, valid for 1 hour |
| Protected routes | A global JWT guard rejects requests with a missing, invalid or expired token (401); deactivated users' tokens stop working immediately |
| Role-based access control | `@Roles()` guard returns 403 when the role is not allowed; services also check ownership (a customer can only reach their own records) |
| Input validation | DTOs with class-validator; unknown fields are rejected; TypeORM uses parameterized queries against SQL injection |
| Rate limiting | Login is limited to 10 attempts per minute per client, other routes to 100 per minute |
| Password policy | At least 8 characters with uppercase, lowercase, a number and a symbol |
| Safe money handling | Transactions run inside a database transaction with row locks, so balances stay correct and a failed step rolls everything back |

## Systems Integration

The API connects the components from the Activity 05 architecture:

- **Client application** sends HTTPS JSON requests to `/api/v1`.
- **Authentication service** (`AuthModule`) verifies credentials and issues tokens.
- **Database server** (MySQL through TypeORM) stores the six tables.
- **SMS Notification Service** (`SmsGatewayService`) is called whenever an account is opened, its status changes or money moves. Each alert is saved as a notification and sent to the customer's phone number. In this prototype the SMS is simulated and appears in the server log, e.g. `SMS sent to 09171234567: PHP 1,000.00 was transferred from account 100112345678...`

## Project Structure

```
src/
  main.ts                 bootstrap, global prefix, validation, error filter
  app.module.ts           database connection and global guards
  auth/                   login, JWT strategy, JWT and roles guards
  users/                  User entity and endpoints 2 to 6
  customers/              Customer entity and endpoints 7 to 14
  accounts/               Account and CustomerAccount entities, endpoints 15 to 22
  transactions/           Transaction entity, endpoints 23 to 25
  notifications/          Notification entity, SMS gateway, endpoints 26 to 29
  common/                 enums, decorators, pagination, error filter
database/schema.sql       MySQL script with all constraints
postman/                  Postman collection
```

## Pushing to GitHub

```bash
git init
git add .
git commit -m "Banking and Finance Management System API"
git branch -M main
git remote add origin https://github.com/<your-username>/banking-finance-api.git
git push -u origin main
```

`.env` and `node_modules` are already in `.gitignore`.
=======
# Banking-and-Finance
>>>>>>> 116e2e17c79ddc927e9457c6d3d9fda47b8d4712

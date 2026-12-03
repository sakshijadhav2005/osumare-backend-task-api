# Report: Approach and Algorithm Choices

This report explains how the Task Manager API is built and why each main decision was made.
For setup and endpoint details, see [README.md](README.md).

---

## 1. Goals

The assignment asked for a REST API in Express with CRUD on tasks, in-memory storage,
validation, correct status codes, error handling and documentation. The optional extras were
pagination, sorting/filtering and authentication/authorization.

All required parts and all three optional extras are implemented.

---

## 2. Architecture

The code is split into layers. Each layer has one job, and a request passes through them in order:

```
Request
  → app.js           express.json() parses the body
  → routes/          picks the handler chain for the URL and method
  → middleware/      authenticate → validate → authorize   (any of them can stop with 401/400/403/404)
  → controllers/     builds the response and status code
  → store/ + utils/  reads/writes data, filters/sorts/paginates
  → errorHandler     catches anything unexpected → 500
```

**Why this split:**
- **Controllers stay small.** By the time a controller runs, the user is known, the input is valid
  and permissions are checked, so it only has to call the store and reply.
- **Validation is written once.** `validateTask` is shared by `POST` and `PUT`; `validateId` by every `/:id` route.
- **Storage is behind one module.** Controllers never touch the `Map` directly, only functions like
  `store.getById()`. Moving to a database (for example MongoDB with Mongoose) would mean rewriting
  `taskStore.js` and `userStore.js` (and making their functions async), while routes,
  validation and auth stay the same.
- **`app.js` is separate from `server.js`.** The app can be started on a random port in tests without
  running the real server.

---

## 3. Data storage: why a `Map`

Tasks are kept in a JavaScript `Map` with the task id as key.

| Operation | `Map` | Array |
|---|---|---|
| Find by id (`GET /tasks/:id`) | O(1) | O(n), must search |
| Update by id (`PUT`) | O(1) | O(n) |
| Delete by id (`DELETE`) | O(1) | O(n) search + O(n) to close the gap |
| Create | O(1) | O(1) |
| List all (`GET /tasks`) | O(n) | O(n) |

Three of the five endpoints work on a single id, so a `Map` makes them constant time.
A `Map` also keeps insertion order, so listing tasks without sorting returns them in the order they were created.

**IDs** come from a counter (`nextId++`) instead of random UUIDs. They are short and easy to type
in curl or Postman, and never reused after a delete, so an old id cannot point to a new task.

**Users** use two maps: `id → user`, and `lowercase username → id`. The second map makes login and the
"username already taken" check O(1) instead of searching through every user.

**Limitation:** data is lost when the server restarts, as the assignment specified.
It also lives in one process, so it would not work with several server instances behind a load balancer.

---

## 4. `GET /tasks`: filter → sort → paginate

The list endpoint runs three steps in a fixed order (`src/utils/taskQuery.js`):

1. **Filter**, O(n): one pass that keeps tasks matching `completed` and/or `search`.
   `search` is a case-insensitive substring match on title and description.
2. **Sort**, O(m log m), where m is the number of tasks left after filtering.
3. **Paginate**, O(limit): `slice()` copies only the requested page.

**Total: O(n + m log m).**

**Why this order:**
- Filtering first means the sort works on fewer items (m ≤ n).
- Paginating last means page numbers and `totalItems` describe the filtered, sorted result,
  which is what a client expects. Paginating earlier would give wrong pages.

**Sorting details:**
- The sort runs on a **copy** (`[...tasks].sort()`), so the stored order is never changed by a request.
- `title` uses `localeCompare` with `sensitivity: 'base'`, so "apple" and "Apple" sort together
  instead of all capital letters coming first.
- `createdAt` / `updatedAt` are ISO-8601 strings, which sort correctly as plain text.
- **Tie-breaker:** when two values are equal, tasks are ordered by `id`. Without this, tasks with the same
  title could swap places between requests, and a task could appear on two pages or on none.

**Pagination style:** offset-based (`page` and `limit`), because it is simple and lets a client jump to any page.
The response includes `totalItems`, `totalPages`, `hasNextPage` and `hasPrevPage` so a client can build page controls.
`limit` is capped at 100 so one request cannot ask for an unlimited amount of data.
A page past the end returns `200` with an empty list rather than an error, because the request itself is valid.

**At larger scale** a database would replace this: an index on the sort field turns sorting into an
index scan, and cursor-based pagination (`?after=<lastId>`) avoids skipping rows. For an in-memory
assignment, sorting on each request is simple and fast enough.

---

## 5. Validation

Validation is middleware that runs before the controller (`src/middleware/validate.js`).

- **Tasks:** `title` (1–100 characters) and `description` (1–500 characters) are required strings;
  text that is only spaces counts as empty. `completed` is optional and must be a real boolean
  (`"yes"` or `"true"` as a string is rejected).
- **All errors at once:** every problem is collected into a `details` array, so a client can fix
  everything in one round trip instead of one error at a time.
- **Allow-list:** after validation, `req.body` is replaced with only `title`, `description` and `completed`
  (trimmed). A client cannot set `id`, `ownerId` or `createdAt` by sending them in the body.
- **IDs** must be positive integers, so `/tasks/abc` returns `400` (bad request), not `404`.
- **Query strings** for `GET /tasks` are checked the same way, and the cleaned values are stored on
  `req.listOptions` (in Express 5, `req.query` is read-only).

**PUT vs PATCH:** `PUT` replaces a task, so it needs the same fields as `POST`.
A partial update would be `PATCH`, which the assignment did not ask for.

---

## 6. Authentication and authorization

**Authentication ("who are you?")** uses JSON Web Tokens.
- `POST /auth/register` and `POST /auth/login` return a token signed with `JWT_SECRET` (HS256),
  holding the user's id, username and role, valid for 1 hour by default.
- The client sends `Authorization: Bearer <token>`. The `authenticate` middleware verifies the
  signature and expiry. Only `HS256` is accepted, so a token with a different algorithm is rejected.
- JWTs are **stateless**: the server does not store sessions. The trade-off is that a token cannot be
  cancelled before it expires; a short expiry limits this.

**Passwords** are hashed with **bcrypt** (10 salt rounds), never stored as plain text. bcrypt is
deliberately slow and adds a random salt per password, which makes guessing attacks expensive.
Passwords are limited to 72 characters because bcrypt ignores anything longer.

**Login errors** use the same message for "unknown user" and "wrong password", so nobody can use the
login form to find out which usernames exist.

**Authorization ("what may you do?")**
- Every `/tasks` request needs a login.
- `GET /tasks` returns only the user's own tasks; an admin gets every task.
- Creating a task takes the `ownerId` from the token, never from the body.
- Reading, updating or deleting one task needs the user to be its **owner** or an **admin** (`canAccessTask` middleware).
- Passwords for new accounts need 8–72 characters with an uppercase letter, a lowercase letter, a number
  and a special character. Login only checks that both fields are filled in, so the rules can change
  without locking out existing users.
- New users always get the role `user`. The only admin is created at startup from `ADMIN_USERNAME` /
  `ADMIN_PASSWORD`, so nobody can register themselves as an admin.

**401 vs 403:** `401` means "we don't know who you are" (no token, bad token, expired, wrong login).
`403` means "we know who you are, but you're not allowed to do this".

**Middleware order on `PUT /tasks/:id`:** `authenticate → validateId → canAccessTask → validateTask → updateTask`.
Checking permissions before the body means a user who is not allowed to change a task gets `403`
instead of learning about validation rules for it.

---

## 7. Error handling

- **Unknown routes** go to `notFound` → `404` with the method and path in the message.
- **Invalid JSON** (for example a trailing comma) is caught in the error handler → `400`
  instead of Express's default HTML error page.
- **Unexpected errors** → `500` with a generic message. The real error is logged on the server only,
  so stack traces and internal details are never sent to clients.
- Express 5 passes errors from `async` handlers (such as register/login, which await bcrypt) to the
  error handler automatically, so no `try/catch` is needed in each controller.
- If startup fails (for example the admin account cannot be created), the process exits with an error code.

Every error response has the same shape, `{ "error": ..., "message": ... }`, plus `details` for
validation errors, so clients can handle errors in one place.

---

## 8. Configuration

Settings live in `src/config.js` and come from environment variables (listed in the README).
Node's built-in `--env-file-if-exists=.env` flag loads the `.env` file, so no extra package is needed.
If `JWT_SECRET` is not set, the server still starts for local testing but prints a warning.

---

## 9. Testing

- A **Postman collection** (`postman_collection.json`) with 34 requests covers every endpoint,
  every query option, the auth flow, the owner/admin rules and the error cases. Each request has a
  test for its status code, and tokens and task ids are saved into variables automatically,
  so the whole collection can be run in one click. Usernames include a timestamp, so it can be run
  again without restarting the server.
- The README has **curl** commands for each endpoint.

---

## 10. Limitations and possible improvements

| Current | Improvement |
|---|---|
| Data lost on restart | Use MongoDB (only the store modules would change) |
| No rate limiting on login | Add `express-rate-limit` to slow down password guessing |
| Tokens cannot be revoked early | Short-lived access tokens plus refresh tokens, or a revocation list |
| Offset pagination | Cursor pagination for very large or fast-changing lists |
| Search scans every task | A text index in a database |
| `PUT` only (full replace) | Add `PATCH` for partial updates |
| Manual/Postman testing | Automated tests (e.g. Jest + Supertest) in CI |

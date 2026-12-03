# Task Manager REST API

A RESTful API for managing to-do tasks, built with **Node.js** and **Express.js**.
Data is stored **in memory** (no database), so everything resets when the server restarts.

**Features**
- Full CRUD on tasks: `GET`, `POST`, `PUT`, `DELETE`
- Input validation with clear `400` error messages
- Pagination, sorting, filtering and text search on `GET /tasks`
- JWT authentication (register / login) with bcrypt-hashed passwords
- Authorization: each user sees and changes only their own tasks; an admin can see and change all of them
- Central error handling (invalid JSON, unknown routes, unexpected errors)

For the design decisions and algorithm choices, see [REPORT.md](REPORT.md).

---

## Contents
1. [Run locally](#run-locally)
2. [Web app](#web-app)
3. [Project structure](#project-structure)
4. [Authentication](#authentication)
5. [API reference](#api-reference)
6. [Status codes and error format](#status-codes-and-error-format)
7. [Testing with Postman](#testing-with-postman)
8. [Testing with curl](#testing-with-curl)

---

## Run locally

**Requirements:** Node.js 22 or newer (uses the built-in `--env-file-if-exists` flag).

```bash
git clone <this-repo-url>
cd <repo-folder>
npm install

# Optional: create a .env file with the settings listed below

npm run dev     # development, restarts on file changes
# or
npm start       # normal start
```

The API runs at **http://localhost:3000**. Check it with:

```bash
curl http://localhost:3000/health
# {"status":"ok","uptime":3.21}
```

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Port the server listens on |
| `JWT_SECRET` | `dev-only-secret-change-me` | Key used to sign tokens. **Set this outside local testing.** |
| `JWT_EXPIRES_IN` | `1h` | How long a token is valid |
| `ADMIN_USERNAME` | `admin` | Admin account created at startup |
| `ADMIN_PASSWORD` | `Admin@123` | Admin password |

---

## Web app

The `client/` folder has a small React to-do app that uses this API.

- Log in or register (the admin account works too)
- Add a task with a title and description; both are required, and empty fields show an error before anything is sent
- See all tasks, newest first, 5 per page
- See only your own tasks after logging in (an admin sees everyone's)
- Mark a task done, edit it or delete it
- Show or hide the password with the eye button; new passwords need 8+ characters with uppercase, lowercase, a number and a special character
- Search by text, filter by done / not done, and sort by date or title

**Run it in development** (two terminals):

```bash
npm run dev              # terminal 1: API on http://localhost:3000
npm run client:install   # terminal 2, first time only
npm run client:dev       # terminal 2: app on http://localhost:5173
```

**Or build it once and let Express serve it:**

```bash
npm run client:install
npm run client:build
npm start                # app and API on http://localhost:3000
```

---

## Project structure

```
src/
├── server.js                 Starts the server and creates the admin account
├── app.js                    Express app: middleware and routes
├── config.js                 Settings from environment variables
├── routes/
│   ├── tasks.js              /tasks routes and which middleware each one uses
│   └── auth.js               /auth routes
├── controllers/
│   ├── taskController.js     Request handlers for tasks
│   └── authController.js     Register and login
├── middleware/
│   ├── validate.js           Checks ids, request bodies and query strings
│   ├── auth.js               authenticate (JWT) and canAccessTask (owner/admin)
│   ├── notFound.js           404 for unknown routes
│   └── errorHandler.js       Central error handler
├── store/
│   ├── taskStore.js          In-memory task storage (Map)
│   └── userStore.js          In-memory user storage (array + bcrypt)
└── utils/
    └── taskQuery.js          Filter, sort and paginate for GET /tasks

client/                       React to-do app (see "Web app")
├── vite.config.js            Sends /tasks and /auth to the API during development
└── src/
    ├── App.jsx               Page layout, task list, search, filter and pages
    ├── api.js                fetch calls to the API
    ├── validateTask.js       Title and description checks in the browser
    └── components/
        ├── AuthForm.jsx      Log in / register
        ├── TaskForm.jsx      Add and edit form
        └── TaskItem.jsx      One task with done, edit and delete
```

---

## Authentication

| Action | Who can do it |
|---|---|
| List tasks (`GET /tasks`) | Any logged-in user. Users see only their own tasks; an admin sees all |
| Create a task (`POST`) | Any logged-in user |
| Read / update / delete one task (`GET`, `PUT`, `DELETE /tasks/:id`) | The user who created it, or an admin |

1. Register (`POST /auth/register`) or log in (`POST /auth/login`). Both return a `token`.
2. Send the token on protected requests:
   ```
   Authorization: Bearer <token>
   ```

An **admin** account is created every time the server starts (default `admin` / `Admin@123`).
New users who register always get the role `user`.

---

## API reference

Base URL: `http://localhost:3000`

### Task object

| Field | Type | Notes |
|---|---|---|
| `id` | number | Set by the server |
| `title` | string | Required, 1–100 characters (spaces trimmed) |
| `description` | string | Required, 1–500 characters (spaces trimmed) |
| `completed` | boolean | Optional, defaults to `false` |
| `ownerId` | number | Id of the user who created the task. Set by the server. |
| `createdAt` | string | ISO date, set by the server |
| `updatedAt` | string | ISO date, changes on every update |

Fields other than `title`, `description` and `completed` are ignored if sent.

---

### POST /auth/register

Create a user account.

**Body**
```json
{ "username": "alice", "password": "Secret@123" }
```
- `username`: 3–30 characters, letters, numbers or `_` (case-insensitive, must be unique)
- `password`: 8–72 characters with at least one uppercase letter, one lowercase letter, one number and one special character (for example `@ # $ ! %`)

**Response `201 Created`**
```json
{
  "message": "User registered",
  "data": { "id": 2, "username": "alice", "role": "user" },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Errors:** `400` invalid username/password, `409` username already taken.

---

### POST /auth/login

**Body**
```json
{ "username": "alice", "password": "Secret@123" }
```

**Response `200 OK`**
```json
{
  "message": "Login successful",
  "data": { "id": 2, "username": "alice", "role": "user" },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Errors:** `400` missing username or password, `401` wrong username or password.

---

### GET /tasks

List tasks. **Requires a token.** A user gets only their own tasks; an admin gets all tasks. Supports pagination, sorting and filtering through the query string.

| Query parameter | Default | Allowed values |
|---|---|---|
| `page` | `1` | Integer ≥ 1 |
| `limit` | `10` | Integer 1–100 |
| `completed` | (all) | `true` or `false` |
| `search` | (none) | Text found in the title or description (case-insensitive) |
| `sort` | `id` | `id`, `title`, `createdAt`, `updatedAt` |
| `order` | `asc` | `asc` or `desc` |

**Request**
```
GET /tasks?completed=false&sort=title&order=asc&page=1&limit=2
```

**Response `200 OK`**
```json
{
  "data": [
    {
      "id": 2,
      "title": "apple pie",
      "description": "Bake dessert",
      "completed": false,
      "ownerId": 2,
      "createdAt": "2026-12-03T09:28:23.175Z",
      "updatedAt": "2026-12-03T09:28:23.175Z"
    },
    {
      "id": 7,
      "title": "Gym",
      "description": "Leg day",
      "completed": false,
      "ownerId": 2,
      "createdAt": "2026-12-03T09:28:23.402Z",
      "updatedAt": "2026-12-03T09:28:23.402Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 2,
    "totalItems": 4,
    "totalPages": 2,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

A page past the end returns `200` with an empty `data` array.

**Errors:** `400` if any query parameter is invalid, for example:
```json
{
  "error": "Bad Request",
  "message": "Validation failed",
  "details": [
    { "field": "limit", "message": "limit must be an integer from 1 to 100" },
    { "field": "sort", "message": "sort must be one of: id, title, createdAt, updatedAt" }
  ]
}
```

---

### GET /tasks/:id

Get one task. **Requires a token; owner or admin only.**

**Response `200 OK`**
```json
{
  "data": {
    "id": 1,
    "title": "Buy milk",
    "description": "2 litres",
    "completed": false,
    "ownerId": 2,
    "createdAt": "2026-12-03T09:27:21.890Z",
    "updatedAt": "2026-12-03T09:27:21.890Z"
  }
}
```

**Errors:** `400` id is not a positive integer, `404` task not found.

---

### POST /tasks

Create a task. **Requires a token.** The task is owned by the logged-in user.

**Headers**
```
Content-Type: application/json
Authorization: Bearer <token>
```

**Body**
```json
{ "title": "Buy milk", "description": "2 litres", "completed": false }
```

**Response `201 Created`**
```json
{
  "message": "Task created",
  "data": {
    "id": 1,
    "title": "Buy milk",
    "description": "2 litres",
    "completed": false,
    "ownerId": 2,
    "createdAt": "2026-12-03T09:27:21.890Z",
    "updatedAt": "2026-12-03T09:27:21.890Z"
  }
}
```

**Errors:** `400` validation failed, `401` missing/invalid/expired token.

Example validation error (body `{}`):
```json
{
  "error": "Bad Request",
  "message": "Validation failed",
  "details": [
    { "field": "title", "message": "title is required" },
    { "field": "description", "message": "description is required" }
  ]
}
```

---

### PUT /tasks/:id

Replace a task's `title`, `description` and `completed`. **Requires a token; owner or admin only.**
Like `POST`, `title` and `description` are required (PUT replaces the task; it is not a partial update).

**Body**
```json
{ "title": "Buy milk", "description": "3 litres", "completed": true }
```

**Response `200 OK`**
```json
{
  "message": "Task updated",
  "data": {
    "id": 1,
    "title": "Buy milk",
    "description": "3 litres",
    "completed": true,
    "ownerId": 2,
    "createdAt": "2026-12-03T09:27:21.890Z",
    "updatedAt": "2026-12-03T09:31:05.214Z"
  }
}
```

**Errors:** `400` invalid id or body, `401` no valid token, `403` not the owner or an admin, `404` task not found.

---

### DELETE /tasks/:id

Delete a task. **Requires a token; owner or admin only.** Returns the deleted task.

**Response `200 OK`**
```json
{
  "message": "Task deleted",
  "data": {
    "id": 1,
    "title": "Buy milk",
    "description": "3 litres",
    "completed": true,
    "ownerId": 2,
    "createdAt": "2026-12-03T09:27:21.890Z",
    "updatedAt": "2026-12-03T09:31:05.214Z"
  }
}
```

**Errors:** `400` invalid id, `401` no valid token, `403` not the owner or an admin, `404` task not found.

---

### GET /health

Returns `200` with `{ "status": "ok", "uptime": <seconds> }`.

---

## Status codes and error format

| Code | When |
|---|---|
| `200 OK` | Successful read, update, delete or login |
| `201 Created` | Task or user created |
| `400 Bad Request` | Validation failed, or the body is not valid JSON |
| `401 Unauthorized` | Missing, invalid or expired token; wrong login |
| `403 Forbidden` | Logged in, but not allowed to change this task |
| `404 Not Found` | Task or route does not exist |
| `409 Conflict` | Username already taken |
| `500 Internal Server Error` | Unexpected error (details are logged on the server, not sent to the client) |

Every error has the same shape:
```json
{ "error": "Not Found", "message": "Task with id 99 not found" }
```
Validation errors (`400`) also include a `details` array listing **every** problem at once.

---

## Testing with Postman

1. Open Postman → **Import** → choose [`postman_collection.json`](postman_collection.json).
2. Start the server (`npm run dev`).
3. Run the requests in order, or run the whole collection with **Run collection**.

The collection uses the variable `baseUrl` (default `http://localhost:3000`).
The **Login** requests save the returned token automatically, and **Create task** saves the new task's id,
so later requests use them without copy-pasting. Every request has tests that check the status code.

The folders are:
- **Auth**: register, login as user, login as admin, and the error cases
- **Tasks**: CRUD as the logged-in user
- **Query options**: pagination, sorting, filtering, search
- **Authorization checks**: a second user trying to change someone else's task (403), an admin deleting it (200)
- **Errors**: invalid JSON, missing token, unknown route, bad id

---

## Testing with curl

These commands are for **bash** (Git Bash, macOS, Linux).
On Windows PowerShell, use `curl.exe` instead of `curl` and put the JSON body in a file (`-d "@body.json"`), because PowerShell handles quotes differently.

```bash
# 1. Register and save the token
TOKEN=$(curl -s -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"Secret@123"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).token")

# 2. Create a task
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Buy milk","description":"2 litres"}'

# 3. List your tasks, with options
curl "http://localhost:3000/tasks" -H "Authorization: Bearer $TOKEN"
curl "http://localhost:3000/tasks?completed=false&sort=title&order=desc&page=1&limit=5" -H "Authorization: Bearer $TOKEN"
curl "http://localhost:3000/tasks?search=milk" -H "Authorization: Bearer $TOKEN"

# 4. Get one task
curl http://localhost:3000/tasks/1 -H "Authorization: Bearer $TOKEN"

# 5. Update it
curl -X PUT http://localhost:3000/tasks/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Buy milk","description":"3 litres","completed":true}'

# 6. Delete it
curl -X DELETE http://localhost:3000/tasks/1 -H "Authorization: Bearer $TOKEN"

# Error examples
curl -X POST http://localhost:3000/tasks -H "Content-Type: application/json" -d '{}'   # 401, no token
curl -X POST http://localhost:3000/tasks -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" -d '{}'                                             # 400, validation
curl http://localhost:3000/tasks/999 -H "Authorization: Bearer $TOKEN"                  # 404
curl http://localhost:3000/tasks/abc                                                     # 400
```

Add `-i` to any command to see the status code and headers.

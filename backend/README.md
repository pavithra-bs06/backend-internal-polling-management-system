# Internal Polling Management System - Backend

REST API built with Node.js, Express, MongoDB Atlas (Mongoose) and JWT.

## Run locally

```bash
cd backend
npm install
cp .env.example .env      # then fill in MONGO_URI and JWT_SECRET
npm run seed:admin        # creates the ADMIN account from ADMIN_* values in .env
npm run dev               # http://localhost:5000
```

Check it works: `GET http://localhost:5000/api/health` should return `"database": "connected"`.

#Create a file named `.env` inside the `backend` folder with these variables:

PORT=5000
MONGO_URI=<your MongoDB Atlas connection string, ending with /polling_system>
JWT_SECRET=<a long random string>
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
ADMIN_NAME=Admin
ADMIN_EMAIL=<admin email>
ADMIN_PASSWORD=<admin password>

## Roles

| Role | Can do |
|---|---|
| USER | Register, log in, view active polls, vote once per poll, view own voting status |
| ADMIN | Log in, create / close / delete polls, view results |

Registration always creates a USER. The ADMIN account comes from `npm run seed:admin`.

## API endpoints

All endpoints except register, login and health need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/health` | public | Server and database status |
| POST | `/api/auth/register` | public | `{ name, email, password }` |
| POST | `/api/auth/login` | public | `{ email, password }` returns `token` |
| GET | `/api/auth/me` | any | Current user |
| POST | `/api/auth/logout` | any | Revokes the current token |
| POST | `/api/polls` | ADMIN | `{ title, description?, options: ["A","B"], startsAt?, endsAt? }` |
| GET | `/api/polls` | any | USER: open polls with `hasVoted`; ADMIN: all polls |
| GET | `/api/polls/:id` | any | One poll (USER only if open) |
| PATCH | `/api/polls/:id/close` | ADMIN | Close a poll |
| DELETE | `/api/polls/:id` | ADMIN | Soft delete a poll |
| GET | `/api/polls/:id/results` | ADMIN | Vote counts, calculated live from the votes collection |
| POST | `/api/polls/:id/vote` | USER | `{ optionId }`; second attempt returns 409 |
| GET | `/api/polls/:id/my-vote` | USER | Has this user voted in this poll? |
| GET | `/api/votes/me` | USER | All polls this user has voted in |

Error format: `{ "success": false, "message": "..." }` with status 400, 401, 403, 404 or 409.

## Collections

- `users`: name, email (unique), passwordHash, role, active, lastLoginAt
- `polls`: title, description, options[] (embedded, each with its own `_id`), status, startsAt, endsAt, createdBy, deleted
- `votes`: pollId, userId, optionId, votedAt. **Unique index on (pollId, userId)** enforces one vote per poll
- `revoked_tokens`: jti (unique), userId, expiresAt (TTL index deletes expired entries)

## Folder structure

```
backend/
├── server.js            starts the server, connects to the database
├── scripts/seedAdmin.js creates the admin account
└── src/
    ├── app.js           Express setup, routes, middleware
    ├── config/          database connection
    ├── models/          Mongoose schemas
    ├── middleware/      JWT auth, role check, error handler
    ├── controllers/     business logic
    ├── routes/          URL to controller mapping
    └── utils/           helpers
```

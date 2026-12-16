# Internal Polling Management System

Backend for a full stack web application where users vote in company polls and administrators create polls and view results. Voting is limited to one vote per user per poll, enforced by the database.

## Tech stack
- Backend: Node.js, Express, MongoDB Atlas (Mongoose), JWT, bcryptjs

## User roles and permissions
| Role | Permissions |
|------|-------------|
| USER | Register, log in, view active polls, vote once per poll,view own voting status |
| ADMIN | Log in, create / close / delete polls, view results |

## Database collections
See docs/polling-collections-diagram.mmd and docs/collections-diagram.png.
- users, polls (with embedded options), votes (unique index on pollId + userId), revoked_tokens (TTL index)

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
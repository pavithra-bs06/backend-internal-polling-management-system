# Internal Polling Management System

A full stack web application where users vote in company polls and administrators create polls and view results. Voting is limited to one vote per user per poll, enforced by the database.

## Tech stack
- Backend: Node.js, Express, MongoDB Atlas (Mongoose), JWT, bcryptjs
- Frontend: React (Vite) - coming soon
- Tools: Git, GitHub, VS Code, Postman

## User roles and permissions
| Role | Permissions |
|------|-------------|
| USER | Register, log in, view active polls, vote once per poll,view own voting status |
| ADMIN | Log in, create / close / delete polls, view results |

## Database collections
See docs/polling-collections-diagram.mmd and docs/collections-diagram.png.
- users, polls (with embedded options), votes (unique index on pollId + userId), revoked_tokens (TTL index)
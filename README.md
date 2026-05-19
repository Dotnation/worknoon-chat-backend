# Worknoon Chat Backend

Real-time chat API for the Worknoon Full-Stack WordPress assessment. It supports authenticated users, role-based access, conversations, messages, read receipts, online status, and Socket.IO events for live chat.

## Tech Stack

- Node.js
- Express
- MongoDB and Mongoose
- JWT authentication
- Socket.IO
- Helmet, CORS, rate limiting

## Features

- Signup and login with JWT
- Roles: `admin`, `agent`, `customer`, `designer`, `merchant`
- Conversation CRUD-style workflow
- Message create, list, edit, soft delete
- Read/unread tracking with `lastReadAt` and message read receipts
- Real-time events for new messages, typing, online/offline status, and read receipts
- Seed script with demo users and an example conversation

## Getting Started

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
```

The API runs on:

```text
http://localhost:5050
```

Health check:

```bash
curl http://localhost:5050/health
```

## Environment Variables

```bash
PORT=5050
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/worknoon_chat
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
```

## Demo Accounts

After running `npm run seed`, use:

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@worknoon.test | Password123! |
| Agent | agent@worknoon.test | Password123! |
| Customer | customer@worknoon.test | Password123! |
| Designer | designer@worknoon.test | Password123! |
| Merchant | merchant@worknoon.test | Password123! |

## REST API

### Auth

```http
POST /api/auth/signup
POST /api/auth/login
GET /api/auth/me
```

Login example:

```bash
curl -X POST http://localhost:5050/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"customer@worknoon.test","password":"Password123!"}'
```

### Users

```http
GET /api/users?role=agent
PATCH /api/users/me
```

`GET /api/users` is available to `admin` and `agent` users.

### Conversations

```http
GET /api/conversations
POST /api/conversations
GET /api/conversations/:conversationId
PATCH /api/conversations/:conversationId/read
DELETE /api/conversations/:conversationId
```

Create conversation example:

```json
{
  "participantIds": ["USER_ID_HERE"],
  "subject": "Question about order WN-2048",
  "type": "buyer_to_agent",
  "productContext": {
    "productId": "sku-classic-chair-001",
    "productName": "Classic Office Chair",
    "orderId": "WN-2048"
  }
}
```

### Messages

```http
GET /api/conversations/:conversationId/messages
POST /api/conversations/:conversationId/messages
PATCH /api/conversations/:conversationId/messages/:messageId
DELETE /api/conversations/:conversationId/messages/:messageId
```

Create message example:

```json
{
  "body": "Hi, is this product available in black?",
  "attachments": []
}
```

## Socket.IO Events

Connect with the JWT:

```js
import { io } from "socket.io-client";

const socket = io("http://localhost:5050", {
  auth: { token: "JWT_TOKEN_HERE" }
});
```

Client emits:

- `conversation:join` with `{ conversationId }`
- `conversation:leave` with `{ conversationId }`
- `typing:start` with `{ conversationId }`
- `typing:stop` with `{ conversationId }`
- `message:read` with `{ conversationId, messageId }`

Client listens:

- `message:new`
- `message:updated`
- `message:deleted`
- `message:read`
- `typing:start`
- `typing:stop`
- `user:online`
- `user:offline`

## Notes and Tradeoffs

- File upload metadata is supported on messages, but binary upload storage is left for a cloud provider such as S3 or Cloudinary.
- Email and push notifications are intentionally left as extension points because the real-time channel already emits the required events.
- Messages are soft-deleted to preserve auditability for support/admin workflows.

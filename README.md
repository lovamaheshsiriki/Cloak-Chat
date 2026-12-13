# CloakChat

CloakChat is a real-time, anonymous chat room web application built with React, Vite, Express, Socket.IO, MongoDB, and Cloudinary. Users receive an anonymous session ID without signing up, create or join rooms using 6-character room codes, exchange real-time text and media messages, and automatically leave behind rooms that expire after inactivity.

---

## Features

- **No-Account Anonymous Identity:** Generates a UUID (`userId`) via `POST /api/users/anonymous` and persists it per browser tab session (`sessionStorage`).
- **6-Character Room Codes:** Creates unique room codes from an unambiguous character set (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`).
- **Real-Time Messaging & Presence:** Instant messaging, live online user count, join/leave notifications, and typing indicators over Socket.IO.
- **Delivery & Read Receipts:** Tracks `deliveredTo` and `readBy` per message in MongoDB and broadcasts live status updates to the room.
- **Secure Media & File Sharing:**
  - Two-step capability-authorized upload flow (single-use, 2-minute TTL capability token issued over an active Socket.IO room session).
  - Deep file inspection: extension/MIME checks, magic-byte verification (`file-type`), UTF-8 control-character checks for `.txt`, ZIP entry scanning (`yauzl`) to block dangerous executables/scripts and path traversal, and OLE compound file checks (`cfb`) for legacy Office files.
  - Stored on Cloudinary under `cloakchat/rooms/<ROOM_CODE>/<images|files>/` with automatic Cloudinary rollback if message creation fails or the socket disconnects mid-upload.
- **Rate Limiting & Security:**
  - HTTP security headers (`helmet`) and origin-restricted CORS (`CLIENT_URL`).
  - Socket text rate limiting: max **10 messages per 10 seconds** per socket.
  - Media upload rate limiting: configurable via `MEDIA_UPLOADS_PER_MINUTE` (default **5 uploads per minute** per socket).
- **Automatic Inactive Room Cleanup:** Background cleanup service monitors room presence and closes rooms once empty past the inactivity timeout.

---

## Tech Stack

### Frontend (`frontend/`)
- **React 19** & **React Router DOM v7**
- **Vite 8** & **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Socket.IO Client** (`socket.io-client`)

### Backend (`backend/`)
- **Node.js** & **Express 5**
- **Socket.IO 4**
- **MongoDB** with **Mongoose 9**
- **Cloudinary** (`cloudinary`) & **Multer** (`multer`, memory storage)
- **Security & Validation:** `helmet`, `cors`, `file-type`, `yauzl`, `cfb`

---

## Project Structure

```text
cloakchat/
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js                          # Express app, Helmet, CORS, routes, /api/health
│   │   ├── server.js                       # HTTP + Socket.IO server, DB & Cloudinary bootstrap
│   │   ├── config/
│   │   │   ├── cloudinary.js               # Cloudinary SDK configuration
│   │   │   └── database.js                 # Mongoose connection via MONGO_URI
│   │   ├── controllers/                    # HTTP request handlers (rooms, users, messages, media)
│   │   ├── middleware/                     # Media upload parsing, capability auth, error/rate middlewares
│   │   ├── models/
│   │   │   ├── Room.js                     # roomCode, status ("active"|"closed"), emptySince, lastActivityAt
│   │   │   └── Message.js                  # roomCode, senderId, type, content, media, deliveredTo, readBy
│   │   ├── routes/                         # /api/rooms, /api/users, /api/messages, /api/media
│   │   ├── services/
│   │   │   ├── cleanupService.js           # Periodic inactive room closer
│   │   │   ├── mediaCapabilityService.js   # Single-use upload capability tokens & upload rate limits
│   │   │   ├── mediaService.js             # Cloudinary stream upload & cleanup
│   │   │   ├── messageService.js           # Message persistence, history, delivery/read updates
│   │   │   ├── presenceService.js          # In-memory room -> userId -> socketIds tracking
│   │   │   ├── roomService.js              # Room creation, join validation, activity/empty tracking
│   │   │   └── userService.js              # Anonymous UUID user creation
│   │   ├── socket/
│   │   │   ├── index.js                    # Socket connection & disconnect cleanup
│   │   │   ├── socketManager.js            # Socket.IO server initialization & CORS
│   │   │   ├── roomSocket.js               # join-room / leave-room handlers
│   │   │   └── chatSocket.js               # send-message, typing, receipts, request-media-upload
│   │   ├── utils/                          # Code/UUID generators, socket validation, rate limiter, logger
│   │   └── validators/                     # Media, message, and room validators
│   └── test/
│       ├── mediaValidationTest.js
│       ├── socketSecurityTest.js
│       └── socketTest.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx                         # React Router routes
        ├── constants/socketEvents.js       # Socket event name constants
        ├── context/                        # ChatContext, RoomContext
        ├── hooks/                          # useChat, useRoom, useSocket
        ├── pages/                          # Home, About, CreateRoomPage, JoinRoomPage, ChatPage, NotFound
        ├── components/
        │   ├── chat/                       # ChatWindow, MessageList, MessageBubble, MessageInput, MediaPreview, TypingIndicator
        │   ├── common/                     # Button, Loader, Modal, Toast
        │   ├── layout/                     # Navbar, Footer
        │   └── room/                       # CreateRoom, JoinRoom, RoomHeader, RoomInfo
        ├── services/
        │   ├── api.js                      # REST API client & multipart media upload
        │   └── socket.js                   # Socket.IO client setup
        └── utils/                          # storage.js, formatTime.js, validators.js
```

---

## Environment Configuration

### 1. Backend (`backend/.env`)
Create `backend/.env` based on `backend/.env.example`:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/cloakchat?retryWrites=true&w=majority
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
MAX_IMAGE_SIZE_MB=10
MAX_FILE_SIZE_MB=25
MEDIA_UPLOADS_PER_MINUTE=5
```

> **Note:** URL-encode any special characters in your MongoDB password (e.g., `#` → `%23`, `%` → `%25`, `@` → `%40`). Also ensure `CLIENT_URL` matches the exact origin your frontend runs on (for example `http://localhost:5173` or `http://localhost:5174` if `5173` is occupied).

### 2. Frontend (`frontend/.env`)
Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## Running Locally

Install dependencies once in both directories:

```powershell
cd backend; npm install
cd ..\frontend; npm install
```

Start the backend and frontend in **two separate terminals**:

### Terminal 1 — Backend (port `5000`)
```powershell
cd backend
npm run dev
```
*(Use `npm start` to run `node src/server.js` without `nodemon`.)*

### Terminal 2 — Frontend (default port `5173`)
```powershell
cd frontend
npm run dev
```

Build and lint commands for the frontend:
```powershell
cd frontend
npm run build
npm run lint
```

---

## Frontend Routes

| Path | Component | Description |
| :--- | :--- | :--- |
| `/` | `Home` | Landing page |
| `/about` | `About` | Information about CloakChat |
| `/create-room` | `CreateRoomPage` | Creates a new anonymous user (if needed) and room |
| `/join-room` | `JoinRoomPage` | Joins an existing active room by code |
| `/chat/:roomCode` | `ChatPage` | Active real-time chat room UI |
| `*` | `NotFound` | 404 fallback page |

---

## REST API Reference

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Body / Headers | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | Health check (`{ success, message }`) |
| `POST` | `/api/users/anonymous` | — | Issues a new anonymous UUID (`userId`) |
| `POST` | `/api/rooms` | — | Creates an active room with a 6-char `roomCode` |
| `POST` | `/api/rooms/join` | JSON: `{ "roomCode": "ABC234" }` | Validates that the room exists and has not expired |
| `GET` | `/api/messages/:roomCode` | — | Validates room status and returns up to the latest 50 messages |
| `POST` | `/api/media/upload` | Header: `X-Upload-Capability: <token>`<br>Multipart: `file`, optional `caption` | Validates capability + file contents, uploads to Cloudinary, saves message, and broadcasts `new-message` |

### Supported Media Formats
- **Images** (default max `10 MB`): `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`
- **Documents / Archives** (default max `25 MB`): `.pdf`, `.txt`, `.zip`, `.doc`, `.xls`, `.ppt`, `.docx`, `.xlsx`, `.pptx`

---

## Socket.IO Events

### Client → Server
| Event | Payload | Purpose |
| :--- | :--- | :--- |
| `join-room` | `{ roomCode, userId }` | Join a room, register presence, and receive `online-count` |
| `leave-room` | — | Leave current room and update presence |
| `send-message` | `{ roomCode?, content, type?: "text" }` | Send a text message (max `2000` chars; 10 msgs / 10s limit) |
| `request-media-upload` | `(acknowledge) => ...` | Request a single-use upload capability token (2-minute TTL) |
| `typing-start` | — | Broadcast typing indicator to other room members |
| `typing-stop` | — | Clear typing indicator |
| `message-delivered` | `{ messageId, roomCode? }` | Mark message delivered for the current user |
| `message-read` | `{ messageId, roomCode? }` | Mark message read for the current user |

### Server → Client
| Event | Payload | Purpose |
| :--- | :--- | :--- |
| `room-joined` | `{ success, roomCode, userId, onlineCount }` | Confirms room join to the caller |
| `room-error` | `{ message }` | Room join/membership validation error |
| `user-joined` | `{ userId }` | Broadcast to other room members on join |
| `user-left` | `{ userId }` | Broadcast to other room members on leave/disconnect |
| `online-count` | `{ count: { onlineCount, userIds } }` | Broadcast updated room presence |
| `new-message` | `{ _id, roomCode, senderId, type, content, media?, createdAt }` | New text or media message broadcast |
| `chat-error` | `{ message }` | Message validation or rate-limit error |
| `user-typing` | `{ userId }` | Typing indicator start |
| `user-stopped-typing` | `{ userId }` | Typing indicator stop |
| `message-delivery-updated` | `{ messageId, userId, deliveredTo }` | Updated delivery receipt list |
| `message-read-updated` | `{ messageId, userId, readBy }` | Updated read receipt list |

---

## Room Lifecycle & Inactivity Cleanup

1. When a room is created (`createRoom`), `emptySince` is set to the creation timestamp and `status` is `"active"`.
2. When a user joins (`joinRoom`), `emptySince` is cleared to `null` and `lastActivityAt` is updated. As long as at least one user remains connected (`onlineCount > 0`), the room stays active.
3. When the last connected user leaves or disconnects (`onlineCount === 0`), `markRoomEmpty` records `emptySince`.
4. Once `INACTIVITY_TIMEOUT` has elapsed while empty:
   - Any join or message-history request immediately sets `status = "closed"` and returns `"Room has expired due to inactivity"`.
   - `cleanupInactiveRooms` (`backend/src/services/cleanupService.js`) runs every **60 seconds** (`CLEANUP_INTERVAL = 60 * 1000`) to close expired empty rooms.

> **Implementation note:** Comments in `backend/src/services/roomService.js` and `backend/src/services/cleanupService.js` describe a 30-minute timeout, while the `INACTIVITY_TIMEOUT` constant in both files is currently `30 * 1000` (30 seconds). Update `INACTIVITY_TIMEOUT` to `30 * 60 * 1000` in both files if you want a 30-minute timeout.

---

## Tests

Standalone Node test scripts live in `backend/test/`:
- `backend/test/mediaValidationTest.js` — tests file validation rules (images, UTF-8 text, ZIP/Office archive checks, dangerous extension blocking).
- `backend/test/socketSecurityTest.js` — tests socket membership checks, room isolation, and capability/rate-limit enforcement.
- `backend/test/socketTest.js` — integration test script for Socket.IO room/messaging events against a running backend.

---

## Deployment Notes

- **Backend:** Deploy on a persistent Node.js host that supports WebSockets and long-lived in-memory state (`presenceService`, `mediaCapabilityService`, `cleanupService`), such as **Render** or **Koyeb** (serverless platforms like Vercel Functions cannot maintain Socket.IO connections or in-memory presence). Allow your host's outbound IPs (or `0.0.0.0/0`) in MongoDB Atlas **Network Access**, and set `CLIENT_URL` to your deployed frontend URL.
- **Frontend:** Deploy `frontend/dist` (`npm run build`) to a static host such as **Vercel**, **Cloudflare Pages**, or **Netlify**, configure `VITE_API_URL` and `VITE_SOCKET_URL`, and enable SPA fallback routing to `index.html` for `/chat/:roomCode` and other client routes.

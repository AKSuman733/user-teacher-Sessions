# Teacher Session Booking API

A REST API backend for a platform where users can book sessions with teachers. Built with Node.js, TypeScript, Express.js, MongoDB, and Mongoose.

## Features

- Create users with unique email validation
- Teachers create available sessions
- Browse available sessions by date (MongoDB Aggregation Pipeline)
- Book available sessions
- Mark booked sessions as complete
- View user session history split into upcoming and completed (MongoDB Aggregation Pipeline)

## Tech Stack

- Node.js
- TypeScript
- Express.js
- MongoDB
- Mongoose

## Prerequisites

- Node.js (v18 or higher recommended)
- MongoDB (local instance or MongoDB Atlas)

## Setup Instructions

### 1. Clone and install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example environment file and update values as needed:

```bash
cp .env.example .env
```

| Variable      | Description                          | Default                                      |
|---------------|--------------------------------------|----------------------------------------------|
| `PORT`        | Server port                          | `3000`                                       |
| `MONGODB_URI` | MongoDB connection string            | `mongodb://localhost:27017/teacher-session-booking` |

### 3. Start MongoDB

Ensure MongoDB is running locally, or update `MONGODB_URI` to point to your MongoDB Atlas cluster.

### 4. Seed sample teachers (optional)

Sessions require existing teachers. Run the seed script to insert sample teacher data:

```bash
npm run seed
```

### 5. Run the application

**Development mode (with hot reload):**

```bash
npm run dev
```

**Production mode:**

```bash
npm run build
npm start
```

The server starts at `http://localhost:3000`.

## API Endpoints

### Health Check

| Method | Endpoint  | Description        |
|--------|-----------|--------------------|
| GET    | `/health` | Server health check |

### Users

| Method | Endpoint              | Description                    |
|--------|-----------------------|--------------------------------|
| POST   | `/users`              | Create a new user              |
| GET    | `/users/:id/sessions` | Get user's upcoming & completed sessions |

### Sessions

| Method | Endpoint                        | Description                          |
|--------|---------------------------------|--------------------------------------|
| POST   | `/sessions`                     | Create a new session for a teacher   |
| GET    | `/sessions/available`           | Get available sessions for a date    |
| POST   | `/sessions/:id/book`            | Book an available session            |
| PATCH  | `/sessions/:id/complete`        | Mark a booked session as complete    |

## API Details

### POST /users

Create a new user. Email must be unique.

**Request body:**

```json
{
  "fullName": "Alice Johnson",
  "email": "alice@example.com",
  "phone": "+1234567890"
}
```

**Responses:** `201 Created` | `400 Bad Request` | `409 Conflict` (duplicate email)

---

### POST /sessions

Create a new session. Default status is `AVAILABLE`.

**Request body:**

```json
{
  "teacherId": "<teacher ObjectId>",
  "startTime": "2026-07-10T10:00:00.000Z",
  "endTime": "2026-07-10T11:00:00.000Z"
}
```

**Responses:** `201 Created` | `400 Bad Request` | `404 Not Found` (teacher)

---

### GET /sessions/available?dateTimestamp={timestamp}

Returns all `AVAILABLE` sessions for the given date. Implemented using MongoDB Aggregation Pipeline.

**Query parameter:** `dateTimestamp` — Unix timestamp in milliseconds for the target date.

**Example:** `GET /sessions/available?dateTimestamp=1752134400000`

**Responses:** `200 OK` | `400 Bad Request`

---

### POST /sessions/:id/book

Book an available session for a user.

**Request body:**

```json
{
  "userId": "<user ObjectId>"
}
```

**Rules:**
- User must exist
- Session must exist
- Only `AVAILABLE` sessions can be booked
- A booked session cannot be booked again

**Responses:** `200 OK` | `400 Bad Request` | `404 Not Found` | `409 Conflict`

---

### PATCH /sessions/:id/complete

Mark a booked session as completed.

**Rules:**
- Session must exist
- Only `BOOKED` sessions can be completed
- Sets status to `COMPLETED` and records `completedAt`

**Responses:** `200 OK` | `400 Bad Request` | `404 Not Found` | `409 Conflict`

---

### GET /users/:id/sessions

Returns all sessions for a user, separated into upcoming and completed. Implemented using MongoDB Aggregation Pipeline.

**Response structure:**

```json
{
  "success": true,
  "data": {
    "upcomingSessions": [],
    "completedSessions": []
  }
}
```

- **Upcoming Sessions:** `BOOKED` sessions with `startTime` in the future
- **Completed Sessions:** Sessions with status `COMPLETED`

**Responses:** `200 OK` | `400 Bad Request` | `404 Not Found`

## Database Schemas

### User
- `fullName`, `email` (unique), `phone`, timestamps

### Teacher
- `fullName`, `email`, `specialization`, `experience`, timestamps

### Session
- `teacherId` (ObjectId), `userId` (ObjectId | null), `startTime`, `endTime`
- `status` (`AVAILABLE` | `BOOKED` | `COMPLETED`), `completedAt`, timestamps

## Postman Collection

Import `postman/Teacher-Session-Booking-API.postman_collection.json` into Postman to test all endpoints.

The collection includes:
- Environment variable `baseUrl` (default: `http://localhost:3000`)
- Auto-saved variables for `userId`, `teacherId`, and `sessionId` from responses

## Project Structure

```
src/
├── app.ts                  # Express app setup
├── server.ts               # Server entry point
├── config/
│   └── env.ts              # Environment configuration
├── controllers/
│   ├── userController.ts
│   └── sessionController.ts
├── middleware/
│   └── errorHandler.ts     # Centralized error handling
├── models/
│   ├── User.ts
│   ├── Teacher.ts
│   └── Session.ts
├── routes/
│   ├── userRoutes.ts
│   └── sessionRoutes.ts
├── scripts/
│   └── seedTeachers.ts     # Sample teacher seed data
└── utils/
    └── errors.ts           # Custom error class
```

## Error Handling

All errors are handled centrally via middleware. Responses follow this format:

```json
{
  "success": false,
  "message": "Error description"
}
```

HTTP status codes used: `200`, `201`, `400`, `404`, `409`, `500`.

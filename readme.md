# Krikbuzz Live

A real-time cricket engagement platform featuring live match
scores, ball-by-ball updates, over predictions, live leaderboards,
fan chat, AI-assisted commentary, and grounded match Q&A.

Built for the AccioJob Full Stack Developer Assessment.

---

## Project Overview

Krikbuzz Live combines real-time sports data with interactive
fan engagement.

The application includes an always-live simulated cricket match,
persistent ball-by-ball records, WebSocket communication,
AI-powered content moderation, and horizontally scalable
backend infrastructure.

---

## Features

### Live Cricket Engine

- Always-live demo cricket match.
- Automatic ball simulation at a configured interval of 2.5 seconds.
- Cricket scoring with runs, wickets, extras, and legal deliveries.
- Automatic innings transitions.
- Target and required run rate calculations.
- Automatic match restart after completion.
- Monotonically increasing ball sequence numbers.
- Persistent ball-by-ball match history.

### Authentication and Authorization

- User registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based access control.
- Separate Fan and Admin privileges.
- Protected administrative simulation endpoints.
- Prevention of unauthorized role escalation.

### Real-Time Communication

- Native WebSocket implementation.
- Match-specific WebSocket rooms.
- Real-time ball broadcasting.
- Automatic replay of missed ball events on reconnection.
- Sequence-based event deduplication.
- WebSocket heartbeat monitoring.
- Backpressure protection.
- Redis Pub/Sub for cross-instance event distribution.

### Predictions and Leaderboard

Fans can predict the total runs scored in an over using
the following prediction buckets:

| Bucket | Predicted Runs |
|--------|----------------|
| 0-5    | 0 to 5 runs    |
| 6-10   | 6 to 10 runs   |
| 11+    | 11 or more     |

Prediction scoring:

| Result | Points |
|--------|--------|
| Correct prediction | 10 |
| Adjacent prediction | 3 |
| Incorrect prediction | 0 |

Additional features:

- One prediction per user per over.
- Prediction locking when the over begins.
- Automatic prediction settlement.
- Live leaderboard updates.
- Recovery of pending predictions.

### Fan Chat

- Real-time match-specific fan chat.
- Persistent chat history.
- AI-powered content moderation.
- Redis-backed distributed rate limiting.
- Maximum five message attempts per user per ten seconds.
- Rejection of abusive and inappropriate content.
- Support for English, Hindi, and Hinglish moderation.

### Artificial Intelligence

Powered by Google Gemini.

#### AI Commentary

- Asynchronous ball-by-ball commentary.
- Commentary based on verified match events.
- AI-assisted selection of factual commentary options.
- Batch processing to reduce API consumption.
- Deterministic fallback commentary.
- Persistent commentary records.

#### Ask the Match

Users can ask questions such as:

- What is the current score?
- What is the current run rate?
- How many wickets have fallen?
- How many runs are required to win?
- Who is the highest scorer in the current innings?
- What happened on the last ball?

Answers are constructed from stored match statistics.

Unsupported questions receive a safe response instead
of fabricated information.

### Horizontal Scaling

- Multiple backend instances.
- Shared MongoDB persistence.
- Redis Pub/Sub event distribution.
- Distributed match locking.
- Shared AI request quota management.
- Primary and replica worker configuration.
- Database-specific Redis namespaces.

---

## Technology Stack

### Backend

| Technology | Purpose |
|------------|---------|
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| MongoDB | Persistent database |
| Mongoose | Database object modeling |
| Redis | Distributed coordination |
| ioredis | Redis client |
| WebSocket (ws) | Real-time communication |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Zod | Request validation |
| Google Gemini | AI capabilities |
| Helmet | HTTP security headers |
| express-rate-limit | API rate limiting |
| dotenv | Environment configuration |

### Frontend

Planned frontend implementation:

- React.js
- Vite
- Tailwind CSS
- Native WebSocket API
- Responsive mobile-first interface

### Testing

- Vitest
- Supertest
- WebSocket integration testing
- Multi-instance cluster testing

---

## System Architecture

The backend follows a modular monolith architecture with
independent functional modules and horizontally scalable
application instances.

```mermaid
flowchart TD
    Client[React Web Client]

    Client -->|REST API| Backend1[Backend Primary]
    Client -->|WebSocket| Backend1

    Client -->|REST API| Backend2[Backend Replica]
    Client -->|WebSocket| Backend2

    Backend1 --> MongoDB[(MongoDB)]
    Backend2 --> MongoDB

    Backend1 <--> Redis[(Redis)]
    Backend2 <--> Redis

    Backend1 --> Workers[Background Workers]
    Workers --> MongoDB
    Workers --> Redis

    Backend1 --> Gemini[Google Gemini AI]
    Backend2 --> Gemini
```

For detailed architectural documentation, refer to
[ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Project Structure

```text
Krickbuzz/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── validators/
│   ├── utils/
│   ├── websocket/
│   ├── workers/
│   ├── scripts/
│   │   ├── createAdmin.js
│   │   ├── websocketLoadTest.js
│   │   ├── chatRateLimitTest.js
│   │   └── clusterTest.js
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
│
├── frontend/          # Planned frontend implementation
├── README.md
└── ARCHITECTURE.md
```

---

## Prerequisites

Ensure the following are available:

- Node.js
- npm
- MongoDB
- Redis instance
- Google Gemini API key
- Git

Docker is not required.

---

## Installation

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd Krickbuzz
```

### Step 2: Install Backend Dependencies

```bash
cd backend
npm install
```

### Step 3: Configure Environment Variables

Linux or macOS:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Update the environment variables with valid credentials.

```env
PORT=4000
NODE_ENV=development
APP_NAME=Krikbuzz Live

MONGODB_URI=mongodb://127.0.0.1:27017/krikbuzz_live

REDIS_URL=rediss://default:PASSWORD@HOST:PORT

JWT_SECRET=REPLACE_WITH_A_SECURE_RANDOM_SECRET
JWT_EXPIRES_IN=7d

CLIENT_URL=http://localhost:5173

DEMO_MATCH_ID=demo
BALL_INTERVAL_MS=2500

PREDICTION_CORRECT_POINTS=10
PREDICTION_ADJACENT_POINTS=3

CHAT_RATE_LIMIT=5
CHAT_RATE_WINDOW_SECONDS=10

GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-3.5-flash-lite

INSTANCE_ID=instance-1
ENABLE_BACKGROUND_WORKERS=true
```

Never commit actual credentials to version control.

Generate a secure JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Step 4: Start the Backend

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

Default backend URL:

```text
http://localhost:4000
```

### Step 5: Verify Backend Health

```bash
curl http://localhost:4000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

---

## REST API Documentation

Base URL:

```text
http://localhost:4000/api
```

### Health

| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /health | Public |

### Authentication

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /auth/signup | Public |
| POST | /auth/login | Public |
| GET | /auth/me | Authenticated |

### Matches

| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /matches | Public |
| GET | /matches/:id | Public |
| GET | /matches/:id/balls?since=0 | Public |

### Predictions

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /matches/:id/predictions | Fan |
| GET | /matches/:id/predictions/me | Fan |
| GET | /matches/:id/leaderboard | Public |

### Chat

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /matches/:id/chat | Fan |
| GET | /matches/:id/chat | Public |

### Artificial Intelligence

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /matches/:id/ask | Public |

### Administration

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /matches/:id/simulate | Admin |

Legacy endpoints without the /api prefix are retained
for backward compatibility.

---

## Example API Requests

### Register a User

```http
POST /api/auth/signup
Content-Type: application/json
```

```json
{
  "name": "Cricket Fan",
  "email": "fan@example.com",
  "password": "SecurePassword123"
}
```

### Login

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "fan@example.com",
  "password": "SecurePassword123"
}
```

Authenticated requests must include:

```http
Authorization: Bearer <JWT_TOKEN>
```

### Submit a Prediction

```http
POST /api/matches/demo/predictions
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

```json
{
  "innings": 1,
  "over": 5,
  "bucket": "6-10"
}
```

The over must not have started.

Over indexes are zero-based.

### Send a Chat Message

```http
POST /api/matches/demo/chat
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

```json
{
  "text": "What an incredible boundary!"
}
```

### Ask the Match

```http
POST /api/matches/demo/ask
Content-Type: application/json
```

```json
{
  "question": "What is the current score?"
}
```

### Simulate a Ball

```http
POST /api/matches/demo/simulate
Authorization: Bearer <ADMIN_JWT_TOKEN>
```

---

## WebSocket API

Connection URL:

```text
ws://localhost:4000/ws?matchId=demo&since=0
```

Query parameters:

| Parameter | Description |
|-----------|-------------|
| matchId | Unique match identifier |
| since | Last received ball sequence number |

Supported events:

| Event | Description |
|-------|-------------|
| connected | Connection acknowledgement |
| ball | New or replayed ball event |
| commentary | Commentary update |
| chat | New approved chat message |
| leaderboard | Updated prediction leaderboard |
| error | WebSocket error |

Example ball event:

```json
{
  "type": "ball",
  "matchId": "demo",
  "seq": 101,
  "cycle": 1,
  "innings": 1,
  "over": 5,
  "ball": 2,
  "batter": "MS Dhoni",
  "bowler": "Mitchell Starc",
  "runs": 6,
  "extraRuns": 0,
  "extraType": "none",
  "isLegal": true,
  "isWicket": false,
  "totalRuns": 48,
  "totalWickets": 2,
  "legalBalls": 32,
  "overs": "5.2",
  "runRate": 9
}
```

The above payload is illustrative.

### Reconnection

Clients should store the last successfully processed
ball sequence number.

For example, after receiving sequence 101:

```text
ws://localhost:4000/ws?matchId=demo&since=101
```

The server replays subsequent stored ball events before
continuing live delivery.

---

## Multi-Instance Deployment

Multiple backend instances can share the same MongoDB
database and Redis instance.

### Primary Instance

Windows PowerShell:

```powershell
$env:PORT="4000"
$env:INSTANCE_ID="instance-1"
$env:ENABLE_BACKGROUND_WORKERS="true"

npm run dev
```

### Replica Instance

Open a separate terminal:

```powershell
$env:PORT="4001"
$env:INSTANCE_ID="instance-2"
$env:ENABLE_BACKGROUND_WORKERS="false"

npm run dev
```

The primary instance runs background workers.

The replica instance serves REST API and WebSocket traffic.

Both instances receive real-time events through Redis Pub/Sub.

---

## Testing

Run the complete automated test suite:

```bash
npm test
```

Run API contract tests:

```bash
npm test -- tests/integration/contract.test.js
```

Run WebSocket integration tests:

```bash
npm test -- tests/integration/websocket.test.js
```

Run the single-instance WebSocket load test:

```bash
node scripts/websocketLoadTest.js
```

Run the Redis chat rate limit test:

```bash
node scripts/chatRateLimitTest.js
```

Run the two-instance cluster test:

```bash
node scripts/clusterTest.js
```

Both backend instances must be running before executing
the cluster test.

### Test Coverage Areas

- Health API.
- Authentication and authorization.
- Cricket scoring.
- Match simulation.
- WebSocket broadcasting.
- WebSocket reconnection.
- Predictions and settlement.
- Leaderboard generation.
- Chat validation and moderation.
- AI commentary.
- Grounded match Q&A.
- API contract compliance.

### Testing Status

The Phase 12 regression target is 189 automated tests.

The cluster test targets 50 simultaneous WebSocket clients
distributed across two backend instances.

Final test counts and measured cluster latency should be
recorded after successful execution.

---

## Security

The application implements:

- JWT authentication.
- bcrypt password hashing.
- Role-based access control.
- Strict request validation.
- HTTP security headers.
- Configurable CORS.
- Authentication rate limiting.
- Distributed chat rate limiting.
- Shared AI quota protection.
- WebSocket payload limits.
- WebSocket backpressure protection.
- Production error sanitization.
- Environment-based credential management.

---

## Known Limitations

- Background worker failover currently requires manual
  intervention.
- Redis Pub/Sub is not a durable message queue.
- Non-ball events do not have the same sequence-based
  replay guarantees as ball events.
- Redis lease-based locking does not provide strict
  fencing guarantees.
- AI availability depends on external provider quotas.
- Batched commentary may arrive after its ball event.
- Large-scale production capacity requires additional
  load testing.
- Frontend implementation and production deployment
  are tracked separately.

---

## Future Enhancements

- Progressive Web App support.
- Offline scorecard.
- Wicket push notifications.
- Voice-based match questions.
- Automatic background worker failover.
- Redis Streams or Kafka for durable event distribution.
- Advanced observability and monitoring.
- CDN-backed frontend deployment.
- Automated CI/CD pipelines.

---

## Author

**Tushar Sharma**

Cloud & Infrastructure Engineer

Developed as part of the AccioJob Full Stack Developer
Assessment.

---

## Project Status

Backend implementation and final validation in progress.

Frontend development and production deployment are
subsequent milestones.
# Krikbuzz Live — System Architecture

## 1. Introduction

Krikbuzz Live is a real-time cricket engagement platform
designed to provide live match information and interactive
fan experiences.

The system combines REST APIs, WebSocket communication,
persistent storage, distributed coordination, and artificial
intelligence within a modular monolith architecture.

---

## 2. Architectural Goals

The primary architectural goals are:

- Low-latency real-time communication.
- Accurate cricket scoring.
- Persistent match history.
- Secure authentication and authorization.
- Reliable WebSocket reconnection.
- Consistent prediction settlement.
- AI-assisted engagement with reduced hallucination risk.
- Horizontal application scalability.
- Maintainable and testable code.

---

## 3. Architecture Decision

### Modular Monolith

The application uses a modular monolith instead of
microservices.

Each functional domain is separated into controllers,
services, models, validators, middleware, and workers.

### Reasons for Choosing a Modular Monolith

- Reduced infrastructure complexity.
- Faster implementation.
- Easier local development.
- Simplified debugging and testing.
- Reduced network communication overhead.
- Centralized application configuration.
- Clear functional separation.
- Ability to scale application instances horizontally.

The modular boundaries allow individual domains to be
extracted into independent services in the future.

---

## 4. High-Level Design

```mermaid
flowchart TD
    User[Cricket Fan]
    Admin[Administrator]

    User --> Client[React Web Application]
    Admin --> Client

    Client -->|HTTPS REST API| Gateway[Application Entry Point]
    Client -->|WebSocket| Gateway

    Gateway --> Primary[Backend Primary Instance]
    Gateway --> Replica[Backend Replica Instance]

    Primary --> Auth[Authentication Module]
    Primary --> Match[Match Module]
    Primary --> Prediction[Prediction Module]
    Primary --> Chat[Chat Module]
    Primary --> AI[AI Module]

    Replica --> MongoDB[(MongoDB)]
    Replica <--> Redis[(Redis)]

    Auth --> MongoDB
    Match --> MongoDB
    Prediction --> MongoDB
    Chat --> MongoDB
    AI --> Gemini[Google Gemini]

    Primary <--> Redis

    Primary --> Workers[Background Workers]

    Workers --> MongoDB
    Workers --> Redis
    Workers --> Gemini
```

The application entry point represents a future reverse
proxy or load balancer in a multi-instance production
deployment.

Local development connects directly to each backend port.

---

## 5. Application Layer Architecture

```mermaid
flowchart TD
    Client[Client Request]
    Client --> Routes
    Routes --> Middleware
    Middleware --> Controllers
    Controllers --> Services
    Services --> Models
    Models --> Database[(MongoDB)]

    Services --> Redis[(Redis)]
    Services --> AI[Gemini AI]
    Services --> Realtime[Realtime Service]

    Realtime --> PubSub[Redis Pub/Sub]
    PubSub --> WS[WebSocket Room Manager]
    WS --> Clients[Connected Clients]
```

### Routes

Define REST API endpoints and associate requests with
the appropriate middleware and controllers.

### Middleware

Responsible for:

- Authentication.
- Authorization.
- Input validation.
- Rate limiting.
- Security enforcement.
- Error handling.

### Controllers

Responsible for:

- Receiving validated requests.
- Extracting request parameters.
- Calling business logic services.
- Returning HTTP responses.

### Services

Contain business logic such as:

- Authentication.
- Match management.
- Cricket simulation.
- Prediction settlement.
- Chat moderation.
- Leaderboard calculation.
- AI commentary.
- Match Q&A.
- Real-time event publication.

### Models

Define MongoDB document structures, indexes, validation
rules, and persistence behavior.

### Workers

Execute asynchronous background operations independently
of incoming HTTP requests.

---

## 6. Backend Entry Points

### server.js

Responsible for application lifecycle management.

Startup sequence:

1. Load environment configuration.
2. Connect to MongoDB.
3. Connect to Redis.
4. Initialize database indexes.
5. Initialize the demo match.
6. Initialize the WebSocket server.
7. Subscribe to Redis Pub/Sub.
8. Start the HTTP server.
9. Start background workers if enabled.

Shutdown sequence:

1. Stop background workers.
2. Close Redis Pub/Sub subscriptions.
3. Close WebSocket connections.
4. Close the HTTP server.
5. Disconnect Redis clients.
6. Disconnect MongoDB.

### app.js

Responsible for configuring the Express application.

Responsibilities include:

- Security middleware.
- CORS configuration.
- Request body parsing.
- Request logging, where configured.
- REST API route registration.
- Not-found handling.
- Centralized error handling.

Separating app.js from server.js enables integration
testing without starting the complete production server.

---

## 7. Functional Modules

| Module | Responsibility |
|--------|----------------|
| Authentication | Registration, login, JWT |
| Match | Match retrieval and score management |
| Simulation | Ball generation and innings transitions |
| WebSocket | Connections, rooms, replay and broadcasting |
| Predictions | Prediction submission and settlement |
| Leaderboard | User ranking and points aggregation |
| Chat | Message storage and fan communication |
| Moderation | AI-assisted content classification |
| Commentary | Asynchronous factual commentary |
| Match Q&A | Grounded question answering |
| Pub/Sub | Cross-instance event distribution |
| Distributed Locking | Match operation coordination |
| AI Rate Limiting | Shared provider quota protection |

---

## 8. Database Architecture

MongoDB is used as the primary persistent database.

Redis is used for temporary distributed coordination
and real-time event distribution.

### Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ PREDICTION : submits
    USER ||--o{ CHAT : sends
    MATCH ||--o{ BALL : contains
    MATCH ||--o{ PREDICTION : receives
    MATCH ||--o{ CHAT : contains

    USER {
        ObjectId id PK
        string name
        string email UK
        string password
        string role
        datetime createdAt
    }

    MATCH {
        ObjectId id PK
        string matchId UK
        string title
        string status
        int totalOvers
        int currentInnings
        int target
        int lastSeq
        int cycle
        boolean isDemo
    }

    BALL {
        ObjectId id PK
        string matchId FK
        int seq
        int cycle
        int innings
        int over
        int ball
        int runs
        int extraRuns
        boolean isLegal
        boolean isWicket
        int totalRuns
        int totalWickets
        string commentary
    }

    PREDICTION {
        ObjectId id PK
        ObjectId userId FK
        string matchId FK
        int cycle
        int innings
        int over
        string bucket
        int actualRuns
        int points
        string status
    }

    CHAT {
        ObjectId id PK
        ObjectId userId FK
        string matchId FK
        string name
        string text
        string moderationStatus
        datetime createdAt
    }
```

The relationships are logical application-level
relationships rather than relational database constraints.

---

## 9. Database Collections

### 9.1 Users

Stores registered user information.

Important fields:

- name
- email
- password
- role
- createdAt
- updatedAt

Constraints:

- Unique email address.
- Password excluded from normal query results.
- Default role is fan.
- Administrative privileges cannot be assigned through
  public registration.

### 9.2 Matches

Stores match metadata and current match state.

Important fields:

- matchId
- title
- teamA
- teamB
- venue
- format
- status
- totalOvers
- currentInnings
- innings
- target
- lastSeq
- cycle
- isDemo
- result

Each innings stores:

- Batting team.
- Bowling team.
- Total runs.
- Total wickets.
- Legal deliveries.
- Extras.
- Batter indexes.
- Free-hit state.
- Completion status.

### 9.3 Balls

Stores individual delivery events.

Important fields:

- matchId
- seq
- cycle
- innings
- over
- ball
- batter
- bowler
- runs
- extraRuns
- extraType
- isLegal
- isWicket
- totalRuns
- totalWickets
- legalBalls
- overs
- runRate
- freeHit
- inningsCompleted
- matchCompleted
- commentary
- commentaryStatus
- commentarySource
- matchState

The matchState field stores a recovery snapshot for
reconciling interrupted match state updates.

### 9.4 Predictions

Stores individual user predictions.

Important fields:

- userId
- matchId
- cycle
- innings
- over
- bucket
- actualRuns
- actualBucket
- points
- status
- settledAt

Prediction states:

- pending
- settled
- cancelled

### 9.5 Chat

Stores approved fan chat messages.

Important fields:

- matchId
- userId
- name
- text
- moderationStatus
- createdAt

Rejected messages are not persisted as approved chat
messages and are not broadcast to other users.

---

## 10. Database Indexing Strategy

| Collection | Index | Purpose |
|------------|-------|---------|
| User | email, unique | Authentication lookup |
| Match | matchId, unique | Match identification |
| Match | status | Match filtering |
| Ball | matchId + seq, unique | Ordered replay |
| Ball | matchId + cycle + innings + over | Over settlement |
| Ball | matchId + commentaryStatus + seq | Commentary processing |
| Prediction | userId + matchId + cycle + innings + over, unique | Duplicate prevention |
| Prediction | matchId + cycle + innings + over + status | Settlement |
| Prediction | matchId + status + userId | Leaderboard |
| Chat | matchId + createdAt + _id | Chat history |

Indexes support common query patterns while reducing
unnecessary collection scans.

---

## 11. Authentication Architecture

```mermaid
sequenceDiagram
    participant C as Client
    participant A as Auth Controller
    participant S as Auth Service
    participant D as MongoDB

    C->>A: Signup request
    A->>S: Validated user data
    S->>D: Check existing email
    S->>S: Hash password using bcrypt
    S->>D: Create fan account
    S->>S: Generate JWT
    S-->>A: Token and sanitized user
    A-->>C: HTTP 201
```

### Authentication Flow

1. The user submits credentials.
2. Input is validated using Zod.
3. Passwords are hashed using bcrypt.
4. User information is persisted.
5. A signed JWT is generated.
6. The client receives a token and sanitized user object.

### Authorization Flow

1. The client sends a bearer token.
2. Authentication middleware verifies the token.
3. The corresponding user is retrieved from MongoDB.
4. Authorization middleware verifies the user's role.
5. Authorized requests proceed to the controller.

### Roles

| Role | Permissions |
|------|-------------|
| Fan | Predictions, chat and authenticated fan operations |
| Admin | Administrative simulation operations |
| Public | Read match information and public endpoints |

The current role is obtained from the database rather
than trusting a role supplied by the client.

---

## 12. Cricket Simulation Engine

The simulation engine is responsible for generating
cricket delivery events.

```mermaid
flowchart TD
    Start[Simulator Tick]
    Start --> Lock[Acquire Distributed Match Lock]
    Lock --> Load[Load Match State]
    Load --> Recover[Recover Incomplete State if Required]
    Recover --> Completed{Match Completed?}

    Completed -->|Yes| Reset[Reset Demo Cycle]
    Completed -->|No| Generate[Generate Delivery]

    Reset --> Generate

    Generate --> Score[Apply Cricket Scoring Rules]
    Score --> Innings{Innings Completed?}

    Innings -->|Yes| Transition[Update Innings or Match Result]
    Innings -->|No| Sequence[Increment Ball Sequence]

    Transition --> Sequence
    Sequence --> Persist[Persist Ball Event]
    Persist --> Save[Save Updated Match State]
    Save --> Publish[Publish Ball Event]
    Publish --> Prediction[Process Prediction Settlement]
    Prediction --> Release[Release Match Lock]
    Release --> Next[Schedule Next Delivery]
```

### Cricket Rules

The scoring engine handles:

- Legal deliveries.
- Wide deliveries.
- No-ball deliveries.
- Runs and extras.
- Wickets.
- Strike rotation.
- Free-hit state.
- Over completion.
- Innings completion.
- Chase completion.
- Match result calculation.

### Overs Calculation

Overs are represented using cricket notation rather than
decimal arithmetic.

```text
Completed overs = floor(legalBalls / 6)

Remaining balls = legalBalls % 6
```

Example:

```text
32 legal deliveries = 5.2 overs
```

### Run Rate

```text
Run Rate = Total Runs × 6 / Legal Deliveries
```

### Required Run Rate

```text
Required Run Rate = Remaining Runs × 6 / Remaining Balls
```

### Demo Match Lifecycle

The demo match uses the identifier:

```text
demo
```

The simulator attempts to generate deliveries every
2.5 seconds under normal operating conditions.

When a match completes:

1. The match cycle increments.
2. Innings are reset.
3. The next simulated match begins.
4. Ball sequence numbers continue increasing.

Sequence numbers are not reset between demo cycles.

External dependency delays can affect the actual
delivery interval.

---

## 13. Real-Time WebSocket Architecture

```mermaid
flowchart LR
    Simulator[Simulation Engine]
    Simulator --> Database[(MongoDB)]
    Simulator --> Realtime[Realtime Service]
    Realtime --> Publisher[Redis Publisher]
    Publisher --> Channel[Redis Pub/Sub Channel]

    Channel --> Subscriber1[Primary Subscriber]
    Channel --> Subscriber2[Replica Subscriber]

    Subscriber1 --> Room1[Primary Match Room]
    Subscriber2 --> Room2[Replica Match Room]

    Room1 --> Clients1[Connected Clients]
    Room2 --> Clients2[Connected Clients]
```

### Room Management

WebSocket connections are grouped by match identifier.

Each backend instance maintains its own local room map.

Redis Pub/Sub distributes events to all subscribed
backend instances.

Each instance broadcasts received events to the
appropriate local match room.

### Supported Event Types

- connected
- ball
- commentary
- chat
- leaderboard
- error

### Connection Protection

The WebSocket implementation includes:

- Payload size limits.
- Heartbeat monitoring.
- Dead connection cleanup.
- Buffered data limits.
- Sequence-based deduplication.
- Replay buffering.

---

## 14. WebSocket Reconnection and Replay

```mermaid
sequenceDiagram
    participant C as Client
    participant W as WebSocket Server
    participant D as MongoDB
    participant R as Redis Pub/Sub

    C->>W: Connect with matchId and since
    W->>D: Validate match
    W->>W: Join room in replay mode
    W->>D: Read latest sequence watermark
    W-->>C: Connected acknowledgement

    R-->>W: Incoming live ball
    W->>W: Buffer live event

    W->>D: Fetch missed balls up to watermark
    D-->>W: Ordered ball events
    W-->>C: Replay missed balls

    W->>W: Sort and deduplicate buffered events
    W-->>C: Flush buffered live balls
    W->>W: Switch to live mode

    R-->>W: New live event
    W-->>C: Deliver live event
```

### Replay Strategy

The client provides the last successfully processed
sequence number.

The server:

1. Validates the match.
2. Joins the match room in replay mode.
3. Captures the latest persisted sequence.
4. Retrieves missed events in ordered batches.
5. Buffers incoming live events during replay.
6. Removes duplicate sequence numbers.
7. Flushes buffered events in sequence order.
8. Continues live broadcasting.

This reduces the race condition between historical
replay and incoming live events.

### Sequence Guarantees

Ball sequence numbers are monotonically increasing
within a match identifier.

A unique MongoDB index prevents duplicate persisted
ball sequence numbers.

Clients should also ignore already processed sequences.

Detected sequence gaps require reconnection and replay.

---

## 15. Prediction Engine

```mermaid
flowchart TD
    User[Fan Prediction]
    User --> Auth[Authentication and Authorization]
    Auth --> Validate[Validate Prediction]
    Validate --> Lock[Acquire Match Lock]
    Lock --> Match[Read Current Match State]

    Match --> Started{Over Started?}

    Started -->|Yes| Reject[Reject Prediction]
    Started -->|No| Duplicate{Existing Prediction?}

    Duplicate -->|Yes| Reject
    Duplicate -->|No| Store[Store Pending Prediction]

    Store --> Wait[Wait for Over Completion]
    Wait --> Calculate[Calculate Actual Over Runs]
    Calculate --> Bucket[Determine Actual Bucket]
    Bucket --> Points[Calculate Points]
    Points --> Settle[Settle Prediction]
    Settle --> Leaderboard[Update Leaderboard]
    Leaderboard --> Broadcast[Broadcast Leaderboard Event]
```

### Prediction Rules

- Only authenticated fans can submit predictions.
- Predictions are associated with match cycle, innings,
  and over.
- One prediction is allowed per user per over.
- Predictions are rejected once the first delivery of
  the over occurs.
- Completed overs trigger prediction settlement.

### Scoring Rules

```text
Correct bucket: 10 points

Adjacent bucket: 3 points

Incorrect bucket: 0 points
```

### Consistency

The distributed match lock coordinates prediction
submission with ball simulation.

A unique database index provides additional duplicate
prediction protection.

Pending prediction recovery handles interrupted
settlement operations.

Incomplete overs at innings completion can have their
remaining predictions cancelled.

---

## 16. Leaderboard Architecture

The leaderboard is derived from settled predictions
using MongoDB aggregation.

```mermaid
flowchart LR
    Predictions[(Settled Predictions)]
    Predictions --> Group[Group by User]
    Group --> Sum[Calculate Total Points]
    Sum --> Join[Retrieve User Details]
    Join --> Sort[Sort by Points and Correct Predictions]
    Sort --> Rank[Assign Rank]
    Rank --> Result[Leaderboard Response]
```

Leaderboard ranking uses:

1. Total prediction points.
2. Number of correct predictions.
3. Deterministic user identifier ordering.

The resulting leaderboard is returned through REST APIs
and broadcast when settlement changes rankings.

---

## 17. Fan Chat Architecture

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant R as Redis
    participant G as Gemini AI
    participant D as MongoDB
    participant W as WebSocket Clients

    C->>A: Send chat message
    A->>A: Authenticate and validate
    A->>R: Check distributed rate limit

    alt Rate limit exceeded
        A-->>C: HTTP 429
    else Request allowed
        A->>G: Moderate message

        alt Message rejected
            A-->>C: HTTP 422
        else Message approved
            A->>D: Persist chat message
            A->>R: Publish chat event
            R-->>W: Broadcast approved message
            A-->>C: HTTP 201
        end
    end
```

### Distributed Rate Limiting

The chat module uses a Redis sorted-set sliding window.

Configuration:

```text
Maximum attempts: 5
Window duration: 10 seconds
```

Redis Lua scripts perform the rate-limit operation
atomically.

Redis server time is used to avoid differences between
application instance clocks.

### Moderation Policy

The AI moderation module evaluates messages for:

- Targeted abuse.
- Harassment.
- Hate speech.
- Threats.
- Severe abusive profanity.
- Malicious spam.
- Scams.

Normal cricket criticism, harmless jokes, and fan
rivalry are permitted.

The moderation system fails closed when the AI service
is unavailable.

---

## 18. Artificial Intelligence Architecture

```mermaid
flowchart TD
    Commentary[Commentary Module]
    Moderation[Moderation Module]
    Ask[Ask the Match Module]

    Commentary --> AIService[Shared AI Service]
    Moderation --> AIService
    Ask --> AIService

    AIService --> Quota[Distributed AI Rate Limiter]
    Quota --> Redis[(Redis)]
    Quota --> Gemini[Google Gemini]

    Gemini --> Validation[Response Validation]
    Validation --> Result[Domain-Specific Result]
```

All AI capabilities use a shared AI service.

The shared service provides:

- Gemini client initialization.
- Request timeout handling.
- JSON response parsing.
- Shared request quota enforcement.
- Centralized provider communication.

Domain services validate AI responses before using them.

---

## 19. AI Commentary Architecture

```mermaid
flowchart TD
    Ball[Persisted Ball Event]
    Ball --> Pending[Pending Commentary]
    Pending --> Worker[Commentary Worker]
    Worker --> Batch[Fetch Pending Ball Batch]
    Batch --> Options[Generate Verified Commentary Options]
    Options --> Gemini[AI Selects Commentary]
    Gemini --> Validate{Valid Response?}

    Validate -->|Yes| Selected[Selected Factual Commentary]
    Validate -->|No| Fallback[Deterministic Fallback]

    Selected --> Store[Persist Commentary]
    Fallback --> Store

    Store --> Broadcast[Publish Commentary Event]
```

### Asynchronous Processing

AI commentary is processed independently of the
simulation engine.

The simulator does not wait for Gemini to generate
commentary before continuing normal ball processing.

### Batch Processing

Current batch configuration:

```text
Batch size: 6 balls
Polling interval: 15 seconds
```

Batching reduces the number of external AI requests.

Processing delays can create a temporary commentary
backlog.

### Hallucination Prevention

Commentary options are generated from verified ball data.

Gemini selects an appropriate option instead of freely
inventing match events.

If Gemini returns an invalid response or is unavailable,
the system uses deterministic factual commentary.

This prioritizes factual accuracy over unrestricted
creative commentary.

---

## 20. Ask the Match Architecture

```mermaid
flowchart TD
    Question[User Question]
    Question --> Stats[Retrieve Stored Match Statistics]
    Stats --> Intent[AI Intent Classification]
    Intent --> Validation{Supported Intent?}

    Validation -->|Yes| Builder[Deterministic Answer Builder]
    Validation -->|No| Unsupported[Unsupported Question Response]

    Builder --> Answer[Grounded Answer]
```

### Supported Intents

- SCORE
- RUN_RATE
- WICKETS
- CHASE
- TOP_SCORER
- LAST_BALL
- RECENT_BALLS
- PLAYER_RUNS
- MATCH_RESULT
- EXTRAS
- UNSUPPORTED

### Grounding Strategy

The application retrieves match statistics from MongoDB.

Gemini is used to classify the user's question.

The final answer is constructed using deterministic
application logic and stored match statistics.

The model does not independently invent scores, wickets,
player statistics, or match results.

Player statistics currently focus on the active innings.

Unsupported questions receive:

```text
I don't have enough match data to answer that question.
```

---

## 21. Redis Architecture

Redis supports multiple distributed responsibilities.

| Responsibility | Mechanism |
|----------------|-----------|
| Real-time broadcasting | Pub/Sub |
| Match concurrency | Distributed lease locks |
| Chat rate limiting | Sorted sets and Lua |
| AI rate limiting | Sorted sets and Lua |

### Redis Namespacing

Database-specific namespaces isolate match locks and
event channels between environments.

Example:

```text
krikbuzz:krikbuzz_live:lock:match:demo

krikbuzz:krikbuzz_live:realtime:events
```

Test databases use separate match lock namespaces.

This prevents integration tests operating on different
MongoDB databases from unnecessarily competing for the
same match lock.

The AI quota remains shared to protect provider usage.

---

## 22. Distributed Match Locking

```mermaid
sequenceDiagram
    participant A as Instance A
    participant R as Redis
    participant B as Instance B

    A->>R: SET lock tokenA NX PX 30000
    R-->>A: OK

    B->>R: SET lock tokenB NX PX 30000
    R-->>B: Lock unavailable

    A->>A: Execute match operation
    A->>R: Renew lease if required
    A->>R: Release lock if token matches
    R-->>A: Released
```

### Lock Configuration

```text
Lease duration: 30 seconds
Renewal interval: 10 seconds
```

Each lock acquisition uses a unique ownership token.

The lock is acquired using Redis SET with NX and PX.

Lua scripts ensure that only the matching owner token
can renew or release the lock.

### Protected Operations

- Ball simulation.
- Prediction submission.
- Prediction recovery.

### Limitations

The current implementation uses renewable Redis leases.

It does not implement strict fencing tokens.

A prolonged process pause or Redis connectivity failure
can cause lease ownership to expire while an operation
is still executing.

Database uniqueness constraints provide additional
protection, but strict distributed consistency would
require further improvements.

---

## 23. Shared AI Quota Management

Multiple application instances share a Redis-backed
AI request rate limiter.

Current application configuration:

```text
Maximum AI requests: 12
Window: 60 seconds
```

The quota is shared across:

- AI commentary.
- Chat moderation.
- Ask the Match.

This reduces the risk of exceeding the provider's
configured request limits.

The application-side limit does not guarantee compliance
with all provider-specific daily or token-based quotas.

---

## 24. Background Workers

### Simulator Worker

Responsibilities:

- Generate deliveries.
- Update match state.
- Persist ball events.
- Publish real-time ball updates.
- Trigger prediction settlement.

### Commentary Worker

Responsibilities:

- Retrieve pending commentary records.
- Generate factual commentary options.
- Process AI requests in batches.
- Persist and broadcast commentary.

### Prediction Recovery Worker

Responsibilities:

- Identify pending predictions.
- Recover missed settlements.
- Cancel predictions for incomplete ended innings.
- Publish updated leaderboards where required.

### Worker Ownership

Only the designated primary backend instance runs
background workers.

Replica instances serve REST API and WebSocket requests.

Configuration:

```env
ENABLE_BACKGROUND_WORKERS=true
```

Replica configuration:

```env
ENABLE_BACKGROUND_WORKERS=false
```

Automatic primary election is not currently implemented.

---

## 25. Horizontal Scaling Architecture

```mermaid
flowchart TD
    Fans[Connected Cricket Fans]
    Fans --> LB[Load Balancer]

    LB --> B1[Backend Instance 1]
    LB --> B2[Backend Instance 2]
    LB --> B3[Backend Instance N]

    B1 --> MongoDB[(Shared MongoDB)]
    B2 --> MongoDB
    B3 --> MongoDB

    B1 <--> Redis[(Shared Redis)]
    B2 <--> Redis
    B3 <--> Redis

    B1 --> Workers[Designated Background Workers]
```

The above diagram represents the intended production
scaling architecture.

The implemented local cluster configuration supports
multiple application instances sharing MongoDB and Redis.

### Scaling Benefits

- WebSocket connections distributed across instances.
- REST API requests distributed across instances.
- Shared authentication and match data.
- Cross-instance real-time broadcasting.
- Distributed rate limiting.
- Coordinated match operations.

WebSocket connections remain attached to their selected
instance until disconnected.

Reconnecting clients can connect to another instance
and replay missed ball events from MongoDB.

---

## 26. Scaling to 100,000 Concurrent Fans

This section describes a proposed future production
architecture rather than verified current capacity.

```mermaid
flowchart TD
    Users[100000 Concurrent Fans]
    Users --> CDN[CDN and WAF]
    CDN --> LB[Load Balancer]

    LB --> API[Stateless REST API Pool]
    LB --> WS[WebSocket Server Pool]

    API --> Cache[(Redis Cache)]
    API --> DB[(MongoDB Cluster)]

    Workers[Dedicated Match Workers] --> DB
    Workers --> Stream[Durable Event Stream]

    Stream --> Fanout[Event Distribution Layer]
    Fanout --> WS

    AIWorkers[Dedicated AI Workers] --> Gemini[Gemini AI]
    AIWorkers --> Stream
```

### Proposed Improvements

#### Application Layer

- Separate REST API and WebSocket server pools.
- Horizontal autoscaling.
- Connection-aware load balancing.
- Resource-based instance sizing.

#### Data Layer

- MongoDB replica sets.
- Read replicas where appropriate.
- Query optimization.
- Match-based partitioning where required.
- Historical ball data retention policies.

#### Event Distribution

- Redis Streams or Kafka for durable event delivery.
- Partition events by match identifier.
- Preserve ordering within each match.
- Independent event consumers.

#### AI Layer

- Dedicated AI processing workers.
- Queue-based request scheduling.
- Provider quota management.
- Circuit breakers and retry policies.

#### Infrastructure

- CDN for static frontend assets.
- TLS termination.
- Web Application Firewall.
- Centralized monitoring.
- Automated deployment pipelines.

### Illustrative Capacity Calculation

Assuming:

```text
Concurrent fans: 100,000

Average ball interval: 2.5 seconds

Illustrative ball event size: 1 KB
```

Estimated ball message deliveries:

```text
100,000 / 2.5 = 40,000 deliveries per second
```

Estimated application payload bandwidth:

```text
40,000 × 1 KB = approximately 40 MB/s
```

Equivalent to approximately 320 Mbps before protocol
overhead and additional chat, commentary, and leaderboard
traffic.

These figures are planning estimates, not benchmark
results.

Actual server counts must be determined through load
testing and resource utilization measurements.

---

## 27. Fault Tolerance and Recovery

| Failure Scenario | Current Recovery Strategy |
|------------------|---------------------------|
| Client disconnection | Reconnect using last ball sequence |
| Duplicate ball event | Sequence deduplication |
| Duplicate prediction | Unique database index |
| Interrupted match update | Persisted ball state snapshot |
| Interrupted prediction settlement | Recovery worker |
| AI commentary failure | Deterministic fallback |
| AI moderation failure | Reject request safely |
| AI question failure | Safe unsupported response |
| Redis lock contention | Reject conflicting operation |
| Primary worker failure | Manual primary reassignment |
| Redis Pub/Sub event loss | Ball replay through MongoDB |

Redis Pub/Sub does not persist events.

Ball events can be recovered from MongoDB, while chat,
commentary, and leaderboard state may require REST API
refreshes after reconnection.

---

## 28. Security Architecture

### Authentication Security

- JWT signature verification.
- Token expiration.
- Password hashing.
- Sanitized user responses.

### Authorization Security

- Database-backed user role verification.
- Protected administrative endpoints.
- Prevention of public role escalation.

### Input Security

- Zod validation.
- Strict request schemas.
- Request body size limits.
- WebSocket payload limits.

### API Security

- Helmet security headers.
- Configurable CORS.
- Authentication rate limiting.
- Distributed chat rate limiting.
- Centralized error handling.

### AI Security

- User input treated as untrusted content.
- Structured response validation.
- Deterministic factual answer construction.
- Restricted commentary selection.
- Safe failure behavior.

### Credential Security

- Environment-based secrets.
- Git exclusion of actual environment files.
- No hardcoded API keys or database passwords.

Production deployments should additionally configure
HTTPS, secure reverse proxies, appropriate proxy trust
settings, monitoring, and secret rotation.

---

## 29. Testing Architecture

```mermaid
flowchart TD
    Tests[Automated Testing]
    Tests --> Unit[Unit Tests]
    Tests --> Integration[Integration Tests]
    Tests --> Contract[API Contract Tests]
    Tests --> Realtime[WebSocket Tests]
    Tests --> Cluster[Cluster Verification]

    Unit --> Logic[Business Logic]
    Integration --> API[REST API and Database]
    Contract --> Compliance[Assessment Compliance]
    Realtime --> Replay[Broadcasting and Replay]
    Cluster --> Scaling[Cross-Instance Distribution]
```

### Unit Testing

Covers isolated application logic including:

- Cricket scoring.
- Prediction points.
- Input validation.
- Commentary selection.
- Match answer construction.

### Integration Testing

Covers interactions between:

- Express routes.
- Authentication middleware.
- Business logic services.
- MongoDB persistence.
- Redis coordination.
- WebSocket connections.

### API Contract Testing

Verifies mandatory assessment endpoints, response
structures, validation, and authorization behavior.

### Cluster Testing

The cluster verification script targets:

- Two backend instances.
- Twenty-five WebSocket clients per instance.
- Fifty total simultaneous clients.
- Five consecutive ball events.
- Duplicate delivery detection.
- First-to-last client fanout spread below one second.

Fanout spread is not equivalent to complete
persistence-to-client latency.

Final results must be recorded from actual test execution.

---

## 30. Deployment Architecture

### Local Development

```text
Frontend: localhost:5173

Primary Backend: localhost:4000

Replica Backend: localhost:4001

MongoDB: localhost:27017

Redis: Shared configured Redis instance
```

### Proposed Production Deployment

```mermaid
flowchart TD
    User[User Browser]
    User --> Frontend[Frontend Hosting]
    Frontend -->|HTTPS and WSS| Proxy[Reverse Proxy]

    Proxy --> Backend1[Backend Primary]
    Proxy --> Backend2[Backend Replica]

    Backend1 --> MongoDB[(Managed MongoDB)]
    Backend2 --> MongoDB

    Backend1 <--> Redis[(Managed Redis)]
    Backend2 <--> Redis

    Backend1 --> Gemini[Google Gemini]
    Backend2 --> Gemini
```

Production requirements:

- HTTPS for REST API communication.
- WSS for WebSocket communication.
- WebSocket upgrade support.
- Long-lived connection support.
- Shared persistent database.
- Shared Redis configuration.
- Secure environment variables.
- Exactly one designated primary worker instance.

Production hosting is a separate deployment milestone.

---

## 31. Architectural Trade-offs

| Decision | Benefit | Trade-off |
|----------|---------|-----------|
| Modular monolith | Simpler development | Less independent module scaling |
| Native WebSocket | Low protocol overhead | Custom reconnection logic |
| MongoDB | Flexible persistent documents | Application-managed consistency |
| Redis Pub/Sub | Fast event distribution | Non-durable delivery |
| Distributed lease locks | Cross-instance coordination | No strict fencing |
| Single worker primary | Avoids duplicate simulation | Manual failover |
| AI batching | Reduced request consumption | Commentary delay |
| Deterministic AI answers | Reduced hallucination risk | Limited question flexibility |

---

## 32. Future Architecture Improvements

- Automatic leader election.
- Durable event streaming.
- Transactional outbox pattern.
- Stronger distributed locking with fencing.
- MongoDB transactional consistency where supported.
- Dedicated AI processing queues.
- Improved commentary backlog management.
- Shared authentication API rate limiting.
- Distributed tracing.
- Prometheus and Grafana monitoring.
- CI/CD automation.
- Infrastructure autoscaling.
- Advanced load and resilience testing.

---

## 33. Conclusion

Krikbuzz Live demonstrates a modular backend architecture
for real-time cricket engagement.

The system combines persistent cricket simulation,
WebSocket broadcasting, distributed coordination,
prediction settlement, AI-assisted commentary, moderated
fan communication, and grounded question answering.

The architecture provides a foundation for horizontal
scaling while maintaining a manageable development and
deployment model.

Future improvements focus on stronger distributed
consistency, durable event delivery, automatic failover,
and verified production-scale capacity.

---

## Author

Tushar Sharma

Cloud & Infrastructure Engineer

Krikbuzz Live — AccioJob Full Stack Developer Assessment
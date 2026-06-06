# Prestige Club Backend Task

A backend service for a simplified user matching system.

The service allows creating users, listing users, and finding the top 3 most compatible users based on city, age, shared goals, and self-growth score.

---

## Tech Stack

- Node.js 20+
- TypeScript
- Fastify
- PostgreSQL
- Prisma ORM
- Docker & Docker Compose
- Zod
- Swagger / OpenAPI
- Vitest

---

## Features

- Create a user
- Retrieve all users
- Get top 3 compatible users for a given user
- Explainable compatibility scoring
- Request validation
- Swagger API documentation
- Unit tests for matching logic
- Integration tests for API routes
- Dockerized setup

---

## Project Structure

```txt
.
├── prisma
│   ├── migrations
│   └── schema.prisma
├── src
│   ├── app.ts
│   ├── server.ts
│   ├── lib
│   │   └── prisma.ts
│   └── modules
│       └── users
│           ├── __tests__
│           │   ├── matching.test.ts
│           │   └── user.routes.test.ts
│           ├── matching.ts
│           ├── user.routes.ts
│           ├── user.service.ts
│           └── user.validation.ts
├── Dockerfile
├── docker-compose.yml
├── package.json
├── tsconfig.json
└── README.md
```

---

## Environment Variables

Create a `.env` file in the root directory:

```env
DATABASE_URL="postgresql://postgres:postgres@postgres:5432/prestige_club?schema=public"
PORT=3000
```

`postgres` is used as the database host because the API and database run in the same Docker Compose network.

---

## How to Run

Start the project:

```bash
docker compose up --build
```

Run database migrations:

```bash
docker compose exec api npx prisma migrate dev --name init
```

The API will be available at:

```txt
http://localhost:3000
```

Swagger documentation:

```txt
http://localhost:3000/docs
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/users` | Create a new user |
| GET | `/users` | Retrieve all users |
| GET | `/users/:id/match` | Get top 3 compatible users |

---

## User Model

```prisma
model User {
  id              String         @id @default(uuid()) @db.Uuid
  name            String
  age             Int
  city            String
  educationLevel  EducationLevel
  goals           String[]
  scoreSelfGrowth Float
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt

  @@index([city])
  @@index([age])
  @@index([city, age])
  @@map("users")
}
```

Education level values:

```txt
HIGH_SCHOOL
BACHELOR
MASTER
PHD
OTHER
```

---

## Example Request

```bash
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Ali",
    "age": 28,
    "city": "Tehran",
    "educationLevel": "BACHELOR",
    "goals": ["career", "fitness", "networking"],
    "score_selfGrowth": 82
  }'
```

---

## Compatibility Score Logic

The compatibility score is calculated from `0` to `100`.

```txt
S = 0.2 * CityScore
  + 0.2 * AgeScore
  + 0.3 * GoalsScore
  + 0.3 * SelfGrowthScore
```

### City Score - 20%

```txt
CityScore = 100 if both users are in the same city
CityScore = 0 otherwise
```

### Age Score - 20%

```txt
ageDifference = abs(user.age - candidate.age)

AgeScore = 100 * max(0, 1 - ageDifference / 20)
```

A 20-year or larger age gap gives an age score of `0`.

### Goals Score - 30%

```txt
GoalsScore = 100 * sharedGoalsCount / uniqueGoalsCount
```

Shared goals are calculated using the intersection of both users' goals.

Unique goals are calculated using the union of both users' goals.

### Self-Growth Score - 30%

```txt
selfGrowthDifference = abs(user.scoreSelfGrowth - candidate.scoreSelfGrowth)

SelfGrowthScore = 100 - selfGrowthDifference
```

---

## Matching Example

For these users:

```txt
Nima:
age = 29
city = Tehran
goals = ["fitness", "learning", "career"]
scoreSelfGrowth = 80

Ali:
age = 28
city = Tehran
goals = ["career", "fitness", "networking"]
scoreSelfGrowth = 82
```

Score calculation:

```txt
CityScore       = 100
AgeScore        = 95
GoalsScore      = 50
SelfGrowthScore = 98

Final Score:
0.2 * 100 + 0.2 * 95 + 0.3 * 50 + 0.3 * 98 = 83.4
```

Final compatibility score:

```txt
83.4
```

---

## Database Indexes

Current indexes:

```prisma
@@index([city])
@@index([age])
@@index([city, age])
```

These indexes help filter candidates by city and age before calculating the full compatibility score.

Suggested SQL indexes:

```sql
CREATE INDEX idx_users_city ON users(city);
CREATE INDEX idx_users_age ON users(age);
CREATE INDEX idx_users_city_age ON users(city, age);
```

For goal-based filtering at larger scale:

```sql
CREATE INDEX idx_users_goals_gin ON users USING GIN(goals);
```

A GIN index is useful for PostgreSQL array overlap queries on the `goals` field.

---

## Performance Considerations

The current implementation keeps the matching logic simple and readable:

1. Find the target user
2. Fetch all other users
3. Calculate compatibility score in the application layer
4. Sort by score
5. Return the top 3 users

This is suitable for the scope of the task.

For larger datasets, this should be optimized by reducing the candidate set before scoring.

---

## Scaling to 1M+ Users

For 1M+ users, I would avoid comparing the target user with every user.

Recommended optimizations:

- Pre-filter candidates by indexed fields:
  - same city or nearby cities
  - age range
  - overlapping goals
  - similar self-growth range
- Add a GIN index on `goals`
- Calculate scores only for shortlisted candidates
- Add pagination or candidate limits
- Move expensive recomputation to background jobs
- Store precomputed top matches in a separate table
- Use Redis for caching frequently requested matches

Example candidate filtering strategy:

```txt
1. Fetch users from the same city
2. Filter by age range, for example ±10 years
3. Filter users with at least one shared goal
4. Calculate compatibility score only for this smaller set
5. Return top 3 matches
```

---

## Caching

Caching is most useful for:

```http
GET /users/:id/match
```

This endpoint can be expensive because it calculates compatibility scores.

Suggested cache key:

```txt
user:{userId}:matches
```

Cache invalidation strategy:

- Invalidate when the user's profile changes
- Invalidate when related user data changes
- Use a short TTL as a fallback

A practical TTL could be:

```txt
5 to 30 minutes
```

---

## Validation & Error Handling

The API validates:

- Required fields
- Positive age
- Valid education level
- Non-empty goals
- `score_selfGrowth` between 0 and 100

Example validation error:

```json
{
  "message": "Validation failed",
  "errors": {
    "fieldErrors": {
      "name": ["Name is required"]
    }
  }
}
```

Example not found response:

```json
{
  "message": "User not found"
}
```

---

## Tests

Run tests:

```bash
docker compose exec api npm test
```

The project includes:

- Unit tests for compatibility score calculation
- Integration tests for user routes
- Validation tests
- Top 3 matching order tests
- Not found case tests

Expected result:

```txt
Test Files  2 passed
Tests       10 passed
```

Note: Route tests clean the `users` table before each test.

---

## Useful Commands

Start containers:

```bash
docker compose up --build
```

Stop containers:

```bash
docker compose down
```

Run migrations:

```bash
docker compose exec api npx prisma migrate dev --name init
```

Generate Prisma Client:

```bash
docker compose exec api npx prisma generate
```

Run tests:

```bash
docker compose exec api npm test
```

Build TypeScript:

```bash
docker compose exec api npm run build
```

Open Prisma Studio:

```bash
docker compose exec api npx prisma studio
```

---

## Design Notes

Fastify was used for its performance, schema validation support, and clean Swagger integration.

Prisma was used as the ORM to keep database access type-safe and maintainable.

The matching algorithm is implemented in a separate module so it can be tested independently from the API layer.

The project is fully Dockerized so it can be reviewed and run without manually installing PostgreSQL.
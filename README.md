# SplitWise

A full-stack trip expense management application for organizing trips, inviting
members, tracking contributions, and reviewing each member's contribution
history.

## Features

- User registration, login, logout, and profile management
- Optional profile-picture uploads stored on Cloudinary
- Trip creation, editing, deletion, and dashboard search
- In-app invitations for registered users, with accept and reject actions
- Trip roles: owner, manager, treasurer, and member
- Contribution recording, history, and member-wise totals
- Zod request validation and authenticated API routes

## Technology

- **Frontend:** React 19, Vite 8, Material UI
- **Backend:** Node.js, Express 5
- **Database:** MongoDB with Mongoose
- **Validation:** Zod
- **Profile image storage:** Cloudinary

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- MongoDB, local or hosted
- Cloudinary credentials if profile-picture uploads are used

## Getting started

### 1. Install dependencies

Run the following from the repository root:

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure the backend

Create `backend/.env` from the example:

```bash
cp backend/.env.example backend/.env
```

Set the environment values in `backend/.env`:

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
CLIENT_ORIGIN=http://localhost:5173

# Required only when uploading profile pictures
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

The backend appends `/splitwise` to `MONGODB_URI` for its database name, so set
the URI to the MongoDB host without a database path. `JWT_SECRET` must be at
least 32 bytes. Keep `.env` files and credentials out of version control.

### 3. Configure the frontend (optional)

The frontend defaults to `http://localhost:5000` for API requests. To use a
different backend URL, create `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

### 4. Start the application

From the repository root, start both development servers:

```bash
npm run dev
```

The frontend is available at `http://localhost:5173` and the API at
`http://localhost:5000`. You can also start either service separately:

```bash
npm run frontend
npm run backend
```

Check backend readiness at `GET http://localhost:5000/health`.

## Roles and permissions

| Role | Permissions |
| --- | --- |
| Owner | Edit and delete the trip; manage members and roles; record contributions |
| Manager | Edit trip details; invite and remove members; record contributions |
| Treasurer | Record contributions |
| Member | View the trip, contribution history, and member totals |

The trip creator is automatically the owner. Invited users must already have
an account and join after accepting an in-app invitation. No invitation email
is sent.

Contribution records are append-only. A record includes the trip member,
amount, timestamp, recorder, optional note, payment mode, and optional payment
proof image. Payment mode defaults to online, and amounts support up to two
decimal places.

## API overview

All endpoints are served from the backend. Protected endpoints require:

```http
Authorization: Bearer <token>
```

### Authentication

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register an account; accepts multipart profile image |
| `POST` | `/api/auth/login` | Sign in with email or username |
| `POST` | `/api/auth/logout` | Revoke the current session |
| `POST` | `/api/auth/forgot-password` | Start password reset |
| `POST` | `/api/auth/reset-password` | Set a new password |

The demo password-reset OTP is `000000` in non-production environments. It is
disabled in production until real email OTP delivery is configured.

### User profile

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/users/me` | Read the current profile |
| `PATCH` | `/api/users/me` | Update name, username, or profile picture |

Profile images support JPEG, PNG, WebP, and AVIF, up to 5 MB.

### Trips and members

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/trips` | List trips owned by or shared with the user |
| `POST` | `/api/trips` | Create a trip |
| `PATCH` | `/api/trips/:tripId` | Edit a trip (owner or manager) |
| `DELETE` | `/api/trips/:tripId` | Delete a trip (owner only) |
| `POST` | `/api/trips/:tripId/invitations` | Invite one or more registered users (`email` or `emails`) |
| `GET` | `/api/trips/invitations` | List pending invitations |
| `POST` | `/api/trips/invitations/:invitationId/respond` | Accept or reject an invitation |
| `GET` | `/api/trips/notifications` | Fetch unread invitation-rejection notifications |
| `GET` | `/api/trips/:tripId/members` | List members, pending invites, and registered invitees (owner or manager) |
| `PATCH` | `/api/trips/:tripId/members/:userId` | Assign a member role (owner only) |
| `DELETE` | `/api/trips/:tripId/members/:userId` | Remove a member |

Trip dates use `YYYY-MM-DD`. Supported currencies are USD, INR, EUR, GBP, CAD,
and AUD. The optional budget is expressed in the selected currency.

### Contributions

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/trips/:tripId/contributions` | Read contribution history and member-wise totals |
| `POST` | `/api/trips/:tripId/contributions` | Record a contribution (owner, manager, or treasurer) |

Contribution creation accepts a trip member ID, an amount, and an optional
note:

```json
{
  "memberId": "507f1f77bcf86cd799439011",
  "amount": 125.5,
  "note": "Shared transport"
}
```

For detailed request and response behavior, see the
[backend API documentation](./backend/README.md).

## Validation and tests

Run the backend test suite:

```bash
cd backend
npm test
```

Run frontend lint and production build:

```bash
cd frontend
npm run lint
npm run build
```

Request payloads and route identifiers are validated with Zod. Mongoose schema
constraints provide additional persistence-level validation.

## Project structure

```text
backend/
  src/
    controllers/   API request handlers
    middleware/    Authentication, uploads, and error handling
    models/        Mongoose user, trip, and contribution models
    routes/        Express route registration
    services/      Cloudinary integration
    utils/         Validation and shared helpers
  test/            Node.js test suite
frontend/
  src/
    api/           API client
    components/    React and Material UI screens
```

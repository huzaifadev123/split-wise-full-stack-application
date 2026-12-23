# Authentication API

The backend runs on port `5000` by default. Configure `MONGODB_URI` and a
`JWT_SECRET` of at least 32 bytes before starting it with `npm start`. For
MongoDB Atlas `mongodb+srv://` connections, the server retries a refused SRV
DNS lookup with Cloudflare and Google DNS. Set `MONGODB_DNS_SERVERS` to a
comma-separated list if your network requires different DNS servers.
Request payloads, route identifiers, authentication claims, and configuration
values are validated with Zod. Invalid request fields return a `400` response
with a `details` map; Mongoose schema constraints remain as persistence-level
integrity safeguards.

All routes below are under `/api/auth`.

## Login

`POST /login`

```json
{
  "identifier": "email@example.com",
  "password": "your-password"
}
```

`identifier` may be an email address or username. A successful response returns
a JWT and safe user details.

## Logout

`POST /logout` requires `Authorization: Bearer <token>`. It invalidates the
current token; clients should also remove the token from local storage.

## Forgot password

`POST /forgot-password`

```json
{ "email": "email@example.com" }
```

In non-production environments, enter the fixed demo OTP `000000` on the reset
form. The OTP expires after 10 minutes and allows at most five attempts. No
email is sent. The endpoint returns the same message whether or not the email
belongs to an account.

## Reset password

`POST /reset-password`

```json
{
  "email": "email@example.com",
  "otp": "000000",
  "newPassword": "your-new-password"
}
```

The reset OTP is intentionally unavailable when `NODE_ENV=production`; configure
a real email OTP delivery service before enabling password reset in production.
Successful reset invalidates existing login tokens.

## User profile

These routes are under `/api/users` and require `Authorization: Bearer <token>`.

- `GET /me` returns the authenticated user's profile.
- `PATCH /me` updates `fullName` and/or `username` using JSON, or replaces the
  profile image using multipart form data with a `profilePicture` file field.
  The image must be JPEG, PNG, WebP, or AVIF and no larger than 5 MB. To remove
  the current image, send `{ "removeProfilePicture": true }` as JSON or as a
  multipart text field.

Email changes are not supported. Profile images are stored on Cloudinary; the
response includes the image's secure URL.

## Trips

Trip routes require `Authorization: Bearer <token>`.

- `GET /api/trips` lists trips created by or shared with the authenticated
  user, including their role and the trip's member list.
- `POST /api/trips` creates a private trip owned by the authenticated user.
- `PATCH /api/trips/:tripId` updates a trip owned by the authenticated user or
  a trip where they are a manager. Send the same complete trip fields accepted
  by `POST /api/trips`.
- `DELETE /api/trips/:tripId` permanently deletes a trip owned by the
  authenticated user. The frontend asks for confirmation first.
- `POST /api/trips/:tripId/invitations` invites one or more existing accounts
  with `{ "email": "..." }` or `{ "emails": ["...", "..."] }`.
  Invitations are in-app; no email is sent. The response reports sent and
  skipped addresses so a batch can contain already-invited users safely.
- `GET /api/trips/invitations` lists pending invitations for the authenticated
  user.
- `GET /api/trips/notifications` returns unread invitation-rejection notices
  for the trip owner and managers who were assigned when the invitation was
  rejected. Notices are acknowledged when fetched.
- `POST /api/trips/invitations/:invitationId/respond` accepts or rejects an
  invitation with `{ "decision": "accept" }` or `{ "decision": "reject" }`.
- `GET /api/trips/:tripId/members` lists members, pending invites, and all
  registered invitee options for the owner or a manager.
- `PATCH /api/trips/:tripId/members/:userId` assigns `manager`, `treasurer`, or
  `member`; only the owner can assign roles.
- `DELETE /api/trips/:tripId/members/:userId` removes a member. Owners and
  managers can remove members; only the owner can remove a manager or delete
  the trip.

The trip creator is the owner and is automatically included in the member list.
Invited users join as members after accepting. The owner can promote members to
manager or treasurer. Managers can edit trip details and manage invitations
and members, but cannot assign roles or delete trips.

## Contributions

Contribution routes require `Authorization: Bearer <token>`.

- `GET /api/trips/:tripId/contributions` returns the trip currency, per-member
  contribution totals, and full contribution history. Any current trip member
  can view these records.
- `POST /api/trips/:tripId/contributions` records multipart form data with
  `memberId`, `amount`, `date`, `note`, `paymentMode`, and an optional `image`
  file. Payment mode defaults to `online`; supported modes are `online`, `cash`,
  `card`, `bank_transfer`, and `upi`. Images can be JPEG, PNG, WebP, or AVIF up
  to 5 MB. Owners, managers, treasurers, and members can record contributions;
  the server still enforces that treasurers and members record only for
  themselves.

Contribution records are append-only and cannot be edited or deleted. The
history endpoint also returns totals for each member, including members with
no recorded contributions.

The JSON body accepts `name`, `destination`, `startDate`, `endDate`,
`description` (optional), `currency` (optional; defaults to `USD`), and
`budget` (optional positive amount, in the selected currency). Dates use
`YYYY-MM-DD`; past dates are allowed. Supported currencies are USD, INR, EUR,
GBP, CAD, and AUD. Member invitations and contributions are managed separately
from trip creation.

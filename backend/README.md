# Authentication API

The backend runs on port `5000` by default. Configure `MONGODB_URI` and a
`JWT_SECRET` of at least 32 bytes before starting it with `npm start`.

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

- `GET /api/trips` lists trips created by the authenticated user.
- `POST /api/trips` creates a private trip owned by the authenticated user.
- `PATCH /api/trips/:tripId` updates a trip owned by the authenticated user.
  Send the same complete trip fields accepted by `POST /api/trips`.
- `DELETE /api/trips/:tripId` permanently deletes a trip owned by the
  authenticated user. The frontend asks for confirmation first.

The JSON body accepts `name`, `destination`, `startDate`, `endDate`,
`description` (optional), `currency` (optional; defaults to `USD`), and
`budget` (optional positive amount, in the selected currency). Dates use
`YYYY-MM-DD`; past dates are allowed. Supported currencies are USD, INR, EUR,
GBP, CAD, and AUD. Member invitations are not part of trip creation.

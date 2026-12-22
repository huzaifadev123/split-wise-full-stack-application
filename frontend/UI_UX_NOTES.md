# TripSplit UI/UX notes

## Design tokens

`src/theme/tokens.ts` is the palette, typography, spacing, radius, shadow, and
focus-ring source. `src/theme.js` maps those tokens into the light/dark MUI
themes. The selected theme is saved in `localStorage`; users without a saved
preference follow `prefers-color-scheme`. Motion is capped at 160 ms and removed
for `prefers-reduced-motion`.

The spacing helper maps MUI spacing values onto the 4, 8, 12, 16, 24, 32, 48,
and 64 px scale. Buttons and icon buttons have 44 px minimum targets. The
responsive shell switches from a sidebar to bottom navigation below 900 px.

## Shared component APIs

- `AppShell({ user, trips, invitationsCount, themeMode, onThemeToggle, ... })`
  provides responsive navigation, account actions, and Ctrl/Cmd+K trip/member
  search. Search results are arrow-key and Enter navigable.
- `Money({ value, currency, color })` formats values with `Intl.NumberFormat`;
  `roundMoney` returns signed integer cents for calculations.
- `Avatar({ user, name, size, ... })` and `AvatarStack({ members, max })`
  display profile images and accessible initials. `RoleBadge({ role })` and
  `CategoryChip({ label, selected, ... })` label trip context.
- `BalanceBar({ value, maximum, ... })` displays a bounded contribution share;
  `getBalanceWidth(value, maximum)` returns a percentage from 0 to 100.
- `StatCard({ label, value, ... })` and `NumberCounter({ value, ... })` present
  dashboard totals. Money values use tabular numerals.
- `DataTable({ columns, rows, getRowId, renderMobileCard, ariaLabel,
  emptyMessage })`
  renders a labelled desktop table and a card layout below 900 px.
- `Modal({ open, title, onClose, actions, children, ... })` provides the shared
  responsive dialog wrapper. `ConfirmDialog` adds destructive-action
  confirmation and supports `requiredText` for exact-text confirmation.
- `ToastProvider` supplies `useToast()` notifications. `notify(message,
  severity)` supports success, error, warning, and info; at most three remain
  visible and each dismisses after four seconds.
- `Skeleton({ rows, ... })`, `EmptyState`, and `ErrorState` provide async,
  no-data, and retry states. `SearchInput`, `FilterBar`, and `Tabs` standardize
  list controls.
- `FormField({ label, error, ... })` provides labelled inputs and announced
  validation; `OTPInput({ value, onChange, ... })` handles six-digit OTP entry,
  auto-advance, and paste.
- `ThemeToggle({ mode, onToggle })` switches the persisted theme.

Most components are presentational and accept MUI `sx` through their public
props where needed. API mutations remain in route/page components so optimistic
updates can roll back and surface request errors.

## Permission matrix

| Action | Owner | Manager | Treasurer | Member |
| --- | :---: | :---: | :---: | :---: |
| Edit trip details | Yes | Yes | No | No |
| Delete trip | Yes | No | No | No |
| Invite members | Yes | Yes | No | No |
| Change roles | Yes | No | No | No |
| Remove members | Yes* | Yes** | No | No |
| Record contributions | Yes | Yes | Yes (self only) | Yes (self only) |
| View trip and contribution summary | Yes | Yes | Yes | Yes |

`*` Owners cannot remove another owner. `**` Managers cannot remove owners or
other managers. Trip deletion requires typing the exact trip name. Contributions
are append-only, so the UI provides no delete action. Owners and managers can
record for any member; treasurers and members can record only for themselves.

## Existing API limitations

- Contributions describe payments into a trip; they do not contain expenses or
  per-person shares. The dashboard therefore marks owed/owing totals as
  unavailable, and the trip page labels member totals **Contribution summary**.
  The settlement dialog explains why no transfers can be computed.
- Contribution categories are encoded as a transparent `[Category: …]` prefix
  in the existing note field. No category field is sent to the backend.
- The current API has no trip archive, contribution-delete, invitation
  resend/cancel, email-change, or direct password-change endpoints. The UI does
  not invent these operations; password updates use the existing reset flow.
- Contributions now accept an additive date-only field. The UI defaults it to
  the user’s local today and the API falls back to the server date for older
  clients or historical records.
- Overview suggested transfers use a transparent client-side equal-split
  estimate: each member’s contribution is compared with the total divided by
  the member count, then debtors are matched to contributors. The UI labels this
  as an estimate and never treats it as a backend expense balance.
- Profile photos continue through the existing multipart profile update and
  Cloudinary flow; the UI enforces the backend's 1 MB upload limit.

## QA checklist

- Dashboard shows an explicitly unavailable net position, client-computed
  contribution totals, trip filters/sorts, loading/error/empty states, and
  contribution/invitation quick actions.
- Trip flow: open a trip, add a contribution, review contribution summaries,
  invite a member, update an allowed role, and confirm member removal.
- Invitation flow: accept or decline an invitation; a failed request restores
  the invitation and shows an error notification.
- Settings flow: edit trip details; an Owner deletes only after entering the
  trip name exactly.
- Profile flow: edit name/username, preview a photo, switch theme, follow the
  password-reset link, and sign out.
- Keyboard flow: use Ctrl/Cmd+K, arrow keys, and Enter to open a matching trip
  or member; use Tab/Enter through forms and dialogs.
- Check light/dark appearances, 320 px viewport width, focus visibility, and
  reduced-motion behavior.

Automated checks: `npm run lint`, `npm test`, and `npm run build` from
`frontend/`. The build currently reports Vite's existing large JavaScript chunk
warning; it does not fail.

## Completion record

- Remaining UI phases are implemented in the existing React/MUI surface without
  changing backend routes, request shapes, JWT handling, or Cloudinary upload
  behavior.
- Trip create/edit now validates the backend-compatible name, destination, date,
  description, and budget rules inline before submission.
- Contribution forms reset cleanly between opens; optimistic contribution,
  invitation, role, and member-removal flows retain rollback toasts.
- Global search supports Ctrl/Cmd+K, result list semantics, arrow-key selection,
  Enter navigation, and responsive bottom-sheet presentation.
- Dashboard and trip detail expose explicit loading, empty, error, and retry
  states; contribution-only data is labelled as a contribution summary rather
  than an invented expense balance.
- Final local verification: `npm run lint` passed, `npm test` passed (3 helper
  assertions grouped in 1 test file), and `npm run build` passed. Lighthouse
  and visual screenshot capture still require running the app in a browser with
  a configured backend session.

import { Alert, Box, Button, Paper, Stack, Typography } from "@mui/material";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import { useNavigate } from "react-router-dom";
import EmptyState from "./ui/EmptyState.jsx";
import ErrorState from "./ui/ErrorState.jsx";
import PageHeader from "./ui/PageHeader.jsx";
import Skeleton from "./ui/Skeleton.jsx";

function invitationDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Recently"
    : date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

// Show pending invitations and optimistic accept/decline actions.
export default function InvitationsPage({
  invitations,
  loading,
  error,
  busyId,
  onRespond,
  onRetry,
}) {
  const navigate = useNavigate();

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto" }}>
      <PageHeader
        title="Invitations"
        description="Review trips your friends have invited you to join."
      />
      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : loading ? (
        <Stack spacing={1.5}>
          <Skeleton rows={3} height={104} />
        </Stack>
      ) : invitations.length === 0 ? (
        <Paper variant="outlined" sx={{ borderRadius: 3 }}>
          <EmptyState
            title="You’re all caught up"
            description="New trip invitations will show up here."
            actionLabel="Go to dashboard"
            onAction={() => navigate("/dashboard")}
          />
        </Paper>
      ) : (
        <Stack spacing={1.5}>
          {invitations.map((invitation) => (
            <Paper
              component="article"
              key={invitation.id}
              variant="outlined"
              sx={{
                display: "flex",
                alignItems: { xs: "stretch", sm: "center" },
                flexDirection: { xs: "column", sm: "row" },
                justifyContent: "space-between",
                gap: 2,
                p: { xs: 2, sm: 2.5 },
                borderRadius: 3,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography component="h2" variant="h2">
                  {invitation.tripName}
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  {invitation.destination} · invited by {invitation.invitedBy}
                </Typography>
                <Stack
                  direction="row"
                  spacing={0.75}
                  sx={{ alignItems: "center", mt: 0.75, color: "text.secondary" }}
                >
                  <EventOutlinedIcon aria-hidden="true" fontSize="small" />
                  <Typography variant="caption">
                    Invited {invitationDate(invitation.createdAt)}
                  </Typography>
                </Stack>
              </Box>
              <Stack direction="row" spacing={1}>
                <Button
                  color="inherit"
                  startIcon={<CloseRoundedIcon aria-hidden="true" />}
                  disabled={Boolean(busyId)}
                  onClick={() => onRespond(invitation.id, "reject")}
                  sx={{ flex: 1 }}
                >
                  Decline
                </Button>
                <Button
                  variant="contained"
                  startIcon={<CheckRoundedIcon aria-hidden="true" />}
                  disabled={Boolean(busyId)}
                  onClick={() => onRespond(invitation.id, "accept")}
                  sx={{ flex: 1 }}
                >
                  {busyId === invitation.id ? "Updating…" : "Accept"}
                </Button>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
      <Alert severity="info" sx={{ mt: 3 }}>
        Decisions apply immediately. If an action fails, the invitation is restored.
      </Alert>
    </Box>
  );
}

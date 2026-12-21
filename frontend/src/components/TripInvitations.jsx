import { Box, Button, Paper, Stack, Typography } from "@mui/material";

export default function TripInvitations({
  invitations,
  busyInvitationId,
  onRespond,
}) {
  if (invitations.length === 0) return null;

  return (
    <Box sx={{ mb: 3 }}>
      <Typography component="h2" variant="subtitle1" fontWeight={700} mb={1}>
        Trip invitations
      </Typography>
      <Stack spacing={1}>
        {invitations.map((invitation) => (
          <Paper
            key={invitation.id}
            variant="outlined"
            sx={{
              display: "flex",
              alignItems: { xs: "flex-start", sm: "center" },
              justifyContent: "space-between",
              gap: 2,
              p: 2,
            }}
          >
            <Box>
              <Typography fontWeight={600}>{invitation.tripName}</Typography>
              <Typography variant="body2" color="text.secondary">
                {invitation.destination} · invited by {invitation.invitedBy}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", gap: 1, flexShrink: 0 }}>
              <Button
                size="small"
                color="inherit"
                disabled={Boolean(busyInvitationId)}
                onClick={() => onRespond(invitation.id, "reject")}
              >
                Reject
              </Button>
              <Button
                size="small"
                variant="contained"
                disabled={Boolean(busyInvitationId)}
                onClick={() => onRespond(invitation.id, "accept")}
              >
                {busyInvitationId === invitation.id ? "Saving…" : "Accept"}
              </Button>
            </Box>
          </Paper>
        ))}
      </Stack>
    </Box>
  );
}

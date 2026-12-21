import { useState } from "react";
import {
  Avatar,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

const roles = ["manager", "treasurer", "member"];

export default function TripMembersDialog({
  open,
  trip,
  members = [],
  invitations = [],
  loading,
  busy,
  onClose,
  onInvite,
  onRoleChange,
  onRemove,
}) {
  const [email, setEmail] = useState("");
  const isOwner = trip?.currentUserRole === "owner";

  const submitInvite = async (event) => {
    event.preventDefault();
    if (await onInvite(email)) setEmail("");
  };

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="trip-members-title"
    >
      <form onSubmit={submitInvite}>
        <DialogTitle id="trip-members-title">
          Members · {trip?.name}
        </DialogTitle>
        <DialogContent sx={{ pt: "12px !important" }}>
          <Stack spacing={2.5}>
            <Stack
              component="section"
              spacing={1}
              aria-label="Invite a registered user"
            >
              <Typography variant="subtitle2" fontWeight={700}>
                Invite a registered user
              </Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <TextField
                  type="email"
                  label="Email address"
                  required
                  fullWidth
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={busy}
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={busy || !email.trim()}
                >
                  Invite
                </Button>
              </Stack>
              <Typography variant="caption" color="text.secondary">
                Invitations appear in the recipient’s app. They must already
                have an account.
              </Typography>
            </Stack>

            {loading ? (
              <CircularProgress size={24} />
            ) : (
              <>
                <Stack component="section" spacing={1}>
                  <Typography variant="subtitle2" fontWeight={700}>
                    Trip members ({members.length})
                  </Typography>
                  {members.map((member) => (
                    <Stack
                      key={member.userId}
                      direction="row"
                      alignItems="center"
                      spacing={1.5}
                      sx={{
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: 1,
                        p: 1,
                      }}
                    >
                      <Avatar
                        src={member.profilePicture || undefined}
                        alt={member.fullName || member.username || "Member"}
                      >
                        {member.fullName?.charAt(0) ||
                          member.username?.charAt(0) ||
                          "?"}
                      </Avatar>
                      <Stack sx={{ minWidth: 0, flex: 1 }}>
                        <Typography noWrap fontWeight={600}>
                          {member.fullName || member.username || "Trip owner"}
                        </Typography>
                        {member.username && (
                          <Typography variant="caption" color="text.secondary">
                            @{member.username}
                          </Typography>
                        )}
                      </Stack>
                      {isOwner && member.role !== "owner" ? (
                        <TextField
                          select
                          size="small"
                          label="Role"
                          value={member.role}
                          onChange={(event) =>
                            onRoleChange(member.userId, event.target.value)
                          }
                          disabled={busy}
                          sx={{ width: 140 }}
                        >
                          {roles.map((role) => (
                            <MenuItem key={role} value={role}>
                              {role[0].toUpperCase() + role.slice(1)}
                            </MenuItem>
                          ))}
                        </TextField>
                      ) : (
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ width: isOwner ? 140 : "auto", textAlign: "right" }}
                        >
                          {member.role[0].toUpperCase() + member.role.slice(1)}
                        </Typography>
                      )}
                      {member.role !== "owner" &&
                        (isOwner || member.role !== "manager") && (
                        <Button
                          type="button"
                          size="small"
                          color="error"
                          disabled={busy}
                          onClick={() => onRemove(member.userId)}
                        >
                          Remove
                        </Button>
                      )}
                    </Stack>
                  ))}
                </Stack>

                {invitations.length > 0 && (
                  <Stack component="section" spacing={1}>
                    <Typography variant="subtitle2" fontWeight={700}>
                      Pending invitations
                    </Typography>
                    {invitations.map((invitation) => (
                      <Typography
                        key={invitation.id}
                        variant="body2"
                        color="text.secondary"
                      >
                        {invitation.email}
                      </Typography>
                    ))}
                  </Stack>
                )}
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            type="button"
            color="inherit"
            onClick={onClose}
            disabled={busy}
          >
            Close
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

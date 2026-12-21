import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

function formatAmount(amount, currency) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function TripContributionsDialog({
  open,
  trip,
  data,
  loading,
  saving,
  onClose,
  onRecord,
}) {
  const [memberId, setMemberId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const members = data?.members || [];
  const selectedMemberId = members.some((member) => member.id === memberId)
    ? memberId
    : members[0]?.id || "";

  const submit = async (event) => {
    event.preventDefault();
    const saved = await onRecord({ memberId: selectedMemberId, amount, note });
    if (saved) {
      setAmount("");
      setNote("");
    }
  };

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="md"
      aria-labelledby="trip-contributions-title"
    >
      <DialogTitle id="trip-contributions-title">
        Contributions · {trip?.name}
      </DialogTitle>
      <DialogContent sx={{ pt: "12px !important" }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
            <CircularProgress size={26} />
          </Box>
        ) : data ? (
          <Stack spacing={3}>
            {data.canRecord && (
              <Box
                component="form"
                onSubmit={submit}
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  gap: 1.5,
                }}
              >
                <Typography
                  component="h3"
                  variant="subtitle1"
                  fontWeight={700}
                  sx={{ gridColumn: "1 / -1" }}
                >
                  Record a contribution
                </Typography>
                <TextField
                  select
                  label="Member"
                  required
                  value={selectedMemberId}
                  onChange={(event) => setMemberId(event.target.value)}
                  disabled={saving || members.length === 0}
                >
                  {members.map((member) => (
                    <MenuItem key={member.id} value={member.id}>
                      {member.fullName || member.username || "Trip owner"}
                      {member.role === "owner" ? " (owner)" : ""}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label={`Amount (${data.currency})`}
                  type="number"
                  required
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  disabled={saving}
                  slotProps={{
                    htmlInput: { min: 0.01, max: 1_000_000_000, step: 0.01 },
                  }}
                />
                <TextField
                  label="Note (optional)"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  disabled={saving}
                  slotProps={{ htmlInput: { maxLength: 500 } }}
                  sx={{ gridColumn: "1 / -1" }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={saving || !selectedMemberId || !amount}
                  sx={{ justifySelf: "start" }}
                >
                  {saving ? "Saving…" : "Record contribution"}
                </Button>
              </Box>
            )}

            <Box>
              <Typography component="h3" variant="subtitle1" fontWeight={700}>
                Member totals
              </Typography>
              {data.members.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No trip members found.
                </Typography>
              ) : (
                <Stack divider={<Divider flexItem />} sx={{ mt: 1 }}>
                  {data.members.map((member) => (
                    <Box
                      key={member.id}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 2,
                        py: 1,
                      }}
                    >
                      <Typography>
                        {member.fullName || member.username || "Trip owner"}
                      </Typography>
                      <Typography fontWeight={700}>
                        {formatAmount(member.total, data.currency)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>

            <Box>
              <Typography component="h3" variant="subtitle1" fontWeight={700}>
                Contribution history
              </Typography>
              {data.contributions.length === 0 ? (
                <Alert severity="info" sx={{ mt: 1 }}>
                  No contributions recorded yet.
                </Alert>
              ) : (
                <Stack spacing={1} sx={{ mt: 1 }}>
                  {data.contributions.map((contribution) => (
                    <Box
                      key={contribution.id}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 2,
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: 1,
                        p: 1.5,
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography fontWeight={600}>
                          {contribution.member.fullName ||
                            contribution.member.username ||
                            "Trip member"}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Recorded by{" "}
                          {contribution.recordedBy.fullName ||
                            contribution.recordedBy.username ||
                            "Trip member"}{" "}
                          · {formatDate(contribution.createdAt)}
                        </Typography>
                        {contribution.note && (
                          <Typography
                            variant="body2"
                            sx={{ overflowWrap: "anywhere", mt: 0.5 }}
                          >
                            {contribution.note}
                          </Typography>
                        )}
                      </Box>
                      <Typography fontWeight={700} whiteSpace="nowrap">
                        {formatAmount(contribution.amount, data.currency)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        ) : (
          <Alert severity="error">
            Contribution data could not be loaded.
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button type="button" color="inherit" onClick={onClose} disabled={saving}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

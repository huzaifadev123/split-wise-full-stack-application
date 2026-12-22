import { useMemo, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CategoryChip from "./ui/CategoryChip.jsx";
import FormField from "./ui/FormField.jsx";
import Modal from "./ui/Modal.jsx";

const categories = ["Food", "Transport", "Lodging", "Activity", "Other"];
const amountPattern = /^\d+(?:\.\d{1,2})?$/;

function memberLabel(member) {
  return member.fullName || member.username || "Trip member";
}

// Collect a member, amount, and optional note for the existing create endpoint.
export default function ContributionFormDialog({
  open,
  onClose,
  onSubmit,
  members,
  currency,
  saving,
}) {
  const [member, setMember] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState("");
  const [memberQuery, setMemberQuery] = useState("");
  const [errors, setErrors] = useState({});
  const filteredMembers = useMemo(() => {
    const query = memberQuery.trim().toLowerCase();
    return members.filter((item) =>
      `${item.fullName} ${item.username}`.toLowerCase().includes(query),
    );
  }, [memberQuery, members]);

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!member) nextErrors.member = "Choose a trip member.";
    if (
      !amountPattern.test(amount) ||
      Number(amount) < 0.01 ||
      Number(amount) > 1_000_000_000
    ) {
      nextErrors.amount =
        "Enter an amount from 0.01 to 1 billion with up to 2 decimals.";
    }
    const notePrefix = category ? `[Category: ${category}] ` : "";
    const fullNote = `${notePrefix}${note.trim()}`.trim();
    if (fullNote.length > 500) {
      nextErrors.note = "Category and note must be 500 characters or fewer.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const saved = await onSubmit({
      memberId: member.id,
      amount: Number(amount),
      note: fullNote,
      member,
    });
    if (saved) {
      setAmount("");
      setNote("");
      setMember(null);
      setCategory("");
      setErrors({});
    }
  };

  return (
    <Modal
      open={open}
      title="Record a contribution"
      onClose={onClose}
      maxWidth="sm"
      disableClose={saving}
    >
      <Box component="form" onSubmit={submit} noValidate>
        <Stack spacing={2.25}>
          <Autocomplete
            options={filteredMembers}
            value={member}
            inputValue={memberQuery}
            onInputChange={(_event, value) => setMemberQuery(value)}
            onChange={(_event, value) => {
              setMember(value);
              setErrors((current) => ({ ...current, member: "" }));
            }}
            getOptionLabel={memberLabel}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            disabled={saving}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Trip member"
                required
                error={Boolean(errors.member)}
                helperText={errors.member}
              />
            )}
          />
          <FormField
            id="contribution-amount"
            label={`Amount (${currency})`}
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              setErrors((current) => ({ ...current, amount: "" }));
            }}
            type="text"
            inputMode="decimal"
            error={errors.amount}
            required
            slotProps={{ htmlInput: { maxLength: 13 } }}
          />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
              Category <Typography component="span" variant="caption" color="text.secondary">(optional)</Typography>
            </Typography>
            <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 1 }}>
              {categories.map((item) => (
                <CategoryChip
                  key={item}
                  label={item}
                  selected={category === item}
                  onClick={() =>
                    setCategory((current) => (current === item ? "" : item))
                  }
                  aria-pressed={category === item}
                />
              ))}
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, display: "block" }}>
              The current API stores categories as part of the contribution note.
            </Typography>
          </Box>
          <FormField
            id="contribution-note"
            label="Note (optional)"
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setErrors((current) => ({ ...current, note: "" }));
            }}
            error={errors.note}
            multiline
            minRows={2}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
          <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
            <Button type="button" color="inherit" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? "Saving…" : "Record contribution"}
            </Button>
          </Stack>
        </Stack>
      </Box>
    </Modal>
  );
}

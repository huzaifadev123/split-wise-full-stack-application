import { useMemo, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CategoryChip from "./ui/CategoryChip.jsx";
import FormField from "./ui/FormField.jsx";
import Modal from "./ui/Modal.jsx";

const categories = ["Food", "Transport", "Lodging", "Activity", "Other"];
const paymentModes = [
  { value: "online", label: "Online" },
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "upi", label: "UPI" },
];
const amountPattern = /^\d+(?:\.\d{1,2})?$/;

function todayLocal() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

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
  currentUserId,
  canSelectAnyMember,
}) {
  const [member, setMember] = useState(null);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayLocal);
  const [note, setNote] = useState("");
  const [category, setCategory] = useState("");
  const [paymentMode, setPaymentMode] = useState("online");
  const [image, setImage] = useState(null);
  const [imageError, setImageError] = useState("");
  const [memberQuery, setMemberQuery] = useState("");
  const [errors, setErrors] = useState({});
  const filteredMembers = useMemo(() => {
    const query = memberQuery.trim().toLowerCase();
    return members.filter((item) =>
      `${item.fullName} ${item.username}`.toLowerCase().includes(query),
    );
  }, [memberQuery, members]);
  const selfMember = members.find((item) => item.id === currentUserId);
  const selectedMember = canSelectAnyMember ? member : selfMember;

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!selectedMember)
      nextErrors.member = "Your account is not available as a trip member.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      nextErrors.date = "Choose a valid contribution date.";
    }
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
    if (image && image.size > 5 * 1024 * 1024) {
      setImageError("Image must be 5 MB or smaller.");
      setErrors(nextErrors);
      return;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const saved = await onSubmit({
      memberId: selectedMember.id,
      amount: Number(amount),
      date,
      note: fullNote,
      paymentMode,
      image,
      member: selectedMember,
    });
    if (saved) {
      setAmount("");
      setNote("");
      setMember(null);
      setCategory("");
      setPaymentMode("online");
      setImage(null);
      setImageError("");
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
          {canSelectAnyMember ? (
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
                  label="Contribution for"
                  required
                  error={Boolean(errors.member)}
                  helperText={
                    errors.member || "Owner and manager can choose any member."
                  }
                />
              )}
            />
          ) : (
            <TextField
              label="Contribution for"
              value={memberLabel(selfMember || {})}
              helperText="Your role can only record contributions for your own account."
              disabled
              error={Boolean(errors.member)}
            />
          )}
          <FormField
            id="contribution-date"
            label="Contribution date"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setErrors((current) => ({ ...current, date: "" }));
            }}
            error={errors.date}
            required
            slotProps={{ inputLabel: { shrink: true } }}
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
          <TextField
            select
            label="Payment mode"
            value={paymentMode}
            onChange={(event) => setPaymentMode(event.target.value)}
            disabled={saving}
            SelectProps={{ native: false }}
          >
            {paymentModes.map((mode) => (
              <MenuItem key={mode.value} value={mode.value}>
                {mode.label}
              </MenuItem>
            ))}
          </TextField>
          <Box>
            <Button component="label" variant="outlined" disabled={saving}>
              {image ? "Change image" : "Add image (optional)"}
              <input
                hidden
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(event) => {
                  const nextImage = event.target.files?.[0] || null;
                  setImage(nextImage);
                  setImageError("");
                  if (nextImage && nextImage.size > 5 * 1024 * 1024) {
                    setImageError("Image must be 5 MB or smaller.");
                  }
                }}
              />
            </Button>
            {image && (
              <Button
                color="inherit"
                onClick={() => {
                  setImage(null);
                  setImageError("");
                }}
                disabled={saving}
                sx={{ ml: 1 }}
              >
                Remove
              </Button>
            )}
            <Typography
              variant="caption"
              color={imageError ? "error" : "text.secondary"}
              sx={{ display: "block", mt: 0.75 }}
            >
              {imageError ||
                (image
                  ? image.name
                  : "Optional receipt or payment proof, up to 5 MB.")}
            </Typography>
          </Box>
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
              Category{" "}
              <Typography
                component="span"
                variant="caption"
                color="text.secondary"
              >
                (optional)
              </Typography>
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
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ mt: 0.75, display: "block" }}
            >
              The current API stores categories as part of the contribution
              note.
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
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: "flex-end" }}
          >
            <Button
              type="button"
              color="inherit"
              onClick={onClose}
              disabled={saving}
            >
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

import { useState } from "react";
import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from "@mui/material";

const currencies = ["USD", "INR", "EUR", "GBP", "CAD", "AUD"];

const initialValues = {
  name: "",
  destination: "",
  startDate: "",
  endDate: "",
  description: "",
  currency: "INR",
  budget: "",
};

export default function CreateTripDialog({
  open,
  onClose,
  onSubmit,
  busy,
  trip = null,
}) {
  const [values, setValues] = useState(() =>
    trip
      ? {
      name: trip.name,
      destination: trip.destination,
      startDate: trip.startDate.slice(0, 10),
      endDate: trip.endDate.slice(0, 10),
      description: trip.description || "",
      currency: trip.currency,
      budget: trip.budget ?? "",
        }
      : initialValues,
  );

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
  };

  const submit = (event) => {
    event.preventDefault();
    onSubmit({
      ...values,
      budget: values.budget === "" ? undefined : Number(values.budget),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="create-trip-title"
    >
      <form onSubmit={submit}>
        <DialogTitle id="create-trip-title">
          {trip ? "Edit trip" : "Create a trip"}
        </DialogTitle>
        <DialogContent
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 2,
            pt: "12px !important",
          }}
        >
          <TextField
            label="Trip name"
            required
            autoFocus
            slotProps={{ htmlInput: { maxLength: 100 } }}
            value={values.name}
            onChange={update("name")}
          />
          <TextField
            label="Destination"
            required
            slotProps={{ htmlInput: { maxLength: 100 } }}
            value={values.destination}
            onChange={update("destination")}
          />
          <TextField
            label="Start date"
            type="date"
            required
            slotProps={{ inputLabel: { shrink: true } }}
            value={values.startDate}
            onChange={update("startDate")}
          />
          <TextField
            label="End date"
            type="date"
            required
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { min: values.startDate || undefined },
            }}
            value={values.endDate}
            onChange={update("endDate")}
          />
          <TextField
            label="Currency"
            select
            required
            value={values.currency}
            onChange={update("currency")}
          >
            {currencies.map((currency) => (
              <MenuItem key={currency} value={currency}>
                {currency}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Budget (optional)"
            type="number"
            slotProps={{
              htmlInput: { min: 0.01, max: 1_000_000_000, step: 0.01 },
            }}
            value={values.budget}
            onChange={update("budget")}
            helperText={`In ${values.currency}`}
          />
          <TextField
            label="Description (optional)"
            multiline
            minRows={3}
            maxRows={5}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
            value={values.description}
            onChange={update("description")}
            sx={{ gridColumn: { xs: "auto", sm: "1 / -1" } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            {busy ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              trip ? "Save changes" : "Create trip"
            )}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

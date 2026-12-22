import { useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  MenuItem,
  TextField,
} from "@mui/material";
import Modal from "./ui/Modal.jsx";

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
  const [errors, setErrors] = useState({});

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!values.name.trim() || values.name.trim().length > 100) {
      nextErrors.name = "Enter a trip name of up to 100 characters.";
    }
    if (!values.destination.trim() || values.destination.trim().length > 100) {
      nextErrors.destination = "Enter a destination of up to 100 characters.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.startDate)) {
      nextErrors.startDate = "Enter a valid start date.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.endDate)) {
      nextErrors.endDate = "Enter a valid end date.";
    } else if (values.startDate && values.endDate < values.startDate) {
      nextErrors.endDate = "End date cannot be before the start date.";
    }
    if (values.description.trim().length > 1000) {
      nextErrors.description = "Description must be 1000 characters or fewer.";
    }
    if (
      values.budget !== "" &&
      (!/^\d+(?:\.\d{1,2})?$/.test(String(values.budget)) ||
        Number(values.budget) < 0.01 ||
        Number(values.budget) > 1_000_000_000)
    ) {
      nextErrors.budget = "Enter a budget from 0.01 to 1 billion.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit({
      ...values,
      budget: values.budget === "" ? undefined : Number(values.budget),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="sm"
      title={trip ? "Edit trip" : "Create a trip"}
      disableClose={busy}
      actions={
        <>
          <Button color="inherit" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="trip-details-form"
            variant="contained"
            disabled={busy}
          >
            {busy ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              trip ? "Save changes" : "Create trip"
            )}
          </Button>
        </>
      }
    >
      <form id="trip-details-form" onSubmit={submit}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 2,
          }}
        >
          <TextField
            label="Trip name"
            required
            autoFocus
            slotProps={{ htmlInput: { maxLength: 100 } }}
            value={values.name}
            onChange={update("name")}
            error={Boolean(errors.name)}
            helperText={errors.name}
          />
          <TextField
            label="Destination"
            required
            slotProps={{ htmlInput: { maxLength: 100 } }}
            value={values.destination}
            onChange={update("destination")}
            error={Boolean(errors.destination)}
            helperText={errors.destination}
          />
          <TextField
            label="Start date"
            type="date"
            required
            slotProps={{ inputLabel: { shrink: true } }}
            value={values.startDate}
            onChange={update("startDate")}
            error={Boolean(errors.startDate)}
            helperText={errors.startDate}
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
            error={Boolean(errors.endDate)}
            helperText={errors.endDate}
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
            error={Boolean(errors.budget)}
            helperText={errors.budget || `In ${values.currency}`}
          />
          <TextField
            label="Description (optional)"
            multiline
            minRows={3}
            maxRows={5}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
            value={values.description}
            onChange={update("description")}
            error={Boolean(errors.description)}
            helperText={errors.description}
            sx={{ gridColumn: { xs: "auto", sm: "1 / -1" } }}
          />
        </Box>
      </form>
    </Modal>
  );
}

import { useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";

function formatDate(value) {
  const datePart = value.slice(0, 10).split("-").map(Number);
  return new Date(datePart[0], datePart[1] - 1, datePart[2]).toLocaleDateString(
    undefined,
    { month: "short", day: "numeric", year: "numeric" },
  );
}

export default function TripDashboard({
  trips,
  loading,
  onCreateTrip,
  onEditTrip,
  onDeleteTrip,
  onManageMembers,
  onViewContributions,
}) {
  const [search, setSearch] = useState("");
  const visibleTrips = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return trips;
    return trips.filter((trip) =>
      `${trip.name} ${trip.destination}`.toLowerCase().includes(query),
    );
  }, [search, trips]);

  return (
    <Box className="trip-dashboard">
      <Box className="trip-dashboard__heading">
        <Box>
          <Typography component="h2" variant="h6" fontWeight={700}>
            Your trips
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Trips you own or have joined.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon />}
          onClick={onCreateTrip}
        >
          Create trip
        </Button>
      </Box>

      {trips.length > 0 && (
        <TextField
          label="Search trips"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ mb: 2 }}
        />
      )}

      {loading ? (
        <Box className="trip-dashboard__state">
          <CircularProgress size={24} />
          <Typography color="text.secondary">Loading trips…</Typography>
        </Box>
      ) : trips.length === 0 ? (
        <Paper variant="outlined" className="trip-empty">
          <Typography fontWeight={600}>No trips yet</Typography>
          <Typography variant="body2" color="text.secondary">
            Create a trip to start organizing shared expenses.
          </Typography>
          <Button variant="outlined" onClick={onCreateTrip}>
            Create your first trip
          </Button>
        </Paper>
      ) : visibleTrips.length === 0 ? (
        <Paper variant="outlined" className="trip-empty">
          <Typography>No matching trips</Typography>
          <Typography variant="body2" color="text.secondary">
            Try a different trip name or destination.
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={1.5}>
          {visibleTrips.map((trip) => (
            <Paper variant="outlined" className="trip-card" key={trip.id}>
              <Box className="trip-card__main">
                <Typography variant="subtitle1" fontWeight={700}>
                  {trip.name}
                </Typography>
                <Box className="trip-card__meta">
                  <PlaceOutlinedIcon fontSize="small" />
                  <Typography variant="body2">{trip.destination}</Typography>
                </Box>
                <Box className="trip-card__meta">
                  <EventOutlinedIcon fontSize="small" />
                  <Typography variant="body2">
                    {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
                  </Typography>
                </Box>
                {trip.description && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    className="trip-card__description"
                  >
                    {trip.description}
                  </Typography>
                )}
              </Box>
              <Box className="trip-card__side">
                <Typography variant="caption" color="text.secondary">
                  {trip.members?.length || 1}{" "}
                  {(trip.members?.length || 1) === 1 ? "member" : "members"} ·{" "}
                  {trip.currentUserRole}
                </Typography>
                <Box className="trip-card__budget">
                  <Typography variant="caption" color="text.secondary">
                    {trip.budget === null || trip.budget === undefined
                      ? "No budget"
                      : "Budget"}
                  </Typography>
                  {trip.budget !== null && trip.budget !== undefined && (
                    <Typography fontWeight={700}>
                      {new Intl.NumberFormat(undefined, {
                        style: "currency",
                        currency: trip.currency,
                        maximumFractionDigits: 2,
                      }).format(trip.budget)}
                    </Typography>
                  )}
                </Box>
                <Box className="trip-card__actions">
                  <Button
                    size="small"
                    startIcon={<PaymentsOutlinedIcon />}
                    onClick={() => onViewContributions(trip)}
                  >
                    Contributions
                  </Button>
                  {onManageMembers &&
                    ["owner", "manager"].includes(trip.currentUserRole) && (
                    <Button
                      size="small"
                      startIcon={<GroupOutlinedIcon />}
                      onClick={() => onManageMembers(trip)}
                    >
                      Members
                    </Button>
                  )}
                  {["owner", "manager"].includes(trip.currentUserRole) && (
                    <Button size="small" onClick={() => onEditTrip(trip)}>
                      Edit
                    </Button>
                  )}
                  {trip.currentUserRole === "owner" && (
                    <Button
                      size="small"
                      color="error"
                      onClick={() => onDeleteTrip(trip)}
                    >
                      Delete
                    </Button>
                  )}
                </Box>
              </Box>
            </Paper>
          ))}
        </Stack>
      )}
    </Box>
  );
}

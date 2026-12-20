import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";

function formatDate(value) {
  const datePart = value.slice(0, 10).split("-").map(Number);
  return new Date(datePart[0], datePart[1] - 1, datePart[2]).toLocaleDateString(
    undefined,
    { month: "short", day: "numeric", year: "numeric" },
  );
}

export default function TripDashboard({ trips, loading, onCreateTrip }) {
  return (
    <Box className="trip-dashboard">
      <Box className="trip-dashboard__heading">
        <Box>
          <Typography component="h2" variant="h6" fontWeight={700}>
            Your trips
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Trips you have created.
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
      ) : (
        <Stack spacing={1.5}>
          {trips.map((trip) => (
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
              </Box>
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
            </Paper>
          ))}
        </Stack>
      )}
    </Box>
  );
}

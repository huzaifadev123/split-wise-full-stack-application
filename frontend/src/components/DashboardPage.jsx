import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  FormControl,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";
import MailOutlineRoundedIcon from "@mui/icons-material/MailOutlineRounded";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import AvatarStack from "./ui/AvatarStack.jsx";
import EmptyState from "./ui/EmptyState.jsx";
import ErrorState from "./ui/ErrorState.jsx";
import FilterBar from "./ui/FilterBar.jsx";
import Money from "./ui/Money.jsx";
import { roundMoney } from "./ui/money-utils.js";
import NumberCounter from "./ui/NumberCounter.jsx";
import PageHeader from "./ui/PageHeader.jsx";
import RoleBadge from "./ui/RoleBadge.jsx";
import SearchInput from "./ui/SearchInput.jsx";
import Skeleton from "./ui/Skeleton.jsx";
import StatCard from "./ui/StatCard.jsx";
import { apiRequest, getErrorMessage } from "../api/client.js";

const recordRoles = ["owner", "manager", "treasurer"];

function formatTripDate(value) {
  if (!value) return "Date not set";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date not set"
    : date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

function contributionCents(data) {
  return (data?.contributions || []).reduce(
    (total, contribution) => total + roundMoney(contribution.amount),
    0,
  );
}

function TripCard({
  trip,
  contributionData,
  onEditTrip,
  onDeleteTrip,
  onManageMembers,
  onViewContributions,
}) {
  const contributionTotal = contributionCents(contributionData);
  const latestContribution = contributionData?.contributions?.[0];
  const members = trip.members || [];

  return (
    <Paper
      component="article"
      variant="outlined"
      sx={{
        minWidth: 0,
        p: { xs: 2, sm: 2.5 },
        borderRadius: 3,
        boxShadow: "0 1px 2px rgba(15,23,42,.06)",
        transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
        "&:hover": {
          transform: "translateY(-2px)",
          borderColor: "primary.main",
          boxShadow: "0 8px 24px rgba(15,23,42,.08)",
        },
        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
          "&:hover": { transform: "none" },
        },
      }}
    >
      <Stack spacing={2}>
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1.5 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography component="h3" variant="h2" noWrap title={trip.name}>
              {trip.name}
            </Typography>
            <Stack
              direction="row"
              spacing={0.75}
              sx={{
                mt: 0.75,
                minWidth: 0,
                alignItems: "center",
                color: "text.secondary",
              }}
            >
              <PlaceOutlinedIcon aria-hidden="true" fontSize="small" />
              <Typography variant="body2" noWrap>
                {trip.destination}
              </Typography>
            </Stack>
            <Stack
              direction="row"
              spacing={0.75}
              sx={{ mt: 0.5, alignItems: "center", color: "text.secondary" }}
            >
              <EventOutlinedIcon aria-hidden="true" fontSize="small" />
              <Typography variant="body2">
                {formatTripDate(trip.startDate)} – {formatTripDate(trip.endDate)}
              </Typography>
            </Stack>
          </Box>
          <RoleBadge role={trip.currentUserRole} />
        </Box>

        {trip.description && (
          <Typography variant="body2" color="text.secondary" noWrap>
            {trip.description}
          </Typography>
        )}

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            py: 1.5,
            borderTop: 1,
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Box>
            <Typography variant="caption" color="text.secondary">
              Contribution total
            </Typography>
            <Typography
              component="div"
              sx={{
                mt: 0.25,
                fontSize: 20,
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {contributionData ? (
                <Money
                  value={contributionTotal / 100}
                  currency={trip.currency}
                  color="text.primary"
                />
              ) : (
                "—"
              )}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {latestContribution
                ? `Last contribution ${formatTripDate(latestContribution.createdAt)}`
                : `Updated ${formatTripDate(trip.updatedAt || trip.createdAt)}`}
            </Typography>
          </Box>
          <AvatarStack members={members} />
        </Box>

        <Stack
          direction="row"
          useFlexGap
          sx={{ flexWrap: "wrap", gap: 1 }}
        >
          <Button
            component={Link}
            to={`/trips/${trip.id}`}
            variant="contained"
            endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
          >
            View trip
          </Button>
          {recordRoles.includes(trip.currentUserRole) && (
            <Button
              startIcon={<PaymentsOutlinedIcon aria-hidden="true" />}
              onClick={() => onViewContributions(trip)}
            >
              Record contribution
            </Button>
          )}
          {["owner", "manager"].includes(trip.currentUserRole) && (
            <Button
              startIcon={<GroupAddOutlinedIcon aria-hidden="true" />}
              onClick={() => onManageMembers(trip)}
            >
              Invite
            </Button>
          )}
          {["owner", "manager"].includes(trip.currentUserRole) && (
            <Button onClick={() => onEditTrip(trip)}>Edit</Button>
          )}
          {trip.currentUserRole === "owner" && (
            <Button color="error" onClick={() => onDeleteTrip(trip)}>
              Delete
            </Button>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}

// Show trip totals and recent contribution activity from existing endpoints.
export default function DashboardPage({
  user,
  token,
  trips,
  tripsLoading,
  tripsError,
  invitations,
  rejectionNotifications,
  contributionsVersion,
  onRetryTrips,
  onCreateTrip,
  onEditTrip,
  onDeleteTrip,
}) {
  const [query, setQuery] = useState("");
  const [ownership, setOwnership] = useState("all");
  const [sort, setSort] = useState("recent");
  const [selectedTripId, setSelectedTripId] = useState("");
  const [contributionResults, setContributionResults] = useState({});
  const [loadedKey, setLoadedKey] = useState("");
  const navigate = useNavigate();
  const openContribution = (trip) =>
    navigate(`/trips/${trip.id}`, { state: { openContributionForm: true } });
  const openMembers = (trip) =>
    navigate(`/trips/${trip.id}`, { state: { initialTab: "members" } });

  const tripIds = trips.map((trip) => trip.id).sort().join(",");
  const fetchKey = `${token}:${tripIds}:${contributionsVersion}`;
  const contributionLoading = Boolean(tripIds) && loadedKey !== fetchKey;

  useEffect(() => {
    if (!tripIds) return undefined;
    let active = true;
    const load = async () => {
      const entries = await Promise.all(
        trips.map(async (trip) => {
          try {
            const data = await apiRequest(
              `/api/trips/${trip.id}/contributions`,
              { token },
            );
            return [trip.id, { data, error: "" }];
          } catch (error) {
            return [trip.id, { data: null, error: getErrorMessage(error) }];
          }
        }),
      );
      if (!active) return;
      setContributionResults(Object.fromEntries(entries));
      setLoadedKey(fetchKey);
    };
    void load();
    return () => {
      active = false;
    };
  }, [fetchKey, token, tripIds, trips]);

  const myContributionsByCurrency = useMemo(() => {
    const totals = new Map();
    for (const trip of trips) {
      for (const contribution of contributionResults[trip.id]?.data
        ?.contributions || []) {
        if (contribution.member.id !== user?.id) continue;
        totals.set(
          trip.currency,
          (totals.get(trip.currency) || 0) + roundMoney(contribution.amount),
        );
      }
    }
    return [...totals.entries()].sort(([first], [second]) =>
      first.localeCompare(second),
    );
  }, [contributionResults, trips, user?.id]);

  const recordableTrips = trips.filter((trip) =>
    recordRoles.includes(trip.currentUserRole),
  );
  const selectedTrip =
    recordableTrips.find((trip) => trip.id === selectedTripId) ||
    recordableTrips[0];

  const visibleTrips = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = trips.filter((trip) => {
      const matchesQuery = `${trip.name} ${trip.destination} ${trip.description || ""}`
        .toLowerCase()
        .includes(normalizedQuery);
      const matchesOwnership =
        ownership === "all" ||
        (ownership === "owned"
          ? trip.currentUserRole === "owner"
          : trip.currentUserRole !== "owner");
      return matchesQuery && matchesOwnership;
    });
    return filtered.sort((first, second) => {
      if (sort === "name") return first.name.localeCompare(second.name);
      if (sort === "amount") {
        return (
          contributionCents(contributionResults[second.id]?.data) -
          contributionCents(contributionResults[first.id]?.data)
        );
      }
      return (
        new Date(second.updatedAt || second.createdAt).getTime() -
        new Date(first.updatedAt || first.createdAt).getTime()
      );
    });
  }, [contributionResults, ownership, query, sort, trips]);

  const activityItems = useMemo(
    () =>
      trips
        .flatMap((trip) =>
          (contributionResults[trip.id]?.data?.contributions || []).map(
            (contribution) => ({ ...contribution, tripName: trip.name }),
          ),
        )
        .sort(
          (first, second) =>
            new Date(second.createdAt).getTime() -
            new Date(first.createdAt).getTime(),
        )
        .slice(0, 5),
    [contributionResults, trips],
  );

  return (
    <Box sx={{ maxWidth: 1440, mx: "auto" }} aria-busy={tripsLoading || contributionLoading}>
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? "morning" : "day"}, ${user?.fullName?.split(" ")[0] || "there"}`}
        description="A clear view of your shared trips and contributions."
        action={
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon aria-hidden="true" />}
            onClick={onCreateTrip}
          >
            New trip
          </Button>
        }
      />

      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2, sm: 3 },
          mb: 3,
          borderRadius: 3,
          background:
            "linear-gradient(115deg, rgba(28,194,159,.09), transparent 70%)",
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 2,
            mb: 2,
          }}
        >
          <Box>
            <Typography component="h2" variant="h2">
              Net position
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Settlement balances aren’t available for this account yet.
            </Typography>
          </Box>
          <Typography variant="caption" color="text.secondary">
            Contribution summary
          </Typography>
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
            gap: 1.5,
          }}
        >
          <StatCard
            label="You are owed"
            value="—"
            detail="No settlement data"
            tone="success.dark"
          />
          <StatCard
            label="You owe"
            value="—"
            detail="No settlement data"
            tone="error.dark"
          />
          <StatCard
            label="Total trips"
            value={
              <NumberCounter
                value={trips.length}
                format="number"
                sx={{ fontVariantNumeric: "tabular-nums" }}
              />
            }
            detail={`${invitations.length} pending ${invitations.length === 1 ? "invitation" : "invitations"}`}
          />
        </Box>
        {!contributionLoading && myContributionsByCurrency.length > 0 && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 2, textAlign: "right" }}
          >
            You contributed{" "}
            {myContributionsByCurrency.map(([currency, cents], index) => (
              <Box component="span" key={currency}>
                {index > 0 ? " · " : ""}
                <Money
                  value={cents / 100}
                  currency={currency}
                  color="text.primary"
                  fontWeight={700}
                />
              </Box>
            ))}
            {" "}across your trips
          </Typography>
        )}
      </Paper>

      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={1.5}
        sx={{ mb: 4 }}
      >
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon aria-hidden="true" />}
          onClick={onCreateTrip}
          sx={{ minHeight: 48 }}
        >
          New trip
        </Button>
        <Button
          component={Link}
          to="/invitations"
          variant="outlined"
          startIcon={<MailOutlineRoundedIcon aria-hidden="true" />}
          sx={{ minHeight: 48 }}
        >
          Invitations {invitations.length > 0 ? `(${invitations.length})` : ""}
        </Button>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          sx={{ flex: 1, minWidth: 0 }}
        >
          <FormControl size="small" sx={{ minWidth: 120, flex: 1 }}>
            <Select
              value={selectedTrip?.id || ""}
              displayEmpty
              aria-label="Trip for new contribution"
              disabled={recordableTrips.length === 0}
              onChange={(event) => setSelectedTripId(event.target.value)}
            >
              {recordableTrips.length === 0 ? (
                <MenuItem value="">No trips available</MenuItem>
              ) : (
                recordableTrips.map((trip) => (
                  <MenuItem key={trip.id} value={trip.id}>
                    {trip.name}
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>
          <Button
            variant="outlined"
            startIcon={<PaymentsOutlinedIcon aria-hidden="true" />}
            onClick={() => selectedTrip && openContribution(selectedTrip)}
            disabled={!selectedTrip}
            sx={{
              minHeight: 48,
              whiteSpace: "nowrap",
              width: { xs: "100%", sm: "auto" },
            }}
          >
            Record contribution
          </Button>
        </Stack>
      </Stack>

      {tripsError ? (
        <ErrorState message={tripsError} onRetry={onRetryTrips} />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 320px" },
            gap: 3,
            alignItems: "start",
          }}
        >
          <Box component="section" aria-labelledby="trips-heading">
            <Box
              sx={{
                display: "flex",
                alignItems: { xs: "stretch", sm: "center" },
                flexDirection: { xs: "column", sm: "row" },
                justifyContent: "space-between",
                gap: 2,
                mb: 2,
              }}
            >
              <Box>
                <Typography id="trips-heading" component="h2" variant="h2">
                  Your trips
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {trips.length} {trips.length === 1 ? "trip" : "trips"} · contribution totals
                </Typography>
              </Box>
              {trips.length > 0 && (
                <SearchInput
                  label="Search trips"
                  value={query}
                  onChange={setQuery}
                />
              )}
            </Box>

            {trips.length > 0 && (
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                sx={{
                  mb: 2,
                  justifyContent: "space-between",
                  alignItems: { xs: "stretch", sm: "center" },
                }}
              >
                <FilterBar
                  label="Show"
                  value={ownership}
                  onChange={setOwnership}
                  options={[
                    { value: "all", label: "All" },
                    { value: "owned", label: "Owned" },
                    { value: "shared", label: "Shared" },
                  ]}
                />
                <FormControl size="small" sx={{ minWidth: 140 }}>
                  <Select
                    value={sort}
                    inputProps={{ "aria-label": "Sort trips" }}
                    onChange={(event) => setSort(event.target.value)}
                  >
                    <MenuItem value="recent">Recent</MenuItem>
                    <MenuItem value="name">Name</MenuItem>
                    <MenuItem value="amount">Amount</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
            )}

            {tripsLoading || contributionLoading ? (
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                  gap: 2,
                }}
              >
                {Array.from({ length: 4 }, (_, index) => (
                  <Paper key={index} variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
                    <Skeleton rows={4} height={24} />
                  </Paper>
                ))}
              </Box>
            ) : trips.length === 0 ? (
              <Paper variant="outlined" sx={{ borderRadius: 3 }}>
                <EmptyState
                  title="Create your first trip"
                  description="Invite your group and keep shared contributions organized in one place."
                  actionLabel="Create a trip"
                  onAction={onCreateTrip}
                />
              </Paper>
            ) : visibleTrips.length === 0 ? (
              <Paper variant="outlined" sx={{ borderRadius: 3 }}>
                <EmptyState
                  title="No trips match those filters"
                  description="Try another search or choose a different trip filter."
                />
              </Paper>
            ) : (
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
                  gap: 2,
                }}
              >
                {visibleTrips.map((trip) => {
                  const result = contributionResults[trip.id];
                  return (
                    <Box key={trip.id}>
                      {result?.error ? (
                        <Alert severity="warning" sx={{ mb: 1 }}>
                          Contribution summary unavailable for {trip.name}.
                        </Alert>
                      ) : null}
                      <TripCard
                        trip={trip}
                        contributionData={result?.data}
                        onEditTrip={onEditTrip}
                        onDeleteTrip={onDeleteTrip}
                        onManageMembers={openMembers}
                        onViewContributions={openContribution}
                      />
                    </Box>
                  );
                })}
              </Box>
            )}
          </Box>

          <Paper
            component="aside"
            variant="outlined"
            aria-labelledby="activity-heading"
            sx={{ p: 2.5, borderRadius: 3 }}
          >
            <Typography id="activity-heading" component="h2" variant="h2">
              Recent activity
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
              Latest contribution entries
            </Typography>
            {contributionLoading ? (
              <Skeleton rows={4} height={42} />
            ) : activityItems.length === 0 ? (
              <EmptyState
                title="No activity yet"
                description="New contribution records will appear here."
              />
            ) : (
              <Stack divider={<Box sx={{ borderBottom: 1, borderColor: "divider" }} />}>
                {activityItems.map((item) => (
                  <Box key={item.id} sx={{ py: 1.5 }}>
                    <Typography variant="body2">
                      <strong>{item.member.fullName || item.member.username || "A member"}</strong>
                      {" "}contributed to{" "}
                      <strong>{item.tripName}</strong>
                    </Typography>
                    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, mt: 0.75 }}>
                      <Typography variant="caption" color="text.secondary">
                        {formatTripDate(item.createdAt)}
                      </Typography>
                      <Money
                        value={item.amount}
                        currency={
                          trips.find((trip) =>
                            contributionResults[trip.id]?.data?.contributions?.some(
                              (contribution) => contribution.id === item.id,
                            ),
                          )?.currency || "USD"
                        }
                        color="text.primary"
                        variant="body2"
                        fontWeight={700}
                      />
                    </Box>
                  </Box>
                ))}
              </Stack>
            )}
            {rejectionNotifications.map((notification) => (
              <Alert key={notification.id} severity="info" sx={{ mt: 1 }}>
                {notification.message}
              </Alert>
            ))}
            <Button
              component={Link}
              to="/invitations"
              endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
              sx={{ mt: 1 }}
            >
              View invitations
            </Button>
          </Paper>
        </Box>
      )}
    </Box>
  );
}

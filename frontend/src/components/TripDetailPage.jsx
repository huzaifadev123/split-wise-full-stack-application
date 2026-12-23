import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Fab,
  MenuItem,
  Paper,
  Skeleton as MuiSkeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CalculateOutlinedIcon from "@mui/icons-material/CalculateOutlined";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import BalanceBar from "./ui/BalanceBar.jsx";
import CategoryChip from "./ui/CategoryChip.jsx";
import EmptyState from "./ui/EmptyState.jsx";
import ErrorState from "./ui/ErrorState.jsx";
import Money from "./ui/Money.jsx";
import Modal from "./ui/Modal.jsx";
import PageHeader from "./ui/PageHeader.jsx";
import RoleBadge from "./ui/RoleBadge.jsx";
import Tabs from "./ui/Tabs.jsx";
import ContributionFormDialog from "./ContributionFormDialog.jsx";
import TripMembersPanel from "./TripMembersPanel.jsx";
import { apiRequest, getErrorMessage } from "../api/client.js";
import { roundMoney } from "./ui/money-utils.js";
import { canRole } from "./ui/role-permissions.js";
import { getSettlementPlan } from "./ui/settlement-utils.js";

function tripDateRange(trip) {
  const format = (value) =>
    new Date(value).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  return `${format(trip.startDate)} – ${format(trip.endDate)}`;
}

function dayLabel(value) {
  return new Date(value).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function contributionDate(contribution) {
  return contribution.date || new Date(contribution.createdAt).toISOString().slice(0, 10);
}

function relativeTime(value) {
  const milliseconds = Date.now() - new Date(value).getTime();
  const minutes = Math.round(milliseconds / 60_000);
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  if (Math.abs(minutes) < 60) return formatter.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(-hours, "hour");
  return formatter.format(-Math.round(hours / 24), "day");
}

function categoryFromNote(note = "") {
  return note.match(/^\[Category: (Food|Transport|Lodging|Activity|Other)\]\s*/)?.[1] || "";
}

function noteWithoutCategory(note = "") {
  return note.replace(/^\[Category: (Food|Transport|Lodging|Activity|Other)\]\s*/, "");
}

function TransferList({ transfers, currency }) {
  if (transfers.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        Everyone is settled under an equal split of the recorded contributions.
      </Typography>
    );
  }

  return (
    <Stack spacing={1}>
      {transfers.map((transfer, index) => (
        <Stack
          key={`${transfer.from.id}-${transfer.to.id}-${index}`}
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
        >
          <Typography variant="body2">
            <strong>{transfer.from.fullName || transfer.from.username || "A member"}</strong>
            {" owes "}
            <strong>{transfer.to.fullName || transfer.to.username || "a member"}</strong>
          </Typography>
          <Money
            value={transfer.amountCents / 100}
            currency={currency}
            color="error.dark"
            fontWeight={700}
            sx={{ whiteSpace: "nowrap" }}
          />
        </Stack>
      ))}
    </Stack>
  );
}

function memberMapForTrip(trip, members) {
  return members.map((member) => {
    const tripMember = trip.members?.find(
      (item) => item.userId === member.id,
    );
    return {
      ...member,
      profilePicture: tripMember?.profilePicture || null,
    };
  });
}

// Show trip contributions and client-side contribution summaries.
export default function TripDetailPage({
  trips,
  tripsLoading,
  token,
  user,
  onEditTrip,
  onDeleteTrip,
  onContributionsChanged,
  onTripUpdated,
  notify,
}) {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const trip = trips.find((item) => item.id === tripId);
  const [tab, setTab] = useState("overview");
  const activeTab = location.state?.initialTab || tab;
  const [remoteResult, setRemoteResult] = useState(null);
  const [localResult, setLocalResult] = useState(null);
  const [requestError, setRequestError] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [memberFilter, setMemberFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (location.state?.openContributionForm) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.key, location.pathname, location.state, navigate]);

  const changeTab = (nextTab) => {
    setTab(nextTab);
    if (location.state?.initialTab || location.state?.openContributionForm) {
      navigate(location.pathname, { replace: true, state: null });
    }
  };

  useEffect(() => {
    if (!tripId || !token) return undefined;
    let active = true;
    apiRequest(`/api/trips/${tripId}/contributions`, { token })
      .then((result) => {
        if (!active) return;
        setRemoteResult({ tripId, result });
        setLocalResult(null);
        setRequestError(null);
      })
      .catch((error) => {
        if (active) {
          setRequestError({ tripId, message: getErrorMessage(error) });
        }
      });
    return () => {
      active = false;
    };
  }, [refreshVersion, token, tripId]);

  const data =
    localResult?.tripId === tripId
      ? localResult.result
      : remoteResult?.tripId === tripId
        ? remoteResult.result
        : null;
  const loading = !data && requestError?.tripId !== tripId;
  const error = requestError?.tripId === tripId ? requestError.message : "";
  const members = useMemo(
    () => (data && trip ? memberMapForTrip(trip, data.members) : []),
    [data, trip],
  );
  const totalCents = (data?.contributions || []).reduce(
    (total, contribution) => total + roundMoney(contribution.amount),
    0,
  );
  const personalCents = (data?.contributions || [])
    .filter((contribution) => contribution.member.id === user?.id)
    .reduce((total, contribution) => total + roundMoney(contribution.amount), 0);

  const groupedContributions = useMemo(() => {
    const filtered = (data?.contributions || []).filter((contribution) => {
      const matchesMember =
        !memberFilter || contribution.member.id === memberFilter;
      const date = contributionDate(contribution);
      const matchesDate = !dateFilter || date === dateFilter;
      return matchesMember && matchesDate;
    });
    const groups = new Map();
    for (const contribution of filtered) {
      const key = contributionDate(contribution);
      groups.set(key, [...(groups.get(key) || []), contribution]);
    }
    return [...groups.entries()].sort(([first], [second]) =>
      second.localeCompare(first),
    );
  }, [data?.contributions, dateFilter, memberFilter]);

  const categorizedTotals = useMemo(() => {
    const totals = new Map();
    for (const contribution of data?.contributions || []) {
      const category = categoryFromNote(contribution.note);
      if (category) {
        totals.set(
          category,
          (totals.get(category) || 0) + roundMoney(contribution.amount),
        );
      }
    }
    return [...totals.entries()].sort((first, second) => second[1] - first[1]);
  }, [data?.contributions]);
  const settlementPlan = useMemo(() => getSettlementPlan(members), [members]);

  const canRecord = data?.canRecord ?? canRole(trip?.currentUserRole, "recordContribution");
  const canInvite = canRole(trip?.currentUserRole, "inviteMember");
  const canEdit = canRole(trip?.currentUserRole, "editTrip");
  const canSelectAnyMember = ["owner", "manager"].includes(trip?.currentUserRole);

  const recordContribution = async (values) => {
    if (!trip || !data) return false;
    setSaving(true);
    const optimisticId = `optimistic-${Date.now()}`;
    const optimistic = {
      id: optimisticId,
      member: {
        id: values.memberId,
        fullName: values.member.fullName || "",
        username: values.member.username || "",
      },
      recordedBy: {
        id: user.id,
        fullName: user.fullName,
        username: user.username,
      },
      amount: values.amount,
      note: values.note,
      paymentMode: values.paymentMode,
      imageUrl: null,
      date: values.date,
      createdAt: new Date().toISOString(),
    };
    const previous = data;
    const updatedMembers = data.members.map((member) =>
      member.id === values.memberId
        ? {
            ...member,
            total:
              (roundMoney(member.total) + roundMoney(values.amount)) / 100,
          }
        : member,
    );
    setLocalResult({
      tripId,
      result: {
        ...data,
        members: updatedMembers,
        contributions: [optimistic, ...data.contributions],
      },
    });

    try {
      const body = new FormData();
      body.set("memberId", values.memberId);
      body.set("amount", String(values.amount));
      body.set("date", values.date);
      body.set("note", values.note || "");
      body.set("paymentMode", values.paymentMode || "online");
      if (values.image) body.set("image", values.image);
      const response = await apiRequest(`/api/trips/${tripId}/contributions`, {
        method: "POST",
        token,
        body,
      });
      setLocalResult((current) => {
        if (current?.tripId !== tripId) return current;
        return {
          tripId,
          result: {
            ...current.result,
            contributions: current.result.contributions.map((contribution) =>
              contribution.id === optimisticId
                ? response.contribution
                : contribution,
            ),
          },
        };
      });
      onContributionsChanged();
      notify("Contribution recorded.", "success");
      setAddOpen(false);
      if (location.state?.openContributionForm) {
        navigate(location.pathname, { replace: true, state: null });
      }
      return true;
    } catch (requestFailure) {
      setLocalResult({ tripId, result: previous });
      notify(getErrorMessage(requestFailure), "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  if (!trip) {
    return tripsLoading ? (
      <Box sx={{ maxWidth: 900, mx: "auto" }}>
        <MuiSkeleton variant="rounded" height={64} sx={{ mb: 2 }} />
        <MuiSkeleton variant="rounded" height={280} />
      </Box>
    ) : (
      <ErrorState
        message="This trip isn’t available in your account."
        onRetry={() => navigate("/dashboard")}
      />
    );
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto" }}>
      <Box
        sx={{
          position: "sticky",
          top: 64,
          zIndex: (theme) => theme.zIndex.appBar - 1,
          mx: { xs: -2, sm: -3, lg: -5 },
          px: { xs: 2, sm: 3, lg: 5 },
          py: 1.5,
          mb: 2,
          borderBottom: 1,
          borderColor: "divider",
          bgcolor: "background.default",
        }}
      >
        <Button
          component={Link}
          to="/dashboard"
          startIcon={<ArrowBackRoundedIcon aria-hidden="true" />}
          sx={{ mb: 0.5 }}
        >
          Dashboard
        </Button>
        <PageHeader
          title={trip.name}
          description={`${trip.destination} · ${tripDateRange(trip)}`}
          action={
            <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 1 }}>
              <RoleBadge role={trip.currentUserRole} />
              {canInvite && (
                <Button
                  startIcon={<GroupAddOutlinedIcon aria-hidden="true" />}
                  onClick={() => changeTab("members")}
                >
                  Invite member
                </Button>
              )}
              {canRecord && (
                <Button
                  variant="contained"
                  startIcon={<AddRoundedIcon aria-hidden="true" />}
                  onClick={() => setAddOpen(true)}
                  sx={{
                    display: { xs: "none", sm: "inline-flex" },
                    minWidth: 166,
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                  }}
                >
                  Add contribution
                </Button>
              )}
              <Button
                startIcon={<CalculateOutlinedIcon aria-hidden="true" />}
                onClick={() => setSettleOpen(true)}
              >
                Settle up
              </Button>
              {canEdit && (
                <Button
                  aria-label="Edit trip details"
                  onClick={() => onEditTrip(trip)}
                  sx={{ minWidth: 44 }}
                >
                  <EditOutlinedIcon aria-hidden="true" />
                </Button>
              )}
            </Stack>
          }
        />
      </Box>

      <Tabs
        value={activeTab}
        onChange={changeTab}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "contributions", label: "Contributions" },
          { value: "members", label: "Members" },
          { value: "settings", label: "Settings" },
        ]}
      />

      {loading && (
        <Box sx={{ display: "grid", gap: 2 }}>
          <MuiSkeleton variant="rounded" height={180} />
          <MuiSkeleton variant="rounded" height={280} />
        </Box>
      )}
      {!loading && error && <ErrorState message={error} onRetry={() => setRefreshVersion((v) => v + 1)} />}

      {data && activeTab === "overview" && (
        <Paper
          role="tabpanel"
          id="panel-overview"
          aria-labelledby="tab-overview"
          variant="outlined"
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) 320px" },
            gap: 2.5,
            p: { xs: 1.5, sm: 2.5 },
            borderRadius: 3,
          }}
        >
          <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
            <PageHeader
              title="Contribution summary"
              description="Recorded member contributions. These are not expense balances."
              headingComponent="h2"
            />
            {members.length === 0 ? (
              <EmptyState
                title="No members to summarize"
                description="Trip contributions will be grouped by member here."
              />
            ) : (
              <Stack spacing={2.25}>
                {members.map((member) => (
                  <BalanceBar
                    key={member.id}
                    label={member.fullName || member.username || "Trip member"}
                    value={roundMoney(member.total) / 100}
                    maximum={totalCents / 100}
                    currency={trip.currency}
                  />
                ))}
              </Stack>
            )}
            <Box sx={{ mt: 2.5, pt: 2.5, borderTop: 1, borderColor: "divider" }}>
              <Typography component="h3" variant="h2" sx={{ mb: 0.75 }}>
                Suggested transfers
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                Equal split estimate based on the Contribution summary.
              </Typography>
              <TransferList
                transfers={settlementPlan.transfers}
                currency={trip.currency}
              />
            </Box>
          </Paper>
          <Stack spacing={2.5}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
              <Typography component="h2" variant="h2">
                Your contribution
              </Typography>
              <Typography sx={{ mt: 1, fontSize: 28, fontWeight: 700 }}>
                <Money
                  value={personalCents / 100}
                  currency={trip.currency}
                  color="text.primary"
                />
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Recorded for you in this trip
              </Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
              <Typography component="h2" variant="h2">
                Trip contribution total
              </Typography>
              <Typography sx={{ mt: 1, fontSize: 28, fontWeight: 700 }}>
                <Money
                  value={totalCents / 100}
                  currency={trip.currency}
                  color="text.primary"
                />
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {data.contributions.length} recorded entries
              </Typography>
            </Paper>
            {categorizedTotals.length > 0 && (
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
                <Typography component="h2" variant="h2" sx={{ mb: 1.5 }}>
                  Categories in notes
                </Typography>
                <Stack spacing={1}>
                  {categorizedTotals.map(([category, cents]) => (
                    <Stack
                      key={category}
                      direction="row"
                      sx={{
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <CategoryChip label={category} />
                      <Money
                        value={cents / 100}
                        currency={trip.currency}
                        color="text.primary"
                        fontWeight={700}
                      />
                    </Stack>
                  ))}
                </Stack>
              </Paper>
            )}
          </Stack>
        </Paper>
      )}

      {data && activeTab === "contributions" && (
        <Box
          role="tabpanel"
          id="panel-contributions"
          aria-labelledby="tab-contributions"
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              flexWrap: { xs: "nowrap", sm: "wrap" },
              gap: 1.5,
              mb: 2,
            }}
          >
            <TextField
              select
              label="Filter by member"
              value={memberFilter}
              onChange={(event) => setMemberFilter(event.target.value)}
              sx={{
                minWidth: { sm: 220 },
                width: { sm: "auto" },
                flex: { sm: "1 1 220px" },
              }}
            >
              <MenuItem value="">All members</MenuItem>
              {members.map((member) => (
                <MenuItem key={member.id} value={member.id}>
                  {member.fullName || member.username || "Trip member"}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Contribution date"
              type="date"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{
                width: { sm: "auto" },
                flex: { sm: "1 1 190px" },
              }}
            />
            {canRecord && (
              <Button
                variant="contained"
                startIcon={<AddRoundedIcon aria-hidden="true" />}
                onClick={() => setAddOpen(true)}
                sx={{
                  display: { xs: "none", sm: "inline-flex" },
                  minWidth: 166,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                Add contribution
              </Button>
            )}
          </Box>
          {groupedContributions.length === 0 ? (
            <Paper variant="outlined" sx={{ borderRadius: 3 }}>
              <EmptyState
                title="No contributions found"
                description={
                  data.contributions.length
                    ? "Adjust the filters or record a new contribution."
                    : "Recorded contributions will appear in this timeline."
                }
                actionLabel={canRecord ? "Add contribution" : undefined}
                onAction={canRecord ? () => setAddOpen(true) : undefined}
                actionSx={{ display: { xs: "none", sm: "inline-flex" } }}
              />
            </Paper>
          ) : (
            <Stack spacing={2}>
              {groupedContributions.map(([date, contributions]) => (
                <Box key={date}>
                  <Typography
                    component="h2"
                    variant="subtitle2"
                    color="text.secondary"
                    sx={{ mb: 1 }}
                  >
                    {dayLabel(date)}
                  </Typography>
                  <Paper variant="outlined" sx={{ borderRadius: 3, overflow: "hidden" }}>
                    {contributions.map((contribution, index) => {
                      const category = categoryFromNote(contribution.note);
                      const tripMember = members.find(
                        (member) => member.id === contribution.member.id,
                      );
                      return (
                        <Box
                          key={contribution.id}
                          sx={{
                            display: "grid",
                            gridTemplateColumns: "minmax(0, 1fr) auto",
                            gap: 2,
                            p: { xs: 2, sm: 2.5 },
                            borderBottom:
                              index < contributions.length - 1 ? 1 : 0,
                            borderColor: "divider",
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography fontWeight={700} noWrap>
                              {contribution.member.fullName ||
                                contribution.member.username ||
                                "Trip member"}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Recorded by{" "}
                              {contribution.recordedBy.fullName ||
                                contribution.recordedBy.username ||
                                "Trip member"}{" "}
                              · {relativeTime(contribution.createdAt)}
                            </Typography>
                            {contribution.note && (
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 1,
                                  flexWrap: "wrap",
                                  mt: 0.75,
                                }}
                              >
                                {category && <CategoryChip label={category} />}
                                <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                                  {noteWithoutCategory(contribution.note)}
                                </Typography>
                              </Box>
                            )}
                            {tripMember?.role && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ display: "block", mt: 0.5 }}
                              >
                                {tripMember.role}
                              </Typography>
                            )}
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: "block", mt: 0.5 }}
                            >
                              Payment: {(contribution.paymentMode || "online").replace("_", " ")}
                            </Typography>
                            {contribution.imageUrl && (
                              <Box
                                component="button"
                                type="button"
                                onClick={() => setSelectedImage(contribution.imageUrl)}
                                aria-label="Open contribution proof image"
                                sx={{
                                  display: "block",
                                  mt: 1,
                                  p: 0,
                                  width: 96,
                                  height: 72,
                                  borderRadius: 1.5,
                                  border: 1,
                                  borderColor: "divider",
                                  overflow: "hidden",
                                  cursor: "zoom-in",
                                  background: "transparent",
                                  "&:hover": { opacity: 0.85 },
                                }}
                              >
                                <Box
                                  component="img"
                                  src={contribution.imageUrl}
                                  alt="Contribution proof"
                                  sx={{
                                    display: "block",
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                  }}
                                />
                              </Box>
                            )}
                          </Box>
                          <Money
                            value={contribution.amount}
                            currency={trip.currency}
                            showSign
                            color="success.dark"
                            fontWeight={700}
                            sx={{ whiteSpace: "nowrap", alignSelf: "start" }}
                          />
                        </Box>
                      );
                    })}
                  </Paper>
                </Box>
              ))}
            </Stack>
          )}
        </Box>
      )}

      {data && activeTab === "members" && (
        <TripMembersPanel
          key={trip.id}
          trip={trip}
          token={token}
          notify={notify}
          onTripUpdated={onTripUpdated}
        />
      )}
      {data && activeTab === "settings" && (
        <Stack
          role="tabpanel"
          id="panel-settings"
          aria-labelledby="tab-settings"
          spacing={2}
        >
          <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}
            >
              <Box>
                <Typography component="h2" variant="h2">
                  Trip details
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  {trip.name} · {trip.destination} · {tripDateRange(trip)}
                </Typography>
                {trip.budget != null && (
                  <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                    Budget: <Money value={trip.budget} currency={trip.currency} />
                  </Typography>
                )}
              </Box>
              {canEdit && (
                <Button
                  variant="outlined"
                  startIcon={<EditOutlinedIcon aria-hidden="true" />}
                  onClick={() => onEditTrip(trip)}
                >
                  Edit trip details
                </Button>
              )}
            </Stack>
            <Alert severity="info" sx={{ mt: 2 }}>
              Trip archiving is not supported by the current API.
            </Alert>
          </Paper>
          {canRole(trip.currentUserRole, "deleteTrip") && (
            <Paper
              variant="outlined"
              sx={{
                p: { xs: 2, sm: 3 },
                borderRadius: 3,
                borderColor: "error.main",
              }}
            >
              <Typography component="h2" variant="h2" color="error.dark">
                Danger zone
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
                Permanently delete this trip and its associated data.
              </Typography>
              <Button
                color="error"
                variant="outlined"
                onClick={() => onDeleteTrip(trip)}
              >
                Delete trip
              </Button>
            </Paper>
          )}
        </Stack>
      )}

      {canRecord && (
        <Fab
          color="primary"
          variant="extended"
          aria-label="Add contribution"
          onClick={() => setAddOpen(true)}
          sx={{
            display: { xs: "flex", md: "none" },
            position: "fixed",
            right: 16,
            bottom: 88,
            zIndex: (theme) => theme.zIndex.appBar - 1,
          }}
        >
          <AddRoundedIcon aria-hidden="true" sx={{ mr: 1 }} />
          Add contribution
        </Fab>
      )}

      <ContributionFormDialog
        key={addOpen || Boolean(location.state?.openContributionForm) ? "open" : "closed"}
        open={
          addOpen ||
          (Boolean(location.state?.openContributionForm) && Boolean(data))
        }
        onClose={() => {
          setAddOpen(false);
          if (location.state?.openContributionForm) {
            navigate(location.pathname, { replace: true, state: null });
          }
        }}
        onSubmit={recordContribution}
        members={members}
        currency={trip.currency}
        saving={saving}
        currentUserId={user?.id}
        canSelectAnyMember={canSelectAnyMember}
      />
      <Modal
        open={settleOpen}
        title="Settle up"
        onClose={() => setSettleOpen(false)}
        maxWidth="sm"
      >
        <Alert severity="info" sx={{ mb: 2 }}>
          These are client-side equal-split estimates based on the Contribution
          summary, not expense balances.
        </Alert>
        <Typography component="h2" variant="h2" sx={{ mb: 1.5 }}>
          Suggested transfers
        </Typography>
        <TransferList
          transfers={settlementPlan.transfers}
          currency={trip.currency}
        />
      </Modal>

      <Modal
        open={Boolean(selectedImage)}
        title="Contribution proof"
        onClose={() => setSelectedImage(null)}
        maxWidth="md"
      >
        {selectedImage && (
          <Box
            component="img"
            src={selectedImage}
            alt="Contribution proof enlarged"
            sx={{
              display: "block",
              width: "100%",
              maxHeight: "70vh",
              objectFit: "contain",
              borderRadius: 1.5,
            }}
          />
        )}
      </Modal>

    </Box>
  );
}

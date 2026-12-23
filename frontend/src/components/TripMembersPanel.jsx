import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";
import ConfirmDialog from "./ui/ConfirmDialog.jsx";
import DataTable from "./ui/DataTable.jsx";
import EmptyState from "./ui/EmptyState.jsx";
import ErrorState from "./ui/ErrorState.jsx";
import PageHeader from "./ui/PageHeader.jsx";
import RoleBadge from "./ui/RoleBadge.jsx";
import Skeleton from "./ui/Skeleton.jsx";
import { apiRequest, getErrorMessage } from "../api/client.js";
import { canRole } from "./ui/role-permissions.js";

const editableRoles = ["manager", "treasurer", "member"];
const emptyMembers = [];

function formatInviteDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Recently"
    : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// Manage trip members and pending invites using supported endpoints only.
export default function TripMembersPanel({
  trip,
  token,
  notify,
  onTripUpdated,
}) {
  const canInvite = canRole(trip.currentUserRole, "inviteMember");
  const canChangeRoles = canRole(trip.currentUserRole, "changeRoles");
  const canRemove = canRole(trip.currentUserRole, "removeMember");
  const canManage = canInvite || canChangeRoles || canRemove;
  const [remoteData, setRemoteData] = useState(null);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [selectedInvitees, setSelectedInvitees] = useState([]);
  const [emailError, setEmailError] = useState("");
  const [busy, setBusy] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [optimisticMembers, setOptimisticMembers] = useState(null);
  const tripMembers = trip.members || emptyMembers;

  useEffect(() => {
    if (!canManage) return undefined;
    let active = true;
    apiRequest(`/api/trips/${trip.id}/members`, { token })
      .then((result) => {
        if (!active) return;
        setRemoteData(result);
        setOptimisticMembers(null);
        setError("");
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      });
    return () => {
      active = false;
    };
  }, [canManage, refreshVersion, token, trip.id]);

  const members = useMemo(() => {
    if (optimisticMembers) return optimisticMembers;
    if (canManage && remoteData) return remoteData.members;
    return tripMembers.map((member) => ({
      userId: member.userId,
      fullName: member.fullName,
      username: member.username,
      profilePicture: member.profilePicture,
      role: member.role,
    }));
  }, [canManage, optimisticMembers, remoteData, tripMembers]);
  const invitations = remoteData?.invitations || [];
  const invitees = remoteData?.invitees || [];

  const invite = async (event) => {
    event.preventDefault();
    const availableInvitees = selectedInvitees.filter((invitee) => invitee.available);
    if (availableInvitees.length === 0) {
      setEmailError("Select at least one registered user.");
      return;
    }

    const optimisticInvitations = availableInvitees.map((invitee, index) => ({
      id: `pending-${Date.now()}-${index}`,
      email: invitee.email,
      createdAt: new Date().toISOString(),
    }));
    const previousInvitations = invitations;
    setBusy(true);
    setRemoteData((current) => ({
      members: current?.members || members,
      invitees: current?.invitees || invitees,
      invitations: [...optimisticInvitations, ...(current?.invitations || [])],
    }));
    try {
      const result = await apiRequest(`/api/trips/${trip.id}/invitations`, {
        method: "POST",
        token,
        body: JSON.stringify({
          emails: availableInvitees.map((invitee) => invitee.email),
        }),
      });
      setSelectedInvitees([]);
      setEmailError("");
      setRefreshVersion((version) => version + 1);
      onTripUpdated();
      notify(result.message || "Invitations sent.", "success");
    } catch (requestError) {
      setRemoteData((current) => ({
        members: current?.members || members,
        invitees: current?.invitees || invitees,
        invitations: previousInvitations,
      }));
      notify(getErrorMessage(requestError), "error");
    } finally {
      setBusy(false);
    }
  };

  const updateRole = async (userId, role) => {
    const previous = members;
    setBusy(true);
    setOptimisticMembers(
      members.map((member) =>
        member.userId === userId ? { ...member, role } : member,
      ),
    );
    try {
      await apiRequest(`/api/trips/${trip.id}/members/${userId}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ role }),
      });
      onTripUpdated();
      notify("Member role updated.", "success");
    } catch (requestError) {
      setOptimisticMembers(previous);
      notify(getErrorMessage(requestError), "error");
    } finally {
      setBusy(false);
    }
  };

  const removeMember = async () => {
    if (!memberToRemove) return;
    const target = memberToRemove;
    const previous = members;
    setBusy(true);
    setMemberToRemove(null);
    setOptimisticMembers(
      members.filter((member) => member.userId !== target.userId),
    );
    try {
      await apiRequest(`/api/trips/${trip.id}/members/${target.userId}`, {
        method: "DELETE",
        token,
      });
      onTripUpdated();
      notify("Member removed from trip.", "success");
    } catch (requestError) {
      setOptimisticMembers(previous);
      notify(getErrorMessage(requestError), "error");
    } finally {
      setBusy(false);
    }
  };

  const loading = canManage && !remoteData && !error;
  const memberIdentity = (member) => (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", minWidth: 0 }}>
      <Avatar
        src={member.profilePicture || undefined}
        alt=""
        sx={{ width: 44, height: 44 }}
      >
        {member.fullName?.charAt(0) || member.username?.charAt(0) || "?"}
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography fontWeight={700} noWrap>
          {member.fullName || member.username || "Trip member"}
        </Typography>
        {member.username && (
          <Typography variant="caption" color="text.secondary">
            @{member.username}
          </Typography>
        )}
      </Box>
    </Stack>
  );
  const memberRoleControl = (member) => {
    const isOwner = member.role === "owner";
    return canChangeRoles && !isOwner ? (
      <TextField
        select
        size="small"
        label={`Role for ${member.fullName || member.username}`}
        value={member.role}
        disabled={busy}
        onChange={(event) => updateRole(member.userId, event.target.value)}
        sx={{ minWidth: { xs: 122, sm: 150 } }}
      >
        {editableRoles.map((role) => (
          <MenuItem key={role} value={role}>
            {role[0].toUpperCase() + role.slice(1)}
          </MenuItem>
        ))}
      </TextField>
    ) : (
      <RoleBadge role={member.role} />
    );
  };
  const canRemoveMember = (member) =>
    canRemove &&
    member.role !== "owner" &&
    (trip.currentUserRole === "owner" || member.role !== "manager");
  const memberActions = (member) =>
    canRemoveMember(member) ? (
      <Button
        color="error"
        disabled={busy}
        onClick={() => setMemberToRemove(member)}
      >
        Remove
      </Button>
    ) : null;

  return (
    <Box>
      <PageHeader
        title="Members"
        description={`${members.length} ${members.length === 1 ? "person" : "people"} in ${trip.name}`}
        headingComponent="h2"
      />

      {canInvite && (
        <Paper
          component="form"
          onSubmit={invite}
          variant="outlined"
          sx={{ p: { xs: 2, sm: 2.5 }, mb: 3, borderRadius: 3 }}
        >
          <Typography component="h2" variant="h2" sx={{ mb: 1.5 }}>
            Invite a member
          </Typography>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.25}
            sx={{ alignItems: { xs: "stretch", sm: "flex-start" } }}
          >
            <Autocomplete
              multiple
              options={invitees}
              value={selectedInvitees}
              disabled={busy}
              disableCloseOnSelect
              getOptionDisabled={(option) => !option.available}
              getOptionLabel={(option) => option.email || option.username || option.fullName}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              onChange={(_event, value) => {
                setSelectedInvitees(value);
                setEmailError("");
              }}
              renderOption={(props, option) => (
                <Box component="li" {...props} key={option.id}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography fontWeight={600} noWrap>
                      {option.fullName || option.username || option.email}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {option.email}
                      {!option.available && ` · ${option.unavailableReason}`}
                    </Typography>
                  </Box>
                </Box>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Registered users"
                  placeholder={selectedInvitees.length ? "Add another user" : "Search by name, username, or email"}
                  error={Boolean(emailError)}
                  helperText={emailError || "Select one or more registered SplitWise users."}
                  required={selectedInvitees.length === 0}
                />
              )}
              sx={{ flex: 1, minWidth: 0 }}
            />
            <Button
              type="submit"
              variant="contained"
              startIcon={<GroupAddOutlinedIcon aria-hidden="true" />}
              disabled={busy || selectedInvitees.filter((invitee) => invitee.available).length === 0}
            >
              Send invites
            </Button>
          </Stack>
        </Paper>
      )}

      {error ? (
        <ErrorState
          message={error}
          onRetry={() => setRefreshVersion((version) => version + 1)}
        />
      ) : loading ? (
        <Skeleton rows={4} height={76} />
      ) : members.length === 0 ? (
        <Paper variant="outlined" sx={{ borderRadius: 3 }}>
          <EmptyState
            title="No trip members yet"
            description="Trip members will appear here."
          />
        </Paper>
      ) : (
        <DataTable
          ariaLabel="Trip members"
          rows={members}
          getRowId={(member) => member.userId}
          columns={[
            {
              key: "member",
              label: "Member",
              render: memberIdentity,
            },
            {
              key: "role",
              label: "Role",
              render: memberRoleControl,
            },
            {
              key: "actions",
              label: "Actions",
              align: "right",
              render: memberActions,
            },
          ]}
          renderMobileCard={(member) => (
            <Paper
              component="article"
              variant="outlined"
              sx={{ p: 1.5, borderRadius: 3 }}
            >
              {memberIdentity(member)}
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  mt: 1.5,
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                {memberRoleControl(member)}
                {memberActions(member)}
              </Stack>
            </Paper>
          )}
        />
      )}

      {canManage && !loading && !error && (
        <Box component="section" sx={{ mt: 4 }}>
          <PageHeader
            title="Pending invitations"
            description="Track invitations sent to registered users."
            headingComponent="h2"
          />
          {invitations.length === 0 ? (
            <Paper variant="outlined" sx={{ borderRadius: 3 }}>
              <EmptyState
                title="No pending invitations"
                description="New invitations will appear here."
              />
            </Paper>
          ) : (
            <Stack spacing={1}>
              {invitations.map((invitation) => (
                <Paper
                  key={invitation.id}
                  variant="outlined"
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 2,
                    p: 1.75,
                    borderRadius: 2.5,
                  }}
                >
                  <Box>
                    <Typography fontWeight={600}>{invitation.email}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Sent {formatInviteDate(invitation.createdAt)}
                    </Typography>
                  </Box>
                  <Alert severity="info" sx={{ py: 0 }}>
                    Pending
                  </Alert>
                </Paper>
              ))}
            </Stack>
          )}
        </Box>
      )}

      {!canManage && (
        <Alert severity="info" sx={{ mt: 2 }}>
          Your role is read-only for member management.
        </Alert>
      )}

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        title="Remove trip member?"
        description={`Remove ${memberToRemove?.fullName || memberToRemove?.username || "this member"} from ${trip.name}?`}
        confirmLabel="Remove member"
        busy={busy}
        onClose={() => setMemberToRemove(null)}
        onConfirm={removeMember}
      />
    </Box>
  );
}

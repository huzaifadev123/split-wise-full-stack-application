import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, CssBaseline, Snackbar, ThemeProvider } from "@mui/material";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import AuthPage from "./components/AuthPage.jsx";
import CreateTripDialog from "./components/CreateTripDialog.jsx";
import DeleteTripDialog from "./components/DeleteTripDialog.jsx";
import LandingPage from "./components/LandingPage.jsx";
import DashboardPage from "./components/DashboardPage.jsx";
import TripDetailPage from "./components/TripDetailPage.jsx";
import InvitationsPage from "./components/InvitationsPage.jsx";
import ProfilePage from "./components/ProfilePage.jsx";
import TripMembersDialog from "./components/TripMembersDialog.jsx";
import TripContributionsDialog from "./components/TripContributionsDialog.jsx";
import AppShell from "./components/ui/AppShell.jsx";
import RoutePlaceholder from "./components/ui/RoutePlaceholder.jsx";
import { apiRequest, getErrorMessage, TOKEN_KEY } from "./api/client.js";
import { createAppTheme } from "./theme.js";
import "./App.css";

const COLOR_MODE_KEY = "splitwise.colorMode";
const authModeByPath = {
  "/login": "login",
  "/register": "register",
  "/forgot-password": "forgot",
  "/reset-password": "reset",
};
const authPathByMode = Object.fromEntries(
  Object.entries(authModeByPath).map(([path, mode]) => [mode, path]),
);

function getInitialColorMode() {
  const savedMode = localStorage.getItem(COLOR_MODE_KEY);
  if (savedMode === "light" || savedMode === "dark") return savedMode;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function App() {
 const navigate = useNavigate();
 const location = useLocation();
 const routeAuthMode = authModeByPath[location.pathname];
 const currentAuthMode = routeAuthMode || "login";
 const [themeMode, setThemeMode] = useState(getInitialColorMode);
 const theme = useMemo(() => createAppTheme(themeMode), [themeMode]);
 const [user, setUser] = useState(null);
 const [token, setToken] = useState(
   () => sessionStorage.getItem(TOKEN_KEY) || "",
 );
 const [loadingSession, setLoadingSession] = useState(() =>
   Boolean(sessionStorage.getItem(TOKEN_KEY)),
 );
 const [trips, setTrips] = useState([]);
 const [tripsError, setTripsError] = useState("");
 const [invitations, setInvitations] = useState([]);
 const [rejectionNotifications, setRejectionNotifications] = useState([]);
 const [tripsLoading, setTripsLoading] = useState(false);
 const [invitationBusyId, setInvitationBusyId] = useState("");
 const [resetEmail, setResetEmail] = useState("");
 const [authBusy, setAuthBusy] = useState(false);
 const [profileBusy, setProfileBusy] = useState(false);
 const [createTripOpen, setCreateTripOpen] = useState(false);
 const [createTripBusy, setCreateTripBusy] = useState(false);
 const [editingTrip, setEditingTrip] = useState(null);
 const [deletingTrip, setDeletingTrip] = useState(null);
 const [deleteTripBusy, setDeleteTripBusy] = useState(false);
 const [managingTripId, setManagingTripId] = useState("");
 const [memberData, setMemberData] = useState(null);
 const [membersLoading, setMembersLoading] = useState(false);
 const [membersBusy, setMembersBusy] = useState(false);
 const [contributionsTripId, setContributionsTripId] = useState("");
 const [contributionsData, setContributionsData] = useState(null);
 const [contributionsLoading, setContributionsLoading] = useState(false);
 const [contributionSaving, setContributionSaving] = useState(false);
 const [contributionsVersion, setContributionsVersion] = useState(0);
 const notificationPollingFailed = useRef(false);
 const [toast, setToast] = useState({
   open: false,
   message: "",
   severity: "success",
 });

 useEffect(() => {
   if (localStorage.getItem(COLOR_MODE_KEY)) return undefined;

   const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
   const updateMode = (event) => setThemeMode(event.matches ? "dark" : "light");
   mediaQuery.addEventListener("change", updateMode);
   return () => mediaQuery.removeEventListener("change", updateMode);
 }, []);

 const toggleTheme = () => {
   const nextMode = themeMode === "dark" ? "light" : "dark";
   localStorage.setItem(COLOR_MODE_KEY, nextMode);
   setThemeMode(nextMode);
 };

 const notify = useCallback(
   (message, severity = "success") =>
     setToast({ open: true, message, severity }),
   [],
 );

 const loadTripNotifications = useCallback(
   async (sessionToken) => {
     try {
       const result = await apiRequest("/api/trips/notifications", {
         token: sessionToken,
       });
       notificationPollingFailed.current = false;
       setRejectionNotifications((current) => {
         const existingIds = new Set(current.map((notification) => notification.id));
         return [
           ...current,
           ...result.notifications.filter(
             (notification) => !existingIds.has(notification.id),
           ),
         ];
       });
     } catch (error) {
       if (!notificationPollingFailed.current) {
         notify(getErrorMessage(error), "error");
       }
       notificationPollingFailed.current = true;
     }
   },
   [notify],
 );

 const loadTrips = useCallback(
   async (sessionToken) => {
     setTripsLoading(true);
     setTripsError("");
     try {
       const [tripsResult, invitationsResult] = await Promise.all([
         apiRequest("/api/trips", { token: sessionToken }),
         apiRequest("/api/trips/invitations", { token: sessionToken }),
       ]);
       setTrips(tripsResult.trips);
       setInvitations(invitationsResult.invitations);
       await loadTripNotifications(sessionToken);
     } catch (error) {
       setTripsError(getErrorMessage(error));
       notify(getErrorMessage(error), "error");
     } finally {
       setTripsLoading(false);
     }
   },
   [loadTripNotifications, notify],
 );

 useEffect(() => {
   let active = true;
   const storedToken = sessionStorage.getItem(TOKEN_KEY);
   if (!storedToken) return undefined;

   apiRequest("/api/users/me", { token: storedToken })
     .then(async (result) => {
       if (!active) return;
       setUser(result.user);
       await loadTrips(storedToken);
     })
     .catch((error) => {
       if (error.status === 401) {
         sessionStorage.removeItem(TOKEN_KEY);
         if (active) {
           setToken("");
           setLoadingSession(false);
         }
       } else if (active) {
         notify(getErrorMessage(error), "error");
         setLoadingSession(false);
       }
     })
     .finally(() => {
       if (active) setLoadingSession(false);
     });

   return () => {
     active = false;
   };
 }, [loadTrips, notify]);

 useEffect(() => {
   if (!token) return undefined;

   const intervalId = window.setInterval(() => {
     void loadTripNotifications(token);
   }, 15000);
   return () => window.clearInterval(intervalId);
 }, [loadTripNotifications, token]);

 const openAuth = (mode) => {
   navigate(authPathByMode[mode] || "/login");
 };

 const handleAuthSubmit = async (values) => {
   setAuthBusy(true);
   try {
     if (values.resend) {
       await apiRequest("/api/auth/forgot-password", {
         method: "POST",
         body: JSON.stringify({ email: values.email }),
       });
       notify("If that account exists, reset instructions are ready.");
       return;
     }

     if (currentAuthMode === "forgot") {
       await apiRequest("/api/auth/forgot-password", {
         method: "POST",
         body: JSON.stringify({ email: values.email }),
       });
       setResetEmail(values.email);
       navigate("/reset-password");
       notify("If that account exists, reset instructions are ready.");
       return;
     }

     if (currentAuthMode === "reset") {
       await apiRequest("/api/auth/reset-password", {
         method: "POST",
         body: JSON.stringify({
           email: values.email,
           otp: values.otp,
           newPassword: values.newPassword,
         }),
       });
       navigate("/login");
       notify("Password reset. Sign in with your new password.");
       return;
     }

     let result;
     if (currentAuthMode === "register") {
       const body = new FormData();
       body.set("fullName", values.fullName);
       body.set("username", values.username);
       body.set("email", values.email);
       body.set("password", values.password);
       if (values.profilePicture) {
         body.set("profilePicture", values.profilePicture);
       }
       result = await apiRequest("/api/auth/register", {
         method: "POST",
         body,
       });
       notify("Your account is ready. Welcome aboard!");
     } else {
       result = await apiRequest("/api/auth/login", {
         method: "POST",
         body: JSON.stringify({
           identifier: values.identifier,
           password: values.password,
         }),
       });
       notify("Welcome back!");
     }

     sessionStorage.setItem(TOKEN_KEY, result.token);
     setToken(result.token);
     setUser(result.user);
     navigate("/dashboard");
     await loadTrips(result.token);
   } catch (error) {
     notify(getErrorMessage(error), "error");
   } finally {
     setAuthBusy(false);
   }
 };

 const handleLogout = async () => {
   try {
     await apiRequest("/api/auth/logout", { method: "POST", token });
   } catch (error) {
     notify(
       `${getErrorMessage(error)} Your device has been signed out, but the server may not have revoked the session.`,
       "warning",
     );
   } finally {
     sessionStorage.removeItem(TOKEN_KEY);
     setToken("");
     setUser(null);
     setTrips([]);
     setInvitations([]);
     setRejectionNotifications([]);
     setManagingTripId("");
     setMemberData(null);
     setContributionsTripId("");
     setContributionsData(null);
     navigate("/");
   }
 };

 const handleInvitationResponse = async (invitationId, decision) => {
   setInvitationBusyId(invitationId);
   const previousInvitations = invitations;
   setInvitations((current) =>
     current.filter((invitation) => invitation.id !== invitationId),
   );
   try {
     await apiRequest(`/api/trips/invitations/${invitationId}/respond`, {
       method: "POST",
       token,
       body: JSON.stringify({ decision }),
     });
     notify(
       decision === "accept" ? "Invitation accepted." : "Invitation rejected.",
     );
     await loadTrips(token);
   } catch (error) {
     setInvitations(previousInvitations);
     notify(getErrorMessage(error), "error");
   } finally {
     setInvitationBusyId("");
   }
 };

 const loadTripMembers = async (tripId) => {
   setMembersLoading(true);
   try {
     const result = await apiRequest(`/api/trips/${tripId}/members`, { token });
     setMemberData({ tripId, ...result });
   } catch (error) {
     notify(getErrorMessage(error), "error");
     setManagingTripId("");
   } finally {
     setMembersLoading(false);
   }
 };

 const openMemberManager = (trip) => {
   setManagingTripId(trip.id);
   setMemberData(null);
   void loadTripMembers(trip.id);
 };

 const handleInviteMember = async (email) => {
   if (!managingTripId) return false;
   setMembersBusy(true);
   try {
     await apiRequest(`/api/trips/${managingTripId}/invitations`, {
       method: "POST",
       token,
       body: JSON.stringify({ email }),
     });
     await loadTripMembers(managingTripId);
     notify("Invitation sent.");
     return true;
   } catch (error) {
     notify(getErrorMessage(error), "error");
     return false;
   } finally {
     setMembersBusy(false);
   }
 };

 const handleMemberRoleChange = async (userId, role) => {
   if (!managingTripId) return;
   setMembersBusy(true);
   try {
     await apiRequest(`/api/trips/${managingTripId}/members/${userId}`, {
       method: "PATCH",
       token,
       body: JSON.stringify({ role }),
     });
     await loadTripMembers(managingTripId);
     await loadTrips(token);
     notify("Member role updated.");
   } catch (error) {
     notify(getErrorMessage(error), "error");
   } finally {
     setMembersBusy(false);
   }
 };

 const handleRemoveMember = async (userId) => {
   if (!managingTripId) return;
   setMembersBusy(true);
   try {
     await apiRequest(`/api/trips/${managingTripId}/members/${userId}`, {
       method: "DELETE",
       token,
     });
     await loadTripMembers(managingTripId);
     await loadTrips(token);
     notify("Member removed from trip.");
   } catch (error) {
     notify(getErrorMessage(error), "error");
   } finally {
     setMembersBusy(false);
   }
 };

 const loadTripContributions = async (tripId) => {
   setContributionsLoading(true);
   try {
     const result = await apiRequest(
       `/api/trips/${tripId}/contributions`,
       { token },
     );
     setContributionsData({ tripId, ...result });
     return true;
   } catch (error) {
     notify(getErrorMessage(error), "error");
     return false;
   } finally {
     setContributionsLoading(false);
   }
 };

 const openTripContributions = (trip) => {
   setContributionsTripId(trip.id);
   setContributionsData(null);
   void loadTripContributions(trip.id);
 };

 const handleRecordContribution = async (values) => {
   if (!contributionsTripId) return false;
   setContributionSaving(true);
   try {
     await apiRequest(
       `/api/trips/${contributionsTripId}/contributions`,
       {
         method: "POST",
         token,
         body: JSON.stringify(values),
       },
     );
     setContributionsVersion((version) => version + 1);
     const refreshed = await loadTripContributions(contributionsTripId);
     notify(
       refreshed
         ? "Contribution recorded."
         : "Contribution was recorded, but history could not be refreshed.",
       refreshed ? "success" : "warning",
     );
     return true;
   } catch (error) {
     notify(getErrorMessage(error), "error");
     return false;
   } finally {
     setContributionSaving(false);
   }
 };

 const handleProfileSave = async ({
   fullName,
   username,
   picture,
   removePicture,
 }) => {
   setProfileBusy(true);
   try {
     const body = new FormData();
     body.set("fullName", fullName);
     body.set("username", username);
     if (picture) body.set("profilePicture", picture);
     if (removePicture) body.set("removeProfilePicture", "true");

     const result = await apiRequest("/api/users/me", {
       method: "PATCH",
       token,
       body,
     });
     setUser(result.user);
     notify("Profile updated.");
     return true;
   } catch (error) {
     notify(getErrorMessage(error), "error");
     return false;
   } finally {
     setProfileBusy(false);
   }
 };

 const handleCreateTrip = async (tripDetails) => {
   setCreateTripBusy(true);
   try {
     const isEditing = Boolean(editingTrip);
     const result = await apiRequest(
       isEditing ? `/api/trips/${editingTrip.id}` : "/api/trips",
       {
       method: isEditing ? "PATCH" : "POST",
       token,
       body: JSON.stringify(tripDetails),
       },
     );
     setTrips((currentTrips) =>
       isEditing
         ? currentTrips.map((trip) =>
             trip.id === result.trip.id ? result.trip : trip,
           )
         : [...currentTrips, result.trip],
     );
     setCreateTripOpen(false);
     setEditingTrip(null);
     notify(isEditing ? "Trip updated successfully." : "Trip created successfully.");
   } catch (error) {
     notify(getErrorMessage(error), "error");
   } finally {
     setCreateTripBusy(false);
   }
 };

 const handleDeleteTrip = async () => {
   if (!deletingTrip) return;
   setDeleteTripBusy(true);
   try {
     await apiRequest(`/api/trips/${deletingTrip.id}`, {
       method: "DELETE",
       token,
     });
     setTrips((currentTrips) =>
       currentTrips.filter((trip) => trip.id !== deletingTrip.id),
     );
     setDeletingTrip(null);
     notify("Trip deleted successfully.");
   } catch (error) {
     notify(getErrorMessage(error), "error");
   } finally {
     setDeleteTripBusy(false);
   }
 };

 const openCreateTrip = () => {
   setEditingTrip(null);
   setCreateTripOpen(true);
 };

 const openEditTrip = (trip) => {
   setEditingTrip(trip);
   setCreateTripOpen(true);
 };

 return (
   <ThemeProvider theme={theme}>
     <CssBaseline />
     <Routes>
       <Route
         path="/login"
         element={
           <AuthPage
             mode="login"
             onSubmit={handleAuthSubmit}
             busy={authBusy}
             themeMode={themeMode}
             onThemeToggle={toggleTheme}
           />
         }
       />
       <Route
         path="/register"
         element={
           <AuthPage
             mode="register"
             onSubmit={handleAuthSubmit}
             busy={authBusy}
             themeMode={themeMode}
             onThemeToggle={toggleTheme}
           />
         }
       />
       <Route
         path="/forgot-password"
         element={
           <AuthPage
             mode="forgot"
             onSubmit={handleAuthSubmit}
             busy={authBusy}
             themeMode={themeMode}
             onThemeToggle={toggleTheme}
           />
         }
       />
       <Route
         path="/reset-password"
         element={
           <AuthPage
             mode="reset"
             onSubmit={handleAuthSubmit}
             busy={authBusy}
             resetEmail={resetEmail}
             themeMode={themeMode}
             onThemeToggle={toggleTheme}
           />
         }
       />
       <Route
         element={
           <AppShell
             user={user}
             invitationsCount={invitations.length}
             themeMode={themeMode}
             onThemeToggle={toggleTheme}
             onOpenAuth={openAuth}
             onOpenProfile={() => navigate("/profile")}
             onLogout={handleLogout}
           />
         }
       >
         <Route
           path="/"
           element={
             <LandingPage
               user={user}
               loadingSession={loadingSession}
               trips={trips}
               tripsLoading={tripsLoading}
               onOpenAuth={openAuth}
               onOpenProfile={() => navigate("/profile")}
               onLogout={handleLogout}
               onCreateTrip={openCreateTrip}
               onEditTrip={openEditTrip}
               onDeleteTrip={setDeletingTrip}
               invitations={invitations}
               rejectionNotifications={rejectionNotifications}
               onDismissRejectionNotification={(notificationId) =>
                 setRejectionNotifications((current) =>
                   current.filter(
                     (notification) => notification.id !== notificationId,
                   ),
                 )
               }
               invitationBusyId={invitationBusyId}
               onRespondToInvitation={handleInvitationResponse}
               onManageMembers={openMemberManager}
               onViewContributions={openTripContributions}
               hideHeader
             />
           }
         />
         <Route
           path="/dashboard"
           element={
             user ? (
               <DashboardPage
                 user={user}
                 token={token}
                 trips={trips}
                 tripsLoading={tripsLoading}
                 tripsError={tripsError}
                 invitations={invitations}
                 rejectionNotifications={rejectionNotifications}
                 contributionsVersion={contributionsVersion}
                 onRetryTrips={() => loadTrips(token)}
                 onCreateTrip={openCreateTrip}
                 onEditTrip={openEditTrip}
                 onDeleteTrip={setDeletingTrip}
               />
             ) : loadingSession ? (
               <RoutePlaceholder
                 title="Getting your account ready"
                 description="Your trips will be here in a moment."
               />
             ) : (
               <RoutePlaceholder
                 title="Sign in to see your trips"
                 description="Your shared trips and contribution summaries live here."
               />
             )
           }
         />
         <Route
           path="/trips/:tripId"
           element={
             user ? (
               <TripDetailPage
                 trips={trips}
                 tripsLoading={tripsLoading || loadingSession}
                 token={token}
                 user={user}
                 onEditTrip={openEditTrip}
                 onTripUpdated={() => loadTrips(token)}
                 onContributionsChanged={() =>
                   setContributionsVersion((version) => version + 1)
                 }
                 notify={notify}
               />
             ) : (
               <RoutePlaceholder
                 title="Sign in to view this trip"
                 description="Trip details are available to invited members."
               />
             )
           }
         />
         <Route
           path="/invitations"
           element={
             user ? (
               <InvitationsPage
                 invitations={invitations}
                 loading={tripsLoading}
                 error={tripsError}
                 busyId={invitationBusyId}
                 onRespond={handleInvitationResponse}
                 onRetry={() => loadTrips(token)}
               />
             ) : (
               <RoutePlaceholder
                 title="Sign in to view invitations"
                 description="Invitations to join trips are available after you sign in."
               />
             )
           }
         />
         <Route
           path="/profile"
           element={
             user ? (
               <ProfilePage
                 user={user}
                 busy={profileBusy}
                 onSave={handleProfileSave}
                 onLogout={handleLogout}
                 themeMode={themeMode}
                 onThemeToggle={toggleTheme}
               />
             ) : (
               <RoutePlaceholder
                 title="Sign in to manage your profile"
                 description="Profile settings are available after you sign in."
               />
             )
           }
         />
         <Route path="*" element={<Navigate to="/" replace />} />
       </Route>
         <Route path="*" element={<Navigate to="/" replace />} />
     </Routes>
     {createTripOpen && (
       <CreateTripDialog
         key={editingTrip?.id || "new-trip"}
         open={createTripOpen}
         onClose={() => {
           setCreateTripOpen(false);
           setEditingTrip(null);
         }}
         onSubmit={handleCreateTrip}
         busy={createTripBusy}
         trip={editingTrip}
       />
     )}
     <DeleteTripDialog
       trip={deletingTrip}
       onClose={() => setDeletingTrip(null)}
       onConfirm={handleDeleteTrip}
       busy={deleteTripBusy}
     />
     <TripMembersDialog
       open={Boolean(managingTripId)}
       trip={trips.find((trip) => trip.id === managingTripId)}
       members={
         memberData?.tripId === managingTripId ? memberData.members : []
       }
       invitations={
         memberData?.tripId === managingTripId ? memberData.invitations : []
       }
       loading={membersLoading}
       busy={membersBusy}
       onClose={() => {
         setManagingTripId("");
         setMemberData(null);
       }}
       onInvite={handleInviteMember}
       onRoleChange={handleMemberRoleChange}
       onRemove={handleRemoveMember}
     />
     <TripContributionsDialog
       open={Boolean(contributionsTripId)}
       trip={trips.find((trip) => trip.id === contributionsTripId)}
       data={
         contributionsData?.tripId === contributionsTripId
           ? contributionsData
           : null
       }
       loading={contributionsLoading}
       saving={contributionSaving}
       onClose={() => {
         setContributionsTripId("");
         setContributionsData(null);
       }}
       onRecord={handleRecordContribution}
     />
     <Snackbar
       open={toast.open}
       autoHideDuration={5500}
       onClose={() => setToast((current) => ({ ...current, open: false }))}
       anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
     >
       <Alert
         severity={toast.severity}
         variant="filled"
         onClose={() => setToast((current) => ({ ...current, open: false }))}
         sx={{ width: "100%" }}
       >
         {toast.message}
       </Alert>
     </Snackbar>
   </ThemeProvider>
 );
}

export default App;

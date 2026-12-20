import {
  Avatar,
  Box,
  Button,
  CircularProgress,
  Typography,
} from "@mui/material";
import Brand from "./Brand.jsx";
import TripDashboard from "./TripDashboard.jsx";

export default function LandingPage({
  user,
  loadingSession,
  trips,
  tripsLoading,
  onOpenAuth,
  onOpenProfile,
  onLogout,
  onCreateTrip,
  onEditTrip,
  onDeleteTrip,
}) {
  return (
    <Box className="app-shell">
      <Box component="header" className="topbar">
        <Brand />
        <Box className="topbar__actions">
          {loadingSession ? (
            <CircularProgress size={22} />
          ) : user ? (
            <>
              <Button
                className="profile-trigger"
                onClick={onOpenProfile}
                startIcon={
                  <Avatar
                    src={user.profilePicture || undefined}
                    sx={{ width: 30, height: 30 }}
                  >
                    {user.fullName?.charAt(0)}
                  </Avatar>
                }
              >
                {user.fullName}
              </Button>
              <Button color="inherit" onClick={onLogout}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button color="inherit" onClick={() => onOpenAuth("login")}>
                Sign in
              </Button>
              <Button
                variant="contained"
                onClick={() => onOpenAuth("register")}
              >
                Create account
              </Button>
            </>
          )}
        </Box>
      </Box>

      <Box component="main" className="home-content">
        {user ? (
          <>
            <Typography component="h1" variant="h4">
              Hi, {user.fullName.split(" ")[0]}
            </Typography>
            <Typography color="text.secondary">
              Manage your account details and profile photo.
            </Typography>
            <Button variant="outlined" onClick={onOpenProfile}>
              Edit profile
            </Button>
            <TripDashboard
              trips={trips}
              loading={tripsLoading}
              onCreateTrip={onCreateTrip}
              onEditTrip={onEditTrip}
              onDeleteTrip={onDeleteTrip}
            />
          </>
        ) : (
          <>
            <Typography component="h1" variant="h4">
              Trip expenses, simplified.
            </Typography>
            <Typography color="text.secondary">
              Create an account or sign in to get started.
            </Typography>
            <Box className="home-content__actions">
              <Button
                variant="contained"
                onClick={() => onOpenAuth("register")}
              >
                Create account
              </Button>
              <Button onClick={() => onOpenAuth("login")}>Sign in</Button>
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
}

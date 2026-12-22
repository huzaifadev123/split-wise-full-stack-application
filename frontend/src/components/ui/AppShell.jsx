import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
} from "@mui/material";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import MailOutlineRoundedIcon from "@mui/icons-material/MailOutlineRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Brand from "../Brand.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

const navigation = [
  { label: "Dashboard", to: "/dashboard", icon: DashboardOutlinedIcon },
  { label: "Invitations", to: "/invitations", icon: MailOutlineRoundedIcon },
  { label: "Profile", to: "/profile", icon: PersonOutlineRoundedIcon },
];

// Wrap routed pages with responsive navigation and shared account controls.
export default function AppShell({
  user,
  invitationsCount = 0,
  themeMode,
  onThemeToggle,
  onOpenAuth,
  onOpenProfile,
  onLogout,
}) {
  const [menuAnchor, setMenuAnchor] = useState(null);
  const location = useLocation();

  const navItem = (item, mobile = false) => {
    const Icon = item.icon;
    const selected =
      location.pathname === item.to ||
      (item.to === "/dashboard" && location.pathname === "/");

    return (
      <Button
        key={item.to}
        component={NavLink}
        to={item.to}
        aria-current={selected ? "page" : undefined}
        startIcon={<Icon aria-hidden="true" />}
        sx={{
          justifyContent: mobile ? "center" : "flex-start",
          minWidth: mobile ? 0 : "100%",
          px: mobile ? 1 : 2,
          color: selected ? "primary.main" : "text.secondary",
          bgcolor: selected ? "action.selected" : "transparent",
          "&:hover": { bgcolor: "action.hover" },
          "& .MuiButton-startIcon": {
            mr: mobile ? 0 : 1.5,
          },
        }}
      >
        <Box component="span" sx={{ display: mobile ? "none" : "inline" }}>
          {item.label}
        </Box>
        {mobile && (
          <Box
            component="span"
            sx={{
              position: "absolute",
              width: 1,
              height: 1,
              overflow: "hidden",
              clip: "rect(0 0 0 0)",
            }}
          >
            {item.label}
          </Box>
        )}
        {item.label === "Invitations" && invitationsCount > 0 && !mobile && (
          <Box
            component="span"
            sx={{
              ml: "auto",
              minWidth: 22,
              px: 0.75,
              borderRadius: 999,
              bgcolor: "primary.main",
              color: "primary.contrastText",
              fontSize: 12,
              lineHeight: "22px",
              textAlign: "center",
            }}
          >
            {invitationsCount}
          </Box>
        )}
      </Button>
    );
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          borderBottom: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
        }}
      >
        <Toolbar sx={{ minHeight: "64px !important", gap: 2 }}>
          <Box sx={{ display: { xs: "block", md: "none" } }}>
            <Brand compact />
          </Box>
          <Box
            component="label"
            sx={{
              display: { xs: "none", sm: "flex" },
              alignItems: "center",
              gap: 1,
              px: 1.5,
              minHeight: 40,
              flex: 1,
              maxWidth: 480,
              borderRadius: 2,
              border: 1,
              borderColor: "divider",
              color: "text.secondary",
            }}
          >
            <SearchRoundedIcon fontSize="small" aria-hidden="true" />
            <Typography variant="body2">Search coming soon</Typography>
            <Box
              component="kbd"
              sx={{
                display: { xs: "none", md: "inline-flex" },
                ml: "auto",
                px: 0.75,
                py: 0.25,
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
                fontSize: 11,
              }}
            >
              Ctrl K
            </Box>
          </Box>
          <Box sx={{ flex: 1, display: { xs: "block", sm: "none" } }} />
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, ml: "auto" }}>
            <ThemeToggle mode={themeMode} onToggle={onThemeToggle} />
            {user ? (
              <>
                <IconButton
                  aria-label={`Open ${user.fullName}'s account menu`}
                  onClick={(event) => setMenuAnchor(event.currentTarget)}
                  sx={{ p: 0.5 }}
                >
                  <Avatar
                    src={user.profilePicture || undefined}
                    alt=""
                    sx={{ width: 32, height: 32 }}
                  >
                    {user.fullName?.charAt(0)}
                  </Avatar>
                </IconButton>
                <Menu
                  anchorEl={menuAnchor}
                  open={Boolean(menuAnchor)}
                  onClose={() => setMenuAnchor(null)}
                  anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  transformOrigin={{ vertical: "top", horizontal: "right" }}
                >
                  <MenuItem
                    onClick={() => {
                      setMenuAnchor(null);
                      onOpenProfile();
                    }}
                  >
                    <ListItemIcon>
                      <PersonOutlineRoundedIcon fontSize="small" />
                    </ListItemIcon>
                    Profile
                  </MenuItem>
                  <Divider />
                  <MenuItem
                    onClick={() => {
                      setMenuAnchor(null);
                      onLogout();
                    }}
                  >
                    <ListItemIcon>
                      <LogoutRoundedIcon fontSize="small" />
                    </ListItemIcon>
                    Sign out
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <>
                <Button onClick={() => onOpenAuth("login")}>Sign in</Button>
                <Button
                  variant="contained"
                  onClick={() => onOpenAuth("register")}
                  sx={{ display: { xs: "none", sm: "inline-flex" } }}
                >
                  Create account
                </Button>
              </>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: "flex", maxWidth: 1440, mx: "auto" }}>
        {user && (
          <Box
            component="aside"
            aria-label="Primary navigation"
            sx={{
              display: { xs: "none", md: "flex" },
              flex: "0 0 240px",
              minHeight: "calc(100vh - 64px)",
              flexDirection: "column",
              gap: 1,
              p: 3,
              borderRight: 1,
              borderColor: "divider",
              bgcolor: "background.paper",
            }}
          >
            <Box sx={{ mb: 3 }}>
              <Brand />
            </Box>
            {navigation.map((item) => navItem(item))}
          </Box>
        )}
        <Box
          component="main"
          sx={{
            minWidth: 0,
            flex: 1,
            px: { xs: 2, sm: 3, lg: 5 },
            py: { xs: 3, md: 4 },
            pb: { xs: user ? 11 : 3, md: 4 },
          }}
        >
          <Outlet />
        </Box>
      </Box>

      {user && (
        <Box
          component="nav"
          aria-label="Primary navigation"
          sx={{
            display: { xs: "grid", md: "none" },
            gridTemplateColumns: "repeat(3, 1fr)",
            position: "fixed",
            zIndex: (theme) => theme.zIndex.appBar,
            right: 0,
            bottom: 0,
            left: 0,
            px: 1,
            pt: 0.75,
            pb: "max(6px, env(safe-area-inset-bottom))",
            borderTop: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
          }}
        >
          {navigation.map((item) => navItem(item, true))}
        </Box>
      )}
    </Box>
  );
}

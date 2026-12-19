import {
  Avatar,
  Box,
  Button,
  CircularProgress,
  Divider,
  Typography,
} from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import Brand from "./Brand.jsx";

export default function LandingPage({
  user,
  loadingSession,
  onOpenAuth,
  onOpenProfile,
  onLogout,
}) {
  return (
    <Box className="app-shell">
      <Box component="header" className="topbar">
        <Brand />
        <Box className="topbar__actions">
          {loadingSession ? (
            <CircularProgress size={24} color="primary" />
          ) : user ? (
            <>
              <Button
                className="profile-trigger"
                onClick={onOpenProfile}
                startIcon={
                  <Avatar
                    src={user.profilePicture || undefined}
                    sx={{ width: 32, height: 32 }}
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
                endIcon={<ArrowForwardRoundedIcon />}
              >
                Get started
              </Button>
            </>
          )}
        </Box>
      </Box>

      <Box component="main" className="hero">
        <Box className="hero__copy">
          <Box className="eyebrow">
            <AutoAwesomeRoundedIcon fontSize="small" />
            <span>Better trips, together</span>
          </Box>
          {user ? (
            <>
              <Typography component="h1" variant="h1">
                Good to see you,
                <br />
                <span>{user.fullName.split(" ")[0]}.</span>
              </Typography>
              <Typography className="hero__description">
                Your next shared adventure starts with a plan. Keep your
                account details up to date and make every trip count.
              </Typography>
              <Box className="hero__actions">
                <Button
                  variant="contained"
                  size="large"
                  onClick={onOpenProfile}
                  endIcon={<ArrowForwardRoundedIcon />}
                >
                  Manage your profile
                </Button>
              </Box>
            </>
          ) : (
            <>
              <Typography component="h1" variant="h1">
                Big trips.
                <br />
                <span>Easy splits.</span>
              </Typography>
              <Typography className="hero__description">
                Make memories, not mental math. Keep trip expenses clear,
                balanced, and fair for everyone in your crew.
              </Typography>
              <Box className="hero__actions">
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => onOpenAuth("register")}
                  endIcon={<ArrowForwardRoundedIcon />}
                >
                  Create your account
                </Button>
                <Button
                  variant="text"
                  size="large"
                  onClick={() => onOpenAuth("login")}
                >
                  Sign in
                </Button>
              </Box>
            </>
          )}
          <Box className="trust-row">
            <Box className="trust-item">
              <ShieldOutlinedIcon />
              <span>Your account, your control</span>
            </Box>
            <Box className="trust-item">
              <ReceiptLongRoundedIcon />
              <span>Every expense, accounted for</span>
            </Box>
          </Box>
        </Box>

        <Box
          className="hero-art"
          aria-label="Illustration of friends sharing a trip"
        >
          <Box className="art-sun" />
          <Box className="art-stamp">
            TRIP
            <br />
            BUDDY
          </Box>
          <Box className="art-route art-route--one" />
          <Box className="art-route art-route--two" />
          <Box className="art-mountain art-mountain--back" />
          <Box className="art-mountain art-mountain--front" />
          <Box className="art-water" />
          <Box className="art-card art-card--receipt">
            <Box className="receipt-icon">
              <ReceiptLongRoundedIcon />
            </Box>
            <Box>
              <Typography variant="caption">Cabin weekend</Typography>
              <Typography fontWeight={800} fontSize={15}>
                All settled ✦
              </Typography>
            </Box>
            <Box className="receipt-check">✓</Box>
          </Box>
          <Box className="art-card art-card--people">
            <Box className="mini-avatars">
              <Avatar sx={{ bgcolor: "#e9ab70" }}>M</Avatar>
              <Avatar sx={{ bgcolor: "#739b82" }}>A</Avatar>
              <Avatar sx={{ bgcolor: "#d7866e" }}>J</Avatar>
            </Box>
            <Typography variant="caption" fontWeight={700}>
              Your travel crew
            </Typography>
          </Box>
          <Box className="art-spark art-spark--one">✳</Box>
          <Box className="art-spark art-spark--two">✦</Box>
          <Box className="art-label">
            THE GOOD
            <br />
            KIND OF
            <br />
            GETAWAY
          </Box>
        </Box>
      </Box>

      <Box component="section" className="feature-strip">
        <Box className="feature-intro">
          <Typography variant="overline">LESS MONEY STRESS</Typography>
          <Typography variant="h5" fontWeight={800}>
            More room for the good stuff.
          </Typography>
        </Box>
        <Divider orientation="vertical" flexItem className="feature-divider" />
        <Box className="feature">
          <Box className="feature__icon feature__icon--green">
            <ReceiptLongRoundedIcon />
          </Box>
          <Box>
            <Typography fontWeight={800}>Clear from day one</Typography>
            <Typography variant="body2" color="text.secondary">
              Keep every trip expense together.
            </Typography>
          </Box>
        </Box>
        <Box className="feature">
          <Box className="feature__icon feature__icon--gold">
            <PersonOutlineRoundedIcon />
          </Box>
          <Box>
            <Typography fontWeight={800}>Fair for everyone</Typography>
            <Typography variant="body2" color="text.secondary">
              Shared plans, no awkward math.
            </Typography>
          </Box>
        </Box>
      </Box>

      <Box component="footer" className="footer">
        <Brand compact />
        <Typography variant="caption">
          Make the memories. We’ll keep the numbers tidy.
        </Typography>
        <Typography variant="caption">© 2026 trektally</Typography>
      </Box>
    </Box>
  );
}

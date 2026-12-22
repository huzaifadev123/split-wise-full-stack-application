import { Avatar as MuiAvatar } from "@mui/material";

// Show a consistent profile image or accessible initials fallback.
export default function Avatar({ user, name, size = 40, ...props }) {
  const displayName = name || user?.fullName || user?.username || "Member";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <MuiAvatar
      src={user?.profilePicture || undefined}
      alt={displayName}
      sx={{ width: size, height: size, fontWeight: 700, ...props.sx }}
      {...props}
    >
      {initials}
    </MuiAvatar>
  );
}

import { Chip } from "@mui/material";

const labels = {
  owner: "Owner",
  manager: "Manager",
  treasurer: "Treasurer",
  member: "Member",
};

// Display a member's trip role as a compact, consistent badge.
export default function RoleBadge({ role }) {
  const color =
    role === "owner" || role === "manager"
      ? "primary"
      : role === "treasurer"
        ? "info"
        : "default";

  return (
    <Chip
      label={labels[role] || "Member"}
      color={color}
      size="small"
      variant="outlined"
      sx={{
        fontWeight: 600,
        borderRadius: 999,
        ...(color !== "default" && {
          color: `${color}.text`,
          borderColor: `${color}.text`,
        }),
      }}
    />
  );
}

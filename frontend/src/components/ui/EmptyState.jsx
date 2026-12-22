import { Box, Button, Typography } from "@mui/material";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";

// Explain an empty result and offer its next useful action.
export default function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  actionSx,
  icon: Icon = InboxOutlinedIcon,
}) {
  return (
    <Box
      sx={{
        display: "flex",
        minHeight: 180,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 1.25,
        p: 3,
        textAlign: "center",
      }}
    >
      <Icon aria-hidden="true" color="disabled" sx={{ fontSize: 36 }} />
      <Typography component="h3" variant="h2">
        {title}
      </Typography>
      {description && (
        <Typography color="text.secondary" variant="body2" sx={{ maxWidth: 420 }}>
          {description}
        </Typography>
      )}
      {actionLabel && onAction && (
        <Button variant="contained" onClick={onAction} sx={{ mt: 1, ...actionSx }}>
          {actionLabel}
        </Button>
      )}
    </Box>
  );
}

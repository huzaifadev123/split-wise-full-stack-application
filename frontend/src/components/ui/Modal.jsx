import { useId } from "react";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

// Wrap a labelled dialog and present it as a bottom sheet on narrow viewports.
export default function Modal({
  open,
  title,
  onClose,
  children,
  actions,
  maxWidth = "sm",
  disableClose = false,
}) {
  const titleId = useId();
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down("sm"));

  return (
    <Dialog
      open={open}
      onClose={disableClose ? undefined : onClose}
      fullWidth
      maxWidth={maxWidth}
      aria-labelledby={titleId}
      scroll="paper"
      transitionDuration={180}
      sx={{
        "& .MuiDialog-container": {
          alignItems: mobile ? "flex-end" : "center",
        },
        "& .MuiDialog-paper": {
          width: mobile ? "100%" : undefined,
          maxHeight: mobile ? "90dvh" : undefined,
          m: mobile ? 0 : undefined,
          borderRadius: mobile ? "16px 16px 0 0" : undefined,
        },
      }}
    >
      <DialogTitle
        id={titleId}
        sx={{ display: "flex", alignItems: "center", gap: 1, pr: 1.5 }}
      >
        <span style={{ flex: 1 }}>{title}</span>
        <IconButton
          aria-label="Close dialog"
          onClick={onClose}
          disabled={disableClose}
        >
          <CloseRoundedIcon aria-hidden="true" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>{children}</DialogContent>
      {actions && <DialogActions sx={{ px: 2.5, py: 2 }}>{actions}</DialogActions>}
    </Dialog>
  );
}

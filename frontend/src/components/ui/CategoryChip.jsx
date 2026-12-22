import { Chip } from "@mui/material";

// Render one of the contribution form's non-contract category labels.
export default function CategoryChip({ label, selected = false, ...props }) {
  return (
    <Chip
      label={label}
      variant={selected ? "filled" : "outlined"}
      color={selected ? "primary" : "default"}
      sx={{ minHeight: 40, borderRadius: 999, fontWeight: 600 }}
      {...props}
    />
  );
}

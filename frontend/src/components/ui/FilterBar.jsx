import { Button, ButtonGroup, Stack, Typography } from "@mui/material";

// Present a labelled, keyboard-accessible set of filter choices.
export default function FilterBar({ label, options, value, onChange }) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      useFlexGap
      sx={{ alignItems: "center", flexWrap: "wrap" }}
    >
      {label && (
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      )}
      <ButtonGroup aria-label={label || "Filters"} size="small" variant="outlined">
        {options.map((option) => (
          <Button
            key={option.value}
            aria-pressed={value === option.value}
            variant={value === option.value ? "contained" : "outlined"}
            onClick={() => onChange(option.value)}
            sx={{ minHeight: 44 }}
          >
            {option.label}
          </Button>
        ))}
      </ButtonGroup>
    </Stack>
  );
}

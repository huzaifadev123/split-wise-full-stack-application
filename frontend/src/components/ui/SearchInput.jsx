import { InputAdornment, TextField } from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";

// Provide an accessible, labelled search control.
export default function SearchInput({
  label = "Search",
  value,
  onChange,
}) {
  return (
    <TextField
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon aria-hidden="true" fontSize="small" />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

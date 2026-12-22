import { Box, Tab, Tabs as MuiTabs } from "@mui/material";

// Provide an accessible tablist with stable tab and panel identifiers.
export default function Tabs({ value, onChange, tabs }) {
  return (
    <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 2.5 }}>
      <MuiTabs
        value={value}
        onChange={(_event, nextValue) => onChange(nextValue)}
        variant="scrollable"
        allowScrollButtonsMobile
        aria-label="Trip sections"
      >
        {tabs.map((tab) => (
          <Tab
            key={tab.value}
            id={`tab-${tab.value}`}
            aria-controls={`panel-${tab.value}`}
            value={tab.value}
            label={tab.label}
            sx={{ minHeight: 48 }}
          />
        ))}
      </MuiTabs>
    </Box>
  );
}

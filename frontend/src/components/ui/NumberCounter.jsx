import { useEffect, useRef, useState } from "react";
import { Typography } from "@mui/material";
import Money from "./Money.jsx";

// Ease a numeric metric to its latest value without motion when reduced.
export default function NumberCounter({
  value,
  currency,
  format = "money",
  ...props
}) {
  const [displayValue, setDisplayValue] = useState(value);
  const previousValue = useRef(value);

  useEffect(() => {
    const start = previousValue.current;
    previousValue.current = value;
    if (start === value) return undefined;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) {
      const frameId = requestAnimationFrame(() => setDisplayValue(value));
      return () => cancelAnimationFrame(frameId);
    }
    const difference = value - start;
    const startedAt = performance.now();
    let frameId;
    const animate = (now) => {
      const progress = Math.min((now - startedAt) / 180, 1);
      const eased = 1 - (1 - progress) ** 3;
      setDisplayValue(start + difference * eased);
      if (progress < 1) frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  if (format === "number") {
    return (
      <Typography component="span" {...props}>
        {Math.round(displayValue).toLocaleString()}
      </Typography>
    );
  }
  return <Money value={displayValue} currency={currency} {...props} />;
}

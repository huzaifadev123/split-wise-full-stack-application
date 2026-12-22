import ConfirmDialog from "./ui/ConfirmDialog.jsx";

export default function DeleteTripDialog({
  trip,
  onClose,
  onConfirm,
  busy,
}) {
  return (
    <ConfirmDialog
      open={Boolean(trip)}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Delete trip?"
      description={`“${trip?.name}” and its associated trip data will be permanently deleted. This action cannot be undone.`}
      requiredText={trip?.name || ""}
      confirmLabel="Delete trip"
      busy={busy}
    />
  );
}

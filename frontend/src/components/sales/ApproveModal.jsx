import ConfirmModal from './ConfirmModal';

/** Shown only when the review found things the founder should look at first. */
export default function ApproveModal({
  what,
  company,
  warnings,
  consequence = 'Approving marks it ready. Nothing is sent.',
  onConfirm,
  onClose,
}) {
  return (
    <ConfirmModal
      title={`Approve the ${what} for ${company}?`}
      message={`Check these first: ${warnings.join(' ')} ${consequence}`}
      confirmLabel="Approve anyway"
      tone="primary"
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

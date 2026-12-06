import { FOLLOWUP_FIELD } from '@/lib/requests-consent';

export default function SubmissionFollowupConsent({
  copy,
  checked,
  onChange,
}: {
  copy: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-700">
      <input
        name={FOLLOWUP_FIELD}
        type="checkbox"
        required
        checked={checked}
        onChange={onChange ? (event) => onChange(event.target.checked) : undefined}
        className="mt-1 h-4 w-4 shrink-0 accent-blue-700"
      />
      <span>{copy}{' '}<span className="font-semibold">(Required)</span></span>
    </label>
  );
}

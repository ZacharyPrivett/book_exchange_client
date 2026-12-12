const base =
  'cursor-pointer whitespace-nowrap rounded-full border-[1.5px] px-[0.7rem] py-[0.2rem] text-[0.78rem] font-bold [font-family:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-qc-accent disabled:cursor-not-allowed disabled:opacity-60';
const on = 'border-solid border-[#9bd1ad] bg-[#e3f4e8] text-[#2f7d4a] enabled:hover:bg-[#d5eedd]';
const off = 'border-dashed border-[#b9b9b9] bg-white text-[#777] enabled:hover:border-[#999]';

interface OwnsCopyToggleProps {
  ownsCopy: boolean;
  disabled?: boolean;
  onChange: (ownsCopy: boolean) => void;
}

export const OwnsCopyToggle = ({ ownsCopy, disabled = false, onChange }: OwnsCopyToggleProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={ownsCopy}
    aria-label="I own a copy"
    title={
      ownsCopy
        ? 'You own a copy of this book. Click if you no longer do.'
        : "You don't own a copy, so it can't be listed for trade. Click if you do."
    }
    disabled={disabled}
    onClick={() => onChange(!ownsCopy)}
    className={`${base} ${ownsCopy ? on : off}`}
  >
    {ownsCopy ? '✓ Owned' : 'Not owned'}
  </button>
);

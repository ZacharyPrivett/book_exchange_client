import type { ShelfStatus } from '../types/book';
import { SHELF_STATUS_OPTIONS } from '../utils/shelfStatus';

const pill =
  'cursor-pointer whitespace-nowrap rounded-full border-[1.5px] border-solid px-[0.7rem] py-[0.2rem] text-[0.78rem] font-bold [font-family:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60';
const selected = 'border-white bg-white text-qc-navy';
const idle = 'border-white/50 bg-white/10 text-white enabled:hover:bg-white/25';

interface ShelfStatusPickerProps {
  /** Null when the book isn't in the caller's library. */
  value: ShelfStatus | null;
  disabled?: boolean;
  onChange: (value: ShelfStatus | null) => void;
}

// Shown on the dark book-page hero. Picking a status adds the book to the library; "Remove" takes it out.
export const ShelfStatusPicker = ({ value, disabled = false, onChange }: ShelfStatusPickerProps) => (
  <div className="flex flex-col items-end gap-2 max-md:items-start">
    <div role="radiogroup" aria-label="My library" className="flex flex-wrap justify-end gap-2 max-md:justify-start">
      {SHELF_STATUS_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          disabled={disabled}
          onClick={() => {
            if (value !== option.value) onChange(option.value);
          }}
          className={`${pill} ${value === option.value ? selected : idle}`}
        >
          {value === null && '+ '}
          {option.label}
        </button>
      ))}
    </div>
    {value !== null && (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(null)}
        className="cursor-pointer border-0 bg-transparent p-0 text-[0.8rem] text-white/75 underline [font-family:inherit] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        Remove from library
      </button>
    )}
  </div>
);

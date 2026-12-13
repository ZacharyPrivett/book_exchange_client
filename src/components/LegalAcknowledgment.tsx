import type { ReactNode } from 'react';
import { authCheckbox } from '../styles/authClasses';

interface LegalAcknowledgmentProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  children: ReactNode;
}

// A checkbox whose label holds the agreement text, including links to the relevant document.
export const LegalAcknowledgment = ({ id, checked, onChange, disabled, children }: LegalAcknowledgmentProps) => (
  <label htmlFor={id} className={authCheckbox}>
    <input
      id={id}
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      disabled={disabled}
    />
    <span>{children}</span>
  </label>
);

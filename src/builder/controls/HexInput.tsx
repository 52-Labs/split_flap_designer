import { useEffect, useState } from 'react';

interface Props {
  /** Committed hex value (e.g. '#F4F2EC'). Used to seed and reset the draft. */
  value: string;
  /** Called only when the typed input is a valid 7-char `#RRGGBB`. */
  onCommit: (hex: string) => void;
  placeholder?: string;
  width?: number;
}

/**
 * Text input for `#RRGGBB` hex values. Backs the visible text with local
 * draft state so partial typing (e.g. `#0E8`) echoes immediately, and only
 * commits up to the parent when the input is a complete valid hex.
 */
export function HexInput({ value, onCommit, placeholder, width = 110 }: Props) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <input
      className="lab-input"
      style={{ width }}
      type="text"
      maxLength={7}
      value={draft}
      placeholder={placeholder}
      onChange={(e) => {
        const v = e.target.value;
        setDraft(v);
        const trimmed = v.trim();
        if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) onCommit(trimmed);
      }}
    />
  );
}

import type { Accent } from '../../types';
import { APP_COLORS } from '../../flap-core/charset';
import { APP_KEYS } from '../../types';

interface Props {
  value: Accent;
  onChange: (a: Accent) => void;
}

export function AccentPicker({ value, onChange }: Props) {
  const isCustom = typeof value === 'object';
  const currentHex = isCustom ? value.custom : APP_COLORS[value as keyof typeof APP_COLORS];

  return (
    <div className="field">
      <label className="lab-label">Accent</label>
      <div className="row tight" style={{ gap: 8 }}>
        {[...APP_KEYS, 'gold' as const].map((k) => {
          const active = value === k;
          return (
            <button
              key={k}
              type="button"
              aria-label={k}
              className={'lab-bullet lg' + (active ? '' : ' outline')}
              onClick={() => onChange(k)}
              style={{ background: APP_COLORS[k], color: '#fff', cursor: 'pointer', border: 0 }}
              title={k}
            >
              {k.charAt(0).toUpperCase()}
            </button>
          );
        })}
      </div>
      <div className="field-row" style={{ marginTop: 8 }}>
        <label className="lab-label">Custom hex</label>
        <input
          className="lab-input"
          style={{ width: 110 }}
          type="text"
          maxLength={7}
          value={isCustom ? value.custom : ''}
          placeholder={currentHex}
          onChange={(e) => {
            const v = e.target.value.trim();
            if (/^#[0-9A-Fa-f]{6}$/.test(v)) onChange({ custom: v });
          }}
        />
      </div>
    </div>
  );
}

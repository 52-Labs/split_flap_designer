interface Props<T extends string> {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}
export function Segmented<T extends string>({ value, options, onChange }: Props<T>) {
  return (
    <div className="lab-segments">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={'lab-seg' + (o.value === value ? ' active' : '')}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

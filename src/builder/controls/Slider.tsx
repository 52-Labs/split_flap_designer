import './slider.css';

interface Props {
  label: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}
export function Slider({ label, unit = 'ms', min, max, step, value, onChange }: Props) {
  return (
    <div className="field">
      <div className="field-row">
        <label className="lab-label">{label}</label>
        <span className="lab-num">{value} {unit}</span>
      </div>
      <input
        type="range"
        className="lab-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ['--slider-fill' as never]: `${((value - min) / (max - min)) * 100}%` }}
      />
    </div>
  );
}

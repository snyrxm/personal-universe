import { useEffect, useState } from "react";
interface Props {
  name: string;
  value: number;
  min: number;
  max: number;
  step: number;
  help?: string;
  curve?: number;
  onChange: (value: number) => void;
  onError: (message: string) => void;
}
export function ParameterControl({
  name,
  value,
  min,
  max,
  step,
  help = "",
  curve = 1,
  onChange,
  onError,
}: Props) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  function commit() {
    const n = Number(text);
    if (
      !text.trim() ||
      !Number.isFinite(n) ||
      n < min ||
      n > max ||
      (step === 1 && !Number.isInteger(n))
    ) {
      onError(
        `${name} must be ${min}–${max}${step === 1 ? " (whole numbers)" : ""}.`,
      );
      setText(String(value));
      return;
    }
    if (n !== value) onChange(n);
    setText(String(value));
  }
  const fraction = ((value - min) / (max - min)) ** (1 / curve);
  return (
    <div className="sf-param">
      <label title={help}>
        {name}
        <input
          aria-label={name}
          type="number"
          min={min}
          max={max}
          step={step}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
        />
      </label>
      <input
        aria-label={`${name} slider`}
        title={help}
        type="range"
        min={curve === 1 ? min : 0}
        max={curve === 1 ? max : 1000}
        step={curve === 1 ? step : 1}
        value={curve === 1 ? value : fraction * 1000}
        onChange={(e) => {
          let n = +e.target.value;
          if (curve !== 1)
            n = Number(
              Math.min(
                max,
                min +
                  Math.round(((max - min) * (n / 1000) ** curve) / step) * step,
              ).toFixed(10),
            );
          onChange(n);
        }}
      />
    </div>
  );
}

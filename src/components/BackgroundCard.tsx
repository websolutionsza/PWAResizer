"use client";

import type { BackgroundType } from "../lib/types";

const TYPES: { id: BackgroundType; label: string }[] = [
  { id: "solid", label: "Solid" },
  { id: "gradient", label: "Gradient" },
  { id: "transparent", label: "Transparent" },
];

interface BackgroundCardProps {
  enabled: boolean;
  type: BackgroundType;
  color1: string;
  color2: string;
  angle: number;
  padPct: number;
  onToggle: (enabled: boolean) => void;
  onTypeChange: (type: BackgroundType) => void;
  onColor1: (value: string) => void;
  onColor2: (value: string) => void;
  onAngle: (value: number) => void;
  onPad: (value: number) => void;
}

export default function BackgroundCard({
  enabled,
  type,
  color1,
  color2,
  angle,
  padPct,
  onToggle,
  onTypeChange,
  onColor1,
  onColor2,
  onAngle,
  onPad,
}: BackgroundCardProps) {
  return (
    <div className="card" id="backgroundCard">
      <div className="card-header">
        <span className="card-label">Canvas Background</span>
      </div>
      <div className="toggle-row">
        <div className="toggle-label-group">
          <span>Add background & padding</span>
        </div>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
            aria-label="Add background and padding"
          />
          <span className="toggle-slider" />
        </label>
      </div>

      {enabled && (
        <div className="quality-section">
          <fieldset style={{ border: "none" }}>
            <legend className="sub-label">Background Type</legend>
            <div className="chip-row" role="radiogroup" aria-label="Background type">
              {TYPES.map((t) => (
                <label key={t.id} className="chip">
                  <input
                    type="radio"
                    name="bg-type"
                    value={t.id}
                    checked={type === t.id}
                    onChange={() => onTypeChange(t.id)}
                  />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {type === "solid" && (
            <div className="sub-section">
              <label className="sub-label" htmlFor="bgColor1">
                Solid Color
              </label>
              <input
                id="bgColor1"
                type="color"
                className="color-input"
                value={color1}
                onChange={(e) => onColor1(e.target.value)}
              />
            </div>
          )}

          {type === "gradient" && (
            <div className="sub-section">
              <span className="sub-label">Gradient Stops</span>
              <div className="two-col">
                <div>
                  <label className="sub-label" htmlFor="bgColor1G">
                    Start
                  </label>
                  <input
                    id="bgColor1G"
                    type="color"
                    className="color-input"
                    value={color1}
                    onChange={(e) => onColor1(e.target.value)}
                  />
                </div>
                <div>
                  <label className="sub-label" htmlFor="bgColor2G">
                    End
                  </label>
                  <input
                    id="bgColor2G"
                    type="color"
                    className="color-input"
                    value={color2}
                    onChange={(e) => onColor2(e.target.value)}
                  />
                </div>
              </div>
              <div className="quality-header" style={{ marginTop: 10 }}>
                <span className="card-label-small" id="bgAngleLabel">
                  Angle
                </span>
                <span className="quality-value">{angle}°</span>
              </div>
              <input
                type="range"
                className="range-slider"
                min={0}
                max={360}
                step={1}
                value={angle}
                aria-labelledby="bgAngleLabel"
                onChange={(e) => onAngle(Number(e.target.value))}
              />
            </div>
          )}

          <div className="sub-section">
            <div className="quality-header">
              <span className="card-label-small" id="bgPadLabel">
                Padding %
              </span>
              <span className="quality-value">{padPct}%</span>
            </div>
            <input
              type="range"
              className="range-slider"
              min={0}
              max={50}
              step={1}
              value={padPct}
              aria-labelledby="bgPadLabel"
              onChange={(e) => onPad(Number(e.target.value))}
            />
          </div>
        </div>
      )}
    </div>
  );
}

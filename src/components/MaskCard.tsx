"use client";

import type { MaskShape } from "../lib/types";

const SHAPES: { id: MaskShape; label: string }[] = [
  { id: "rounded", label: "Rounded" },
  { id: "circle", label: "Circle" },
  { id: "squircle", label: "Squircle" },
  { id: "teardrop", label: "Teardrop" },
  { id: "hex", label: "Rounded Hex" },
];

interface MaskCardProps {
  enabled: boolean;
  shape: MaskShape;
  radiusPx: number;
  radiusPct: number;
  maxWidth: number;
  borderWidth: number;
  borderColor: string;
  borderOuter: boolean;
  onToggle: (enabled: boolean) => void;
  onShapeChange: (shape: MaskShape) => void;
  onRadiusPx: (value: number) => void;
  onRadiusPct: (value: number) => void;
  onBorderWidth: (value: number) => void;
  onBorderColor: (value: string) => void;
  onBorderOuter: (value: boolean) => void;
}

export default function MaskCard({
  enabled,
  shape,
  radiusPx,
  radiusPct,
  maxWidth,
  borderWidth,
  borderColor,
  borderOuter,
  onToggle,
  onShapeChange,
  onRadiusPx,
  onRadiusPct,
  onBorderWidth,
  onBorderColor,
  onBorderOuter,
}: MaskCardProps) {
  return (
    <div className="card" id="roundingCard">
      <div className="card-header">
        <span className="card-label">Edges and Mask</span>
      </div>
      <div className="toggle-row">
        <div className="toggle-label-group">
          <span>Enable shape mask</span>
        </div>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
            aria-label="Enable shape mask"
          />
          <span className="toggle-slider" />
        </label>
      </div>

      {enabled && (
        <div className="quality-section">
          <fieldset style={{ border: "none" }}>
            <legend className="sub-label">Mask Shape</legend>
            <div className="chip-row" role="radiogroup" aria-label="Mask shape">
              {SHAPES.map((s) => (
                <label key={s.id} className="chip">
                  <input
                    type="radio"
                    name="mask-shape"
                    value={s.id}
                    checked={shape === s.id}
                    onChange={() => onShapeChange(s.id)}
                  />
                  <span className={`mask-swatch ${s.id}`} aria-hidden="true" />
                  <span>{s.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="sub-section">
            <div className="quality-header">
              <span className="card-label-small" id="radiusPxLabel">
                Radius
              </span>
              <span className="quality-value">{radiusPx} px</span>
            </div>
            <input
              type="range"
              className="range-slider"
              min={0}
              max={Math.max(1, Math.floor(maxWidth / 2))}
              step={1}
              value={Math.min(radiusPx, Math.floor(maxWidth / 2))}
              aria-labelledby="radiusPxLabel"
              onChange={(e) => onRadiusPx(Number(e.target.value))}
            />
            <div className="quality-header" style={{ marginTop: 10 }}>
              <span className="card-label-small" id="radiusPctLabel">
                Radius %
              </span>
              <span className="quality-value">{radiusPct}%</span>
            </div>
            <input
              type="range"
              className="range-slider"
              min={0}
              max={50}
              step={1}
              value={radiusPct}
              aria-labelledby="radiusPctLabel"
              onChange={(e) => onRadiusPct(Number(e.target.value))}
            />
          </div>

          <div className="sub-section">
            <span className="sub-label">Border Stroke</span>
            <div className="two-col">
              <div className="input-group">
                <label htmlFor="borderWidth">Width (px)</label>
                <input
                  id="borderWidth"
                  type="number"
                  className="input-styled"
                  value={borderWidth}
                  min={0}
                  max={100}
                  step={1}
                  inputMode="numeric"
                  onChange={(e) => onBorderWidth(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div className="input-group">
                <label htmlFor="borderColor">Color</label>
                <input
                  id="borderColor"
                  type="color"
                  className="color-input"
                  value={borderColor}
                  onChange={(e) => onBorderColor(e.target.value)}
                />
              </div>
            </div>
            <div className="toggle-row" style={{ marginTop: 8 }}>
              <div className="toggle-label-group">
                <span>Outer stroke (vs inner)</span>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={borderOuter}
                  onChange={(e) => onBorderOuter(e.target.checked)}
                  aria-label="Draw border outward instead of inward"
                />
                <span className="toggle-slider" />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

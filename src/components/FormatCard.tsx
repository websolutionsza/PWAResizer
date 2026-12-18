"use client";

import { formatFileSize } from "../lib/imageLoad";
import type { OutputFormat } from "../lib/types";

interface FormatCardProps {
  format: OutputFormat;
  quality: number;
  estimates: Partial<Record<OutputFormat, number>>;
  estimating: boolean;
  onFormatChange: (format: OutputFormat) => void;
  onQualityChange: (quality: number) => void;
}

const FORMATS: { id: OutputFormat; label: string; hint: string }[] = [
  { id: "png", label: "PNG", hint: "lossless · transparency" },
  { id: "jpeg", label: "JPEG", hint: "smaller · no transparency" },
  { id: "webp", label: "WebP", hint: "modern · best compression" },
];

export default function FormatCard({
  format,
  quality,
  estimates,
  estimating,
  onFormatChange,
  onQualityChange,
}: FormatCardProps) {
  return (
    <div className="card" id="formatCard">
      <div className="card-header">
        <span className="card-label">Output Format</span>
      </div>
      <fieldset style={{ border: "none" }}>
        <legend className="visually-hidden">Output format</legend>
        <div className="format-buttons">
          {FORMATS.map((f) => (
            <label key={f.id} className="chip" style={{ borderRadius: 12 }}>
              <input
                type="radio"
                name="output-format"
                value={f.id}
                checked={format === f.id}
                onChange={() => onFormatChange(f.id)}
              />
              <span className="format-btn-inner" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>{f.label}</span>
                <span className="format-size">{f.hint}</span>
                <span className="format-size">
                  {estimates[f.id] !== undefined
                    ? `≈ ${formatFileSize(estimates[f.id] as number)}`
                    : estimating
                      ? "estimating…"
                      : "—"}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {format === "png" ? (
        <p className="lossless-note">PNG is lossless — there is no quality setting.</p>
      ) : (
        <div className="quality-section">
          <div className="quality-header">
            <span className="card-label-small" id="qualityLabel">
              Quality
            </span>
            <span className="quality-value">{quality}%</span>
          </div>
          <input
            type="range"
            className="range-slider"
            min={10}
            max={100}
            step={1}
            value={quality}
            aria-labelledby="qualityLabel"
            onChange={(e) => onQualityChange(Number(e.target.value))}
          />
        </div>
      )}
    </div>
  );
}

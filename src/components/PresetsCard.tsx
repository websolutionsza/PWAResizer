"use client";

import { PRESETS } from "../lib/presets";
import type { PresetInfo } from "../lib/presets";

interface PresetsCardProps {
  activePreset: string | null;
  onApplyPreset: (preset: PresetInfo) => void;
}

export default function PresetsCard({ activePreset, onApplyPreset }: PresetsCardProps) {
  const active = PRESETS.find((p) => p.id === activePreset) ?? null;
  return (
    <div className="card" id="assetCard">
      <div className="card-header">
        <span className="card-label">Asset Presets</span>
      </div>
      <div className="sub-section">
        <fieldset style={{ border: "none" }}>
          <legend className="sub-label">Quick Preset</legend>
          <div className="chip-row" role="radiogroup" aria-label="Quick preset">
            {PRESETS.map((p) => (
              <label key={p.id} className="chip">
                <input
                  type="radio"
                  name="preset"
                  value={p.id}
                  checked={activePreset === p.id}
                  onChange={() => onApplyPreset(p)}
                />
                <span>{p.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {active && (
          <>
            <p className="safe-zone-note" style={{ marginTop: 10 }}>
              {active.note}
            </p>
            <p className="sub-label" style={{ marginTop: 10, marginBottom: 2 }}>
              Generates
            </p>
            <ul className="safe-zone-list">
              {active.generates.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </>
        )}
        {!active && (
          <p className="safe-zone-note" style={{ marginTop: 10 }}>
            Pick a preset to see exactly which files and sizes it generates before you
            export anything.
          </p>
        )}
      </div>
    </div>
  );
}

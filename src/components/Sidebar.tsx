"use client";

/**
 * The right-hand sidebar: four tabs (Export, Size, Presets, Snippets).
 * Compact fields, real radio semantics, everything wired to settings.
 */

import { useState } from "react";
import { SIZE_GUIDE_ROWS, SIZE_PRESETS } from "../lib/presets";
import { buildSnippets, type SnippetTarget } from "../lib/manifest";
import { zipFileCount } from "../lib/export";
import type { Settings, ZipOptions } from "../lib/types";
import { IconCheck, IconCopy, IconRuler } from "./icons";

type TabId = "export" | "size" | "presets" | "snippets";

interface SidebarProps {
  settings: Settings;
  hasImage: boolean;
  dominantColor: string | null;
  onSettings: (patch: Partial<Settings>) => void;
  onUseSize: (w: number, h: number, maskable: boolean) => void;
  onApplyPreset: (id: string) => void;
  activePreset: string | null;
}

export default function Sidebar({
  settings,
  hasImage,
  dominantColor,
  onSettings,
  onUseSize,
  onApplyPreset,
  activePreset,
}: SidebarProps) {
  const [tab, setTab] = useState<TabId>("export");

  const tabs: { id: TabId; label: string }[] = [
    { id: "export", label: "Export" },
    { id: "size", label: "Size" },
    { id: "presets", label: "Presets" },
    { id: "snippets", label: "Snippets" },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-tabs" role="tablist" aria-label="Settings sections">
        {tabs.map((t) => (
          <label key={t.id} className="sidebar-tab" role="tab" aria-selected={tab === t.id}>
            <input
              type="radio"
              name="sidebar-tab"
              value={t.id}
              checked={tab === t.id}
              onChange={() => setTab(t.id)}
            />
            {t.label}
          </label>
        ))}
      </div>

      {tab === "export" && (
        <ExportTab settings={settings} hasImage={hasImage} dominantColor={dominantColor} onSettings={onSettings} />
      )}
      {tab === "size" && <SizeTab settings={settings} onSettings={onSettings} onUseSize={onUseSize} />}
      {tab === "presets" && (
        <PresetsTab activePreset={activePreset} onApplyPreset={onApplyPreset} />
      )}
      {tab === "snippets" && (
        <SnippetsTab settings={settings} hasImage={hasImage} />
      )}
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Export tab
// ---------------------------------------------------------------------------

function ExportTab({
  settings,
  hasImage,
  dominantColor,
  onSettings,
}: {
  settings: Settings;
  hasImage: boolean;
  dominantColor: string | null;
  onSettings: (patch: Partial<Settings>) => void;
}) {
  const zip = settings.zip;
  const toggleZip = (key: keyof ZipOptions, value: boolean): void =>
    onSettings({ zip: { ...zip, [key]: value } });

  return (
    <>
      <section>
        <div className="section-header">Output</div>
        <div className="section-body">
          <div className="segmented" role="radiogroup" aria-label="Output format">
            {(["png", "jpeg", "webp"] as const).map((f) => (
              <label key={f}>
                <input
                  type="radio"
                  name="output-format"
                  value={f}
                  checked={settings.format === f}
                  onChange={() => onSettings({ format: f })}
                  disabled={!hasImage}
                />
                {f.toUpperCase()}
              </label>
            ))}
          </div>

          {settings.format === "png" ? (
            <p className="note">PNG is lossless, so the quality slider does not apply.</p>
          ) : (
            <div className="field">
              <label htmlFor="quality">Quality</label>
              <div className="slider-row">
                <input
                  id="quality"
                  type="range"
                  className="range"
                  min={0}
                  max={100}
                  step={1}
                  value={settings.quality}
                  disabled={!hasImage}
                  onChange={(e) => onSettings({ quality: Number(e.target.value) })}
                />
                <span className="value">{settings.quality}%</span>
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="baseName">Base file name</label>
            <input
              id="baseName"
              className="input input-mono"
              value={settings.baseName}
              disabled={!hasImage}
              onChange={(e) => onSettings({ baseName: e.target.value })}
            />
          </div>

          <div className="segmented" role="radiogroup" aria-label="Export mode">
            <label>
              <input
                type="radio"
                name="export-mode"
                value="single"
                checked={settings.exportMode === "single"}
                onChange={() => onSettings({ exportMode: "single" })}
              />
              Single file
            </label>
            <label>
              <input
                type="radio"
                name="export-mode"
                value="zip"
                checked={settings.exportMode === "zip"}
                onChange={() => onSettings({ exportMode: "zip" })}
              />
              ZIP package
            </label>
          </div>

          {settings.exportMode === "zip" && (
            <div className="field">
              <label>ZIP contents</label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={zip.pwaIcons}
                  onChange={(e) => toggleZip("pwaIcons", e.target.checked)}
                />
                PWA icons (16 to 512)
                <span className="count">12</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={zip.maskable}
                  onChange={(e) => toggleZip("maskable", e.target.checked)}
                />
                Maskable icons (192, 512)
                <span className="count">2</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={zip.apple}
                  onChange={(e) => toggleZip("apple", e.target.checked)}
                />
                Apple touch icons
                <span className="count">4</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={zip.splash}
                  onChange={(e) => toggleZip("splash", e.target.checked)}
                />
                iOS splash screens
                <span className="count">7</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={zip.favicon}
                  onChange={(e) => toggleZip("favicon", e.target.checked)}
                />
                favicon.ico + PNG frames
                <span className="count">4</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={zip.tiles}
                  onChange={(e) => toggleZip("tiles", e.target.checked)}
                />
                MS tiles
                <span className="count">5</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={zip.manifest}
                  onChange={(e) => toggleZip("manifest", e.target.checked)}
                />
                site.webmanifest
                <span className="count">1</span>
              </label>
              <span className="field-hint">{zipFileCount(settings)} files will be generated in your browser.</span>
            </div>
          )}
        </div>
      </section>

      {settings.exportMode === "zip" && settings.zip.manifest && (
        <section>
          <div className="section-header">site.webmanifest</div>
          <div className="section-body">
            <div className="field">
              <label htmlFor="mfName">name</label>
              <input
                id="mfName"
                className="input"
                value={settings.manifest.name}
                onChange={(e) => onSettings({ manifest: { ...settings.manifest, name: e.target.value } })}
              />
            </div>
            <div className="field">
              <label htmlFor="mfShort">short_name</label>
              <input
                id="mfShort"
                className="input"
                value={settings.manifest.shortName}
                onChange={(e) => onSettings({ manifest: { ...settings.manifest, shortName: e.target.value } })}
              />
            </div>
            <div className="field">
              <label htmlFor="mfTheme">theme_color</label>
              <div className="color-row">
                <input
                  id="mfTheme"
                  type="color"
                  className="color-input"
                  value={settings.manifest.themeColor}
                  onChange={(e) => onSettings({ manifest: { ...settings.manifest, themeColor: e.target.value } })}
                />
                {dominantColor && (
                  <button
                    type="button"
                    className="color-suggest"
                    onClick={() =>
                      onSettings({ manifest: { ...settings.manifest, themeColor: dominantColor } })
                    }
                    title="Use the dominant color detected in your image"
                  >
                    <span className="swatch" style={{ background: dominantColor }} />
                    Use image color
                  </button>
                )}
              </div>
            </div>
            <div className="field">
              <label htmlFor="mfBg">background_color</label>
              <div className="color-row">
                <input
                  id="mfBg"
                  type="color"
                  className="color-input"
                  value={settings.manifest.backgroundColor}
                  onChange={(e) => onSettings({ manifest: { ...settings.manifest, backgroundColor: e.target.value } })}
                />
                {dominantColor && (
                  <button
                    type="button"
                    className="color-suggest"
                    onClick={() =>
                      onSettings({ manifest: { ...settings.manifest, backgroundColor: dominantColor } })
                    }
                    title="Use the dominant color detected in your image"
                  >
                    <span className="swatch" style={{ background: dominantColor }} />
                    Use image color
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <section>
        <div className="section-header">Frame</div>
        <div className="section-body">
          <div className="field">
            <label htmlFor="radius">Corner radius</label>
            <div className="slider-row">
              <input
                id="radius"
                type="range"
                className="range"
                min={0}
                max={50}
                step={1}
                value={settings.frame.radiusPct}
                disabled={settings.frame.shape !== "rounded"}
                onChange={(e) =>
                  onSettings({ frame: { ...settings.frame, radiusPct: Number(e.target.value) } })
                }
              />
              <span className="value">{settings.frame.radiusPct}%</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="padding">Padding</label>
            <div className="slider-row">
              <input
                id="padding"
                type="range"
                className="range"
                min={0}
                max={30}
                step={1}
                value={settings.frame.paddingPct}
                onChange={(e) =>
                  onSettings({ frame: { ...settings.frame, paddingPct: Number(e.target.value) } })
                }
              />
              <span className="value">{settings.frame.paddingPct}%</span>
            </div>
          </div>

          <div className="field">
            <label className="check-row">
              <input
                type="checkbox"
                checked={settings.frame.background.enabled}
                onChange={(e) =>
                  onSettings({
                    frame: {
                      ...settings.frame,
                      background: { ...settings.frame.background, enabled: e.target.checked },
                    },
                  })
                }
              />
              Background fill
            </label>
          </div>
          {settings.frame.background.enabled && (
            <>
              <div className="segmented" role="radiogroup" aria-label="Background type">
                {(["solid", "gradient", "transparent"] as const).map((t) => (
                  <label key={t}>
                    <input
                      type="radio"
                      name="bg-type"
                      value={t}
                      checked={settings.frame.background.type === t}
                      onChange={() =>
                        onSettings({
                          frame: {
                            ...settings.frame,
                            background: { ...settings.frame.background, type: t },
                          },
                        })
                      }
                    />
                    {t === "solid" ? "Solid" : t === "gradient" ? "Gradient" : "None"}
                  </label>
                ))}
              </div>
              {settings.frame.background.type !== "transparent" && (
                <div className="field">
                  <label htmlFor="bgColor1">Color {settings.frame.background.type === "gradient" ? "start" : ""}</label>
                  <div className="color-row">
                    <input
                      id="bgColor1"
                      type="color"
                      className="color-input"
                      value={settings.frame.background.color1}
                      onChange={(e) =>
                        onSettings({
                          frame: {
                            ...settings.frame,
                            background: { ...settings.frame.background, color1: e.target.value },
                          },
                        })
                      }
                    />
                    {dominantColor && (
                      <button
                        type="button"
                        className="color-suggest"
                        onClick={() =>
                          onSettings({
                            frame: {
                              ...settings.frame,
                              background: { ...settings.frame.background, color1: dominantColor },
                            },
                          })
                        }
                      >
                        <span className="swatch" style={{ background: dominantColor }} />
                        Use image color
                      </button>
                    )}
                  </div>
                </div>
              )}
              {settings.frame.background.type === "gradient" && (
                <>
                  <div className="field">
                    <label htmlFor="bgColor2">Color end</label>
                    <input
                      id="bgColor2"
                      type="color"
                      className="color-input"
                      value={settings.frame.background.color2}
                      onChange={(e) =>
                        onSettings({
                          frame: {
                            ...settings.frame,
                            background: { ...settings.frame.background, color2: e.target.value },
                          },
                        })
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="bgAngle">Angle</label>
                    <div className="slider-row">
                      <input
                        id="bgAngle"
                        type="range"
                        className="range"
                        min={0}
                        max={360}
                        step={1}
                        value={settings.frame.background.angle}
                        onChange={(e) =>
                          onSettings({
                            frame: {
                              ...settings.frame,
                              background: { ...settings.frame.background, angle: Number(e.target.value) },
                            },
                          })
                        }
                      />
                      <span className="value">{settings.frame.background.angle}°</span>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
          <label className="check-row">
            <input
              type="checkbox"
              checked={settings.maskableZone}
              onChange={(e) => onSettings({ maskableZone: e.target.checked })}
            />
            Show maskable safe zone on stage
          </label>
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------
// Size tab
// ---------------------------------------------------------------------------

function SizeTab({
  settings,
  onSettings,
  onUseSize,
}: {
  settings: Settings;
  onSettings: (patch: Partial<Settings>) => void;
  onUseSize: (w: number, h: number, maskable: boolean) => void;
}) {
  return (
    <>
      <section>
        <div className="section-header">Dimensions</div>
        <div className="section-body">
          <div className="field-row">
            <div className="field">
              <label htmlFor="sw">Width (px)</label>
              <input
                id="sw"
                type="number"
                className="input"
                min={1}
                max={10000}
                inputMode="numeric"
                value={settings.width}
                disabled={!settings.lockAspect && false}
                onChange={(e) => onSettings({ width: clampInt(e.target.value, 1, 10000) })}
              />
            </div>
            <div className="field">
              <label htmlFor="sh">Height (px)</label>
              <input
                id="sh"
                type="number"
                className="input"
                min={1}
                max={10000}
                inputMode="numeric"
                value={settings.height}
                onChange={(e) => onSettings({ height: clampInt(e.target.value, 1, 10000) })}
              />
            </div>
          </div>
          <label className="check-row">
            <input
              type="checkbox"
              checked={settings.lockAspect}
              onChange={(e) => onSettings({ lockAspect: e.target.checked })}
            />
            Keep aspect ratio (square)
          </label>
        </div>
      </section>

      <section>
        <div className="section-header">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <IconRuler size={13} />
            Size reference
          </span>
        </div>
        <div className="section-body" style={{ padding: "6px 8px 10px" }}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Type</th>
                  <th scope="col">Size</th>
                  <th scope="col">Use</th>
                </tr>
              </thead>
              <tbody>
                {SIZE_GUIDE_ROWS.map((row, i) => (
                  <tr key={`${row.size}-${i}`}>
                    <td>{row.icon}</td>
                    <td className="size">{row.size}</td>
                    <td style={{ textAlign: "right" }}>
                      {row.width && row.height ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onUseSize(row.width as number, row.height as number, row.maskable === true)}
                        >
                          <IconCheck size={12} />
                          Apply
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------
// Presets tab
// ---------------------------------------------------------------------------

function PresetsTab({
  activePreset,
  onApplyPreset,
}: {
  activePreset: string | null;
  onApplyPreset: (id: string) => void;
}) {
  return (
    <section>
      <div className="section-header">Quick presets</div>
      <div className="section-body" style={{ gap: 8 }}>
        {SIZE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`btn ${activePreset === p.id ? "btn-secondary" : "btn-ghost"}`}
            style={{ justifyContent: "flex-start", width: "100%" }}
            onClick={() => onApplyPreset(p.id)}
            aria-pressed={activePreset === p.id}
          >
            <span style={{ fontWeight: 600 }}>{p.label}</span>
            <span style={{ fontWeight: 400, color: "var(--text-3)", fontSize: 12 }}>
              {p.width} x {p.height}
            </span>
          </button>
        ))}
        <p className="note" style={{ marginTop: 2 }}>
          {activePreset
            ? SIZE_PRESETS.find((p) => p.id === activePreset)?.note
            : "Presets set the frame size, shape defaults and safe-zone overlay in one click."}
        </p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Snippets tab
// ---------------------------------------------------------------------------

function SnippetsTab({ settings, hasImage }: { settings: Settings; hasImage: boolean }) {
  const [target, setTarget] = useState<SnippetTarget>("html");
  const [copied, setCopied] = useState(false);
  const snippets = buildSnippets(settings.manifest, settings.baseName);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(snippets[target]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      const pre = document.getElementById("snippet-pre");
      if (pre) {
        const range = document.createRange();
        range.selectNodeContents(pre);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }
  };

  return (
    <section>
      <div className="section-header">Install snippets</div>
      <div className="section-body" style={{ gap: 10 }}>
        {!hasImage && (
          <p className="note">Snippets are generated from your manifest settings and update as you type.</p>
        )}
        <div className="snippet-tabs" role="tablist" aria-label="Snippet target">
          {(
            [
              { id: "html", label: "HTML" },
              { id: "next", label: "Next.js" },
              { id: "vite", label: "Vite" },
            ] as { id: SnippetTarget; label: string }[]
          ).map((t) => (
            <label key={t.id} role="tab" aria-selected={target === t.id}>
              <input
                type="radio"
                name="snippet-target"
                value={t.id}
                checked={target === t.id}
                onChange={() => setTarget(t.id)}
              />
              {t.label}
            </label>
          ))}
        </div>
        <div className="snippet-box">
          <button
            type="button"
            className={`snippet-copy${copied ? " copied" : ""}`}
            onClick={() => void copy()}
            aria-label={`Copy ${target} snippet`}
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <pre id="snippet-pre">{snippets[target]}</pre>
        </div>
        <p className="note">
          {target === "html"
            ? "Paste these tags into the head of your index.html."
            : target === "next"
              ? "Export the snippet into your root layout.tsx metadata and viewport exports."
              : "Install vite-plugin-pwa, then merge this config into vite.config.ts."}
        </p>
      </div>
    </section>
  );
}

function clampInt(raw: string, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

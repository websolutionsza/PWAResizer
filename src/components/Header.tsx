"use client";

import { IconHelp, IconMoon, IconSun } from "./icons";

interface TopBarProps {
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

export function TopBar({ theme, onToggleTheme }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        <img src="/icons/icon-192.png" alt="" className="topbar-logo" width={26} height={26} />
        <span className="topbar-title">PWA Resizer</span>
        <span className="topbar-sub">100% in-browser image tooling</span>
      </div>
      <div className="topbar-actions">
        <a href="/help/" className="topbar-link">
          <IconHelp size={15} />
          <span className="visually-hidden">Help guide</span>
          Guide
        </a>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          title={theme === "dark" ? "Light theme" : "Dark theme"}
        >
          {theme === "dark" ? <IconSun /> : <IconMoon />}
        </button>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="app-footer">
      <span>PWA Resizer. Images never leave your browser.</span>
      <a href="/help/">Guide</a>
      <a href="/privacy-policy/">Privacy</a>
      <a href="https://websolutionssa.pages.dev/" target="_blank" rel="noopener noreferrer">
        websolutionssa
      </a>
    </footer>
  );
}

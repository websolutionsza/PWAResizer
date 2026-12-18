"use client";

import { useState } from "react";

interface MetadataCardProps {
  snippet: string;
  hasImage: boolean;
}

export default function MetadataCard({ snippet, hasImage }: MetadataCardProps) {
  const [copied, setCopied] = useState(false);

  const copy = async (): Promise<void> => {
    if (!hasImage) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(snippet);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
        return;
      }
      throw new Error("clipboard unavailable");
    } catch {
      // Fallback: select the snippet text so the user can copy manually.
      try {
        const pre = document.getElementById("metadataSnippet");
        if (pre) {
          const range = document.createRange();
          range.selectNodeContents(pre);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
        }
      } catch {
        // nothing else we can do
      }
    }
  };

  return (
    <div className="card" id="metadataCard">
      <div className="card-header">
        <span className="card-label">HTML Metadata Snippet</span>
      </div>
      <p className="safe-zone-note" style={{ marginTop: 0, marginBottom: 8 }}>
        Ready-to-paste manifest and apple-touch-icon links for your HTML head. Visible and
        selectable below; copy with the button (falls back to selecting the text).
      </p>
      <div className="metadata-snippet">
        <div className="metadata-snippet-header">
          <span className="metadata-snippet-label">HTML Head Links</span>
          <button
            type="button"
            className={`metadata-copy-btn${copied ? " copied" : ""}`}
            onClick={copy}
            aria-label="Copy HTML snippet to clipboard"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <pre id="metadataSnippet" aria-live="polite">
          {snippet}
        </pre>
      </div>
    </div>
  );
}

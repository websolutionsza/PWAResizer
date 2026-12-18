"use client";

import { useRef, useState } from "react";
import { formatFileSize } from "../lib/imageLoad";
import type { LoadedImage } from "../lib/types";
import { IconAlert, IconImage, IconUpload } from "./icons";

interface UploadCardProps {
  images: LoadedImage[];
  activeIndex: number;
  loading: boolean;
  warnings: string[];
  onAddFiles: (files: File[]) => void;
  onSelect: (index: number) => void;
  onRemove: (index: number) => void;
  onDismissWarnings: () => void;
}

export default function UploadCard({
  images,
  activeIndex,
  loading,
  warnings,
  onAddFiles,
  onSelect,
  onRemove,
  onDismissWarnings,
}: UploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = (list: FileList | null): void => {
    if (!list || list.length === 0) return;
    onAddFiles(Array.from(list));
  };

  return (
    <div className="card" id="uploadCard">
      <div className="card-header">
        <IconImage className="icon" />
        <span className="card-label">Upload Image</span>
        {images.length > 1 && <span className="badge-count">{images.length}</span>}
        {loading && <span className="card-label-small">Loading…</span>}
      </div>

      <div
        role="button"
        tabIndex={0}
        className={`upload-zone${dragOver ? " drag-over" : ""}`}
        aria-label="Upload one or more images. PNG, JPEG, WebP or SVG."
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <IconUpload className="icon icon-xl" />
        <span className="upload-zone-text">
          {images.length === 0 ? "No image selected — click to upload or drag and drop" : "Add more images — click or drag and drop"}
        </span>
        <span className="upload-zone-hint">PNG, JPEG, WebP, SVG. Multiple files supported.</span>
      </div>
      <input
        ref={inputRef}
        type="file"
        className="file-input-hidden"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        multiple
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="privacy-badge-row">
        <span className="privacy-badge">
          <span className="shield-dot" />
          100% client-side — images never leave your browser (
          <a href="/privacy-policy/" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </a>
          )
        </span>
      </div>

      {warnings.length > 0 && (
        <div role="alert" className="warning-note">
          <IconAlert className="icon-sm" />
          <div>
            {warnings.map((w) => (
              <div key={w}>{w}</div>
            ))}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ marginTop: 6 }}
              onClick={onDismissWarnings}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {images.length > 0 && (
        <div className="batch-thumb-grid">
          {images.map((img, i) => (
            <div
              key={img.id}
              className={`batch-thumb${i === activeIndex ? " active" : ""}`}
              onClick={() => onSelect(i)}
            >
              <img src={img.thumbUrl} alt={`${img.name} thumbnail`} />
              <button
                type="button"
                className="remove-x"
                aria-label={`Remove ${img.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(i);
                }}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {images.length > 1 && (
        <p className="safe-zone-note" style={{ marginTop: 8 }}>
          Editing the currently selected thumbnail; click a thumbnail to switch. Sizes above
          use the file&apos;s own dimensions:{" "}
          {images.map((i) => `${i.name} (${formatFileSize(i.bytes)})`).join(", ")}
        </p>
      )}
    </div>
  );
}

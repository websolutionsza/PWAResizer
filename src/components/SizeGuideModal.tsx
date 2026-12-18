"use client";

import { SIZE_GUIDE_ROWS } from "../lib/presets";
import { IconCheck, IconClose } from "./icons";

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
  onUseSize: (row: (typeof SIZE_GUIDE_ROWS)[number]) => void;
}

export default function SizeGuideModal({ open, onClose, onUseSize }: SizeGuideModalProps) {
  if (!open) return null;
  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="card modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sizeGuideTitle"
      >
        <div className="card-header">
          <span className="card-label" id="sizeGuideTitle">
            PWA Size Guide
          </span>
          <button
            type="button"
            className="btn btn-icon"
            onClick={onClose}
            aria-label="Close size guide"
            style={{ marginLeft: "auto" }}
          >
            <IconClose />
          </button>
        </div>
        <div className="help-table-container">
          <table className="help-table">
            <thead>
              <tr>
                <th scope="col">Icon type</th>
                <th scope="col">Size (px)</th>
                <th scope="col">Purpose</th>
                <th scope="col" style={{ textAlign: "right" }}>
                  Use
                </th>
              </tr>
            </thead>
            <tbody>
              {SIZE_GUIDE_ROWS.map((row, i) => (
                <tr key={`${row.icon}-${row.size}-${i}`}>
                  <td>{row.icon}</td>
                  <td className="size-cell">{row.size}</td>
                  <td className="purpose-cell">{row.purpose}</td>
                  <td style={{ textAlign: "right" }}>
                    <button type="button" className="use-btn" onClick={() => onUseSize(row)}>
                      <IconCheck className="icon-sm" /> Use
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="safe-zone-note" style={{ marginTop: 12 }}>
          “Use” applies the size to the dimensions card and closes this guide. Maskable
          rows also enable the safe-zone overlay so you can check the 80% circle.
        </p>
      </div>
    </div>
  );
}

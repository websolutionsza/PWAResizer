"use client";

import { useCallback, useRef, useState } from "react";

export interface ToastState {
  message: string;
  tone: "info" | "warning" | "error";
}

export function useToast(): {
  toast: ToastState | null;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
} {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timer2Ref = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, tone: ToastState["tone"] = "info") => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (timer2Ref.current) clearTimeout(timer2Ref.current);
    setToast({ message, tone });
    timerRef.current = setTimeout(() => {
      setToast(null);
    }, 2600);
    return;
  }, []);

  return { toast, showToast };
}

const TONE_BG: Record<ToastState["tone"], string> = {
  info: "var(--blue)",
  warning: "var(--yellow)",
  error: "var(--red)",
};

const TONE_FG: Record<ToastState["tone"], string> = {
  info: "#ffffff",
  warning: "#1a1a1a",
  error: "#ffffff",
};

export function ToastArea({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="toast-notification"
      style={{ background: TONE_BG[toast.tone], color: TONE_FG[toast.tone] }}
    >
      {toast.message}
    </div>
  );
}

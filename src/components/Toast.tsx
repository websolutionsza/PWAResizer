"use client";

import { useCallback, useRef, useState } from "react";

export type ToastTone = "info" | "success" | "warn" | "error";

export interface ToastState {
  message: string;
  tone: ToastTone;
}

export function useToast(): { toast: ToastState | null; showToast: (message: string, tone?: ToastTone) => void } {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, tone: ToastTone = "info") => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ message, tone });
    timerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  return { toast, showToast };
}

export function ToastArea({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  return (
    <div role="status" aria-live="polite" className={`toast ${toast.tone}`}>
      {toast.message}
    </div>
  );
}

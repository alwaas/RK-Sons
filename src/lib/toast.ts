export type ToastTone = "success" | "error" | "pending" | "info";

export interface ToastMessage {
  id: string;
  text: string;
  tone: ToastTone;
}

export interface ShowToastOptions {
  id?: string;
  durationMs?: number;
}

export function getDefaultToastDuration(tone: ToastTone): number {
  switch (tone) {
    case "pending":
      // Safety ceiling in case an async caller fails to resolve the pending toast
      return 45000;
    case "error":
      return 4800;
    case "info":
      return 3000;
    case "success":
    default:
      return 3200;
  }
}

export function upsertToastList(
  prev: ToastMessage[],
  entry: ToastMessage,
  maxVisible = 4
): ToastMessage[] {
  const existingIdx = prev.findIndex((t) => t.id === entry.id);
  if (existingIdx >= 0) {
    const next = [...prev];
    next[existingIdx] = entry;
    return next;
  }

  const combined = [...prev, entry];
  if (combined.length <= maxVisible) {
    return combined;
  }

  // Prefer keeping active pending toasts and newest notifications
  const trimmed = [...combined];
  while (trimmed.length > maxVisible) {
    const firstNonPendingIdx = trimmed.findIndex((t) => t.tone !== "pending");
    if (firstNonPendingIdx >= 0) {
      trimmed.splice(firstNonPendingIdx, 1);
    } else {
      trimmed.shift();
    }
  }
  return trimmed;
}

export function removeToastById(prev: ToastMessage[], id: string): ToastMessage[] {
  return prev.filter((t) => t.id !== id);
}

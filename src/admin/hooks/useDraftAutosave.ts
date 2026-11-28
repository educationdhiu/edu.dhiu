import { useEffect, useRef, useState } from 'react';

interface UseDraftAutosaveOptions {
  /** Only autosave when enabled (e.g. draft status, dirty state, valid minimal title). */
  enabled: boolean;
  /** Interval in milliseconds. Defaults to 30,000 ms (30 seconds). */
  intervalMs?: number;
  /** Performs the silent draft persistence and resolves when saved. */
  onSave: () => Promise<boolean>;
}

export interface DraftAutosaveState {
  saving: boolean;
  lastSavedAt: Date | null;
  lastSavedLabel: string | null;
  error: string | null;
  markSavedNow: () => void;
}

function formatClock(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Runs a calm 30-second autosave timer for draft editors without wiping unsaved
 * inputs if a save fails (e.g. temporary offline state).
 */
export function useDraftAutosave({
  enabled,
  intervalMs = 30_000,
  onSave,
}: UseDraftAutosaveOptions): DraftAutosaveState {
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const onSaveRef = useRef(onSave);
  const savingRef = useRef(false);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    if (!enabled) return;

    const timer = window.setInterval(async () => {
      if (savingRef.current) return;
      savingRef.current = true;
      setSaving(true);
      setError(null);
      try {
        const saved = await onSaveRef.current();
        if (saved) {
          setLastSavedAt(new Date());
        }
      } catch {
        setError('Autosave paused (offline or validation pending). Your edits remain intact.');
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [enabled, intervalMs]);

  return {
    saving,
    lastSavedAt,
    lastSavedLabel: lastSavedAt ? `Saved at ${formatClock(lastSavedAt)}` : null,
    error,
    markSavedNow: () => {
      setError(null);
      setLastSavedAt(new Date());
    },
  };
}

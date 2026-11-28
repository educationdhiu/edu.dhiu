import { useEffect } from 'react';

/**
 * Prevents accidental browser tab close or refresh when an admin form has
 * unsaved edits. For in-app navigation (e.g., switching from editor back to
 * list), combine with ConfirmDialog.
 */
export function useUnsavedChangesWarning(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty]);
}

import { Clock } from 'lucide-react';
import { Button, Modal } from '../../components/ui';
import { useAuth } from '../../hooks';
import { formatCountdown } from '../../lib/authThrottle';

export function InactivityModal() {
  const { inactivityWarningOpen, inactivitySecondsLeft, extendSession, signOutUser } = useAuth();

  return (
    <Modal
      open={inactivityWarningOpen}
      onClose={extendSession}
      title="Session expiring soon"
      description="For security, inactive administrator sessions end automatically after 30 minutes."
      maxWidth="sm"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void signOutUser('manual')}
          >
            Sign out now
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={extendSession}>
            Stay signed in
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-3.5 rounded-sm border border-accent/35 bg-accent-soft/50 px-4 py-3.5">
        <Clock className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
        <p className="text-sm text-ink">
          You will be signed out in{' '}
          <span className="font-mono font-semibold text-primary">
            {formatCountdown(inactivitySecondsLeft)}
          </span>
          .
        </p>
      </div>
    </Modal>
  );
}

import {
  Archive,
  Download,
  Inbox,
  Mail,
  MailOpen,
  Reply,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, Skeleton } from '../../components/ui';
import { useMessages } from '../../hooks';
import { exportRowsToCsv } from '../../lib/csv';
import { deleteContactMessage, updateMessageStatus } from '../../services';
import type { ContactMessage, MessageStatus } from '../../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/ToastProvider';
import { useAuditWriter } from '../hooks/useAuditWriter';

type InboxFilter = 'all' | 'unread' | 'read' | 'archived';

function formatMessageDate(value: unknown): string {
  if (!value) return 'Just now';
  let date: Date | null = null;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'object' && value !== null) {
    const ts = value as { toDate?: () => Date; seconds?: number };
    if (typeof ts.toDate === 'function') {
      date = ts.toDate();
    } else if (typeof ts.seconds === 'number') {
      date = new Date(ts.seconds * 1000);
    }
  }
  if (date && !Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }
  return 'Recent';
}

export function AdminMessagesPage() {
  const { data: messages, loading, unreadCount } = useMessages();
  const toast = useToast();
  const writeAudit = useAuditWriter();

  const [filter, setFilter] = useState<InboxFilter>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const counts = useMemo(
    () => ({
      all: messages.filter((m) => m.status !== 'archived').length,
      unread: unreadCount,
      read: messages.filter((m) => m.status === 'read').length,
      archived: messages.filter((m) => m.status === 'archived').length,
    }),
    [messages, unreadCount],
  );

  const filteredMessages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter === 'all' && m.status === 'archived') return false;
      if (filter === 'unread' && m.status !== 'unread') return false;
      if (filter === 'read' && m.status !== 'read') return false;
      if (filter === 'archived' && m.status !== 'archived') return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, filter, query]);

  const activeMessage = useMemo(() => {
    if (selectedId) {
      const exact = messages.find((m) => m.id === selectedId);
      if (exact) return exact;
    }
    return filteredMessages[0] ?? null;
  }, [messages, filteredMessages, selectedId]);

  const handleSelectMessage = async (msg: ContactMessage) => {
    setSelectedId(msg.id);
    if (msg.status === 'unread') {
      try {
        await updateMessageStatus(msg.id, 'read');
      } catch {
        // Non-fatal auto-read
      }
    }
  };

  const handleSetStatus = async (msg: ContactMessage, status: MessageStatus) => {
    try {
      await updateMessageStatus(msg.id, status);
      await writeAudit({
        action: 'update',
        resourceType: 'messages',
        resourceId: msg.id,
        summary: `Marked enquiry from ${msg.email} as ${status}`,
      });
      toast.success(`Message marked as ${status}`);
    } catch (err) {
      toast.error('Status update failed', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteContactMessage(deleteTarget.id);
      await writeAudit({
        action: 'delete',
        resourceType: 'messages',
        resourceId: deleteTarget.id,
        summary: `Deleted enquiry from ${deleteTarget.email} ("${deleteTarget.subject}")`,
      });
      toast.success('Message deleted');
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      `department-enquiries-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Received', 'Status', 'Sender Name', 'Email', 'Subject', 'Message'],
      filteredMessages.map((m) => [
        formatMessageDate(m.createdAt),
        m.status,
        m.name,
        m.email,
        m.subject,
        m.message,
      ]),
    );
    toast.info('CSV exported', `Exported ${filteredMessages.length} enquiries.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            Department Correspondence
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Messages</h2>
          <p className="mt-1 text-sm text-muted">
            Review enquiries submitted through the public contact form and reply directly by email.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={filteredMessages.length === 0}
          onClick={handleExportCsv}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export CSV</span>
        </Button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-sm border border-border bg-surface p-1 text-xs">
          {(
            [
              ['all', `Inbox (${counts.all})`],
              ['unread', `Unread (${counts.unread})`],
              ['read', `Read (${counts.read})`],
              ['archived', `Archived (${counts.archived})`],
            ] as [InboxFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-xs px-3 py-1.5 font-medium transition-colors ${
                filter === key ? 'bg-primary text-white' : 'text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sender, subject, or text..."
            className="w-full rounded-sm border border-border bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-muted/65 focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Split Inbox */}
      <div className="grid min-h-[460px] grid-cols-1 overflow-hidden rounded-sm border border-border bg-surface lg:grid-cols-12">
        {/* Left List */}
        <div className="divide-y divide-border border-b border-border lg:col-span-5 lg:max-h-[640px] lg:overflow-y-auto lg:border-r lg:border-b-0">
          {loading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredMessages.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Inbox className="mx-auto h-6 w-6 text-muted/60" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-ink">No messages in this view</p>
              <p className="mt-1 text-xs text-muted">
                New enquiries from the public contact form appear here in real time.
              </p>
            </div>
          ) : (
            filteredMessages.map((msg) => {
              const selected = activeMessage?.id === msg.id;
              const isUnread = msg.status === 'unread';
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => void handleSelectMessage(msg)}
                  className={`block w-full px-4 py-3.5 text-left transition-colors ${
                    selected
                      ? 'bg-primary-soft/65'
                      : isUnread
                        ? 'bg-accent-soft/35 hover:bg-bg'
                        : 'hover:bg-bg/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {isUnread ? (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-accent"
                          aria-label="Unread"
                        />
                      ) : null}
                      <span
                        className={`truncate text-sm ${
                          isUnread ? 'font-semibold text-ink' : 'font-medium text-ink/90'
                        }`}
                      >
                        {msg.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted">
                      {formatMessageDate(msg.createdAt)}
                    </span>
                  </div>
                  <p
                    className={`mt-1 truncate text-xs ${
                      isUnread ? 'font-medium text-ink' : 'text-ink/80'
                    }`}
                  >
                    {msg.subject}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">{msg.message}</p>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail Pane */}
        <div className="flex flex-col lg:col-span-7">
          {activeMessage ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-bg/40 px-6 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={activeMessage.status} />
                    <span className="text-xs tabular-nums text-muted">
                      {formatMessageDate(activeMessage.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-medium text-ink">
                    {activeMessage.subject}
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    From <span className="font-medium text-ink">{activeMessage.name}</span> &lt;
                    {activeMessage.email}&gt;
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <a
                    href={`mailto:${encodeURIComponent(activeMessage.email)}?subject=${encodeURIComponent(`Re: ${activeMessage.subject}`)}`}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-primary-hover"
                  >
                    <Reply className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reply by email</span>
                  </a>

                  {activeMessage.status === 'unread' ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSetStatus(activeMessage, 'read')}
                    >
                      <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark read</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSetStatus(activeMessage, 'unread')}
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark unread</span>
                    </Button>
                  )}

                  {activeMessage.status === 'archived' ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSetStatus(activeMessage, 'read')}
                    >
                      <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Restore</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSetStatus(activeMessage, 'archived')}
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Archive</span>
                    </Button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(activeMessage)}
                    aria-label="Delete message"
                    className="rounded-sm border border-border bg-surface p-1.5 text-muted hover:border-danger/40 hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex-1 px-6 py-6">
                <p className="whitespace-pre-wrap text-sm leading-[1.8] text-ink">
                  {activeMessage.message}
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
              <MailOpen className="h-7 w-7 text-muted/50" aria-hidden="true" />
              <p className="mt-3 font-serif text-lg font-medium text-ink">Select an enquiry</p>
              <p className="mt-1 max-w-xs text-xs text-muted">
                Choose a message from the left list to read the full correspondence and reply.
              </p>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete enquiry permanently?"
        description={`This removes the message from ${deleteTarget?.name ?? ''} (${deleteTarget?.email ?? ''}) permanently.`}
        confirmLabel="Delete permanently"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}

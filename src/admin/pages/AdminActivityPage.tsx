import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge, Button } from '../../components/ui';
import { useAuditLogs } from '../../hooks';
import { exportRowsToCsv } from '../../lib/csv';
import { getRoleLabel } from '../../lib/permissions';
import type { AuditAction, AuditLog } from '../../types';
import { DataTable, type DataTableColumn } from '../components/DataTable';
import { AdminSelect } from '../components/FormField';
import { useToast } from '../components/ToastProvider';

const ACTION_LABELS: Record<AuditAction, string> = {
  sign_in: 'Sign in',
  sign_out: 'Sign out',
  password_changed: 'Password updated',
  create: 'Created',
  update: 'Updated',
  delete: 'Deleted',
  publish: 'Published',
  unpublish: 'Unpublished',
  role_change: 'Role changed',
  seed: 'Data sync',
};

function formatDateTime(value: unknown): string {
  if (!value) return 'Pending timestamp';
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
  return '—';
}

function getTimestampMillis(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'object' && value !== null) {
    const ts = value as { toMillis?: () => number; seconds?: number };
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  }
  return 0;
}

export function AdminActivityPage() {
  const { data: logs, loading, error } = useAuditLogs(250);
  const toast = useToast();
  const [actionFilter, setActionFilter] = useState<'all' | AuditAction>('all');
  const [moduleFilter, setModuleFilter] = useState<string>('all');

  const resourceTypes = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((l) => {
      if (l.resourceType) set.add(l.resourceType);
    });
    return Array.from(set).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    return logs.filter((entry) => {
      if (actionFilter !== 'all' && entry.action !== actionFilter) return false;
      if (moduleFilter !== 'all' && entry.resourceType !== moduleFilter) return false;
      return true;
    });
  }, [logs, actionFilter, moduleFilter]);

  const handleExportCsv = () => {
    exportRowsToCsv(
      `department-activity-log-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Timestamp', 'Action', 'Administrator Email', 'Role', 'Module', 'Resource ID', 'Summary'],
      filtered.map((row) => [
        formatDateTime(row.createdAt),
        ACTION_LABELS[row.action] ?? row.action,
        row.actorEmail,
        getRoleLabel(row.actorRole),
        row.resourceType,
        row.resourceId,
        row.summary,
      ]),
    );
    toast.info('Activity log exported', `Exported ${filtered.length} audit entries to CSV.`);
  };

  const columns: DataTableColumn<AuditLog>[] = useMemo(
    () => [
      {
        id: 'date',
        header: 'Date & time',
        sortable: true,
        sortValue: (row) => getTimestampMillis(row.createdAt),
        render: (row) => (
          <span className="whitespace-nowrap text-xs tabular-nums text-muted">
            {formatDateTime(row.createdAt)}
          </span>
        ),
      },
      {
        id: 'action',
        header: 'Action',
        sortable: true,
        sortValue: (row) => row.action,
        render: (row) => (
          <Badge
            tone={
              row.action === 'delete'
                ? 'danger'
                : row.action === 'password_changed' || row.action === 'role_change'
                  ? 'accent'
                  : row.action === 'publish'
                    ? 'primary'
                    : 'neutral'
            }
          >
            {ACTION_LABELS[row.action] ?? row.action}
          </Badge>
        ),
      },
      {
        id: 'actor',
        header: 'Administrator',
        sortable: true,
        sortValue: (row) => row.actorEmail.toLowerCase(),
        render: (row) => (
          <div>
            <p className="text-xs font-medium text-ink">{row.actorEmail}</p>
            <p className="mt-0.5 text-[11px] text-muted">{getRoleLabel(row.actorRole)}</p>
          </div>
        ),
      },
      {
        id: 'details',
        header: 'Details',
        render: (row) => (
          <div className="text-xs leading-relaxed text-ink">
            <p>{row.summary}</p>
            <p className="mt-0.5 font-mono text-[11px] text-muted">
              {row.resourceType}
              {row.resourceId ? ` / ${row.resourceId}` : ''}
            </p>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            Security & Oversight
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Activity Log</h2>
          <p className="mt-1 text-sm text-muted">
            Immutable audit trail of administrator sign-ins, content changes, role assignments, and settings updates.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={filtered.length === 0}
          onClick={handleExportCsv}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export CSV</span>
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-sm border border-danger/30 bg-danger/5 px-4 py-3 text-xs text-danger"
        >
          Unable to load activity logs right now.
        </div>
      ) : null}

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        loading={loading}
        pageSize={20}
        searchPlaceholder="Search by administrator email, summary, or resource..."
        searchFilter={(row, q) =>
          row.actorEmail.toLowerCase().includes(q) ||
          row.summary.toLowerCase().includes(q) ||
          row.resourceType.toLowerCase().includes(q) ||
          row.resourceId.toLowerCase().includes(q)
        }
        filtersSlot={
          <>
            <AdminSelect
              aria-label="Filter by action"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value as 'all' | AuditAction)}
              className="w-auto min-w-[140px] py-2 text-xs"
            >
              <option value="all">All actions</option>
              {(Object.keys(ACTION_LABELS) as AuditAction[]).map((key) => (
                <option key={key} value={key}>
                  {ACTION_LABELS[key]}
                </option>
              ))}
            </AdminSelect>

            <AdminSelect
              aria-label="Filter by module"
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="w-auto min-w-[140px] py-2 text-xs"
            >
              <option value="all">All modules</option>
              {resourceTypes.map((res) => (
                <option key={res} value={res}>
                  {res}
                </option>
              ))}
            </AdminSelect>
          </>
        }
        renderMobileCard={(row) => (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Badge tone={row.action === 'delete' ? 'danger' : 'neutral'}>
                {ACTION_LABELS[row.action] ?? row.action}
              </Badge>
              <span className="text-[11px] tabular-nums text-muted">
                {formatDateTime(row.createdAt)}
              </span>
            </div>
            <p className="text-xs font-medium text-ink">{row.actorEmail}</p>
            <p className="text-xs text-muted">{row.summary}</p>
            <p className="font-mono text-[10px] text-muted">
              {row.resourceType}
              {row.resourceId ? ` / ${row.resourceId}` : ''}
            </p>
          </div>
        )}
        emptyTitle="No matching activity records"
        emptyDescription="Administrative actions are recorded automatically as changes occur."
      />
    </div>
  );
}

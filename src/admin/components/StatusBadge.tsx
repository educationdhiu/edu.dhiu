export type AdminStatusVariant =
  | 'published'
  | 'draft'
  | 'scheduled'
  | 'upcoming'
  | 'past'
  | 'visible'
  | 'hidden'
  | 'unread'
  | 'read'
  | 'archived'
  | 'active'
  | 'disabled'
  | 'featured'
  | 'pinned'
  | 'official';

const STATUS_STYLE_MAP: Record<AdminStatusVariant, { label: string; classes: string }> = {
  published: {
    label: 'Published',
    classes: 'border-primary/25 bg-primary-soft text-primary',
  },
  draft: {
    label: 'Draft',
    classes: 'border-border bg-bg text-muted',
  },
  scheduled: {
    label: 'Scheduled',
    classes: 'border-accent/35 bg-accent/10 text-accent-text',
  },
  upcoming: {
    label: 'Upcoming',
    classes: 'border-primary/25 bg-primary-soft text-primary',
  },
  past: {
    label: 'Past',
    classes: 'border-border bg-bg text-muted',
  },
  visible: {
    label: 'Visible',
    classes: 'border-primary/25 bg-primary-soft text-primary',
  },
  hidden: {
    label: 'Hidden',
    classes: 'border-border bg-bg text-muted',
  },
  unread: {
    label: 'Unread',
    classes: 'border-accent/40 bg-accent/12 text-accent-text',
  },
  read: {
    label: 'Read',
    classes: 'border-border bg-bg text-muted',
  },
  archived: {
    label: 'Archived',
    classes: 'border-border bg-bg text-muted/80',
  },
  active: {
    label: 'Active',
    classes: 'border-primary/25 bg-primary-soft text-primary',
  },
  disabled: {
    label: 'Disabled',
    classes: 'border-danger/30 bg-danger/8 text-danger',
  },
  featured: {
    label: 'Homepage Feature',
    classes: 'border-accent/35 bg-accent/10 text-accent-text',
  },
  pinned: {
    label: 'Pinned',
    classes: 'border-accent/35 bg-accent/10 text-accent-text',
  },
  official: {
    label: 'Official Notice',
    classes: 'border-primary/25 bg-primary-soft text-primary',
  },
};

export interface StatusBadgeProps {
  status: AdminStatusVariant;
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const cfg = STATUS_STYLE_MAP[status];
  return (
    <span
      className={`inline-flex items-center rounded-xs border px-2 py-0.5 text-[11px] font-medium tracking-[0.02em] ${cfg.classes}`}
    >
      {label ?? cfg.label}
    </span>
  );
}

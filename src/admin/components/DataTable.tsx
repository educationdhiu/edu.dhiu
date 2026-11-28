import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Button, Skeleton } from '../../components/ui';

export interface DataTableColumn<T> {
  id: string;
  header: string;
  align?: 'left' | 'right';
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
  className?: string;
}

export interface DataTableBulkAction<T> {
  id: string;
  label: string;
  tone?: 'primary' | 'outline' | 'danger';
  onAction: (selectedRows: T[], clearSelection: () => void) => void | Promise<void>;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string;
  loading?: boolean;
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  filtersSlot?: ReactNode;
  actionsSlot?: ReactNode;
  rowActions?: (row: T) => ReactNode;
  renderMobileCard?: (row: T) => ReactNode;
  bulkActions?: DataTableBulkAction<T>[];
  pageSize?: number;
  initialSort?: { columnId: string; direction: 'asc' | 'desc' };
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}

export function DataTable<T>({
  data,
  columns,
  getRowId,
  loading = false,
  searchPlaceholder = 'Search...',
  searchFilter,
  filtersSlot,
  actionsSlot,
  rowActions,
  renderMobileCard,
  bulkActions,
  pageSize = 12,
  initialSort,
  emptyTitle = 'No records found',
  emptyDescription = 'Adjust your filters or add a new record to get started.',
  emptyAction,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortState, setSortState] = useState<{ columnId: string; direction: 'asc' | 'desc' } | null>(
    initialSort ?? null,
  );
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchFilter) return data;
    return data.filter((row) => searchFilter(row, q));
  }, [data, query, searchFilter]);

  const sortedData = useMemo(() => {
    if (!sortState) return filteredData;
    const col = columns.find((c) => c.id === sortState.columnId);
    if (!col?.sortValue) return filteredData;
    const dir = sortState.direction === 'asc' ? 1 : -1;
    return [...filteredData].sort((a, b) => {
      const av = col.sortValue!(a);
      const bv = col.sortValue!(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return (av - bv) * dir;
      }
      return String(av).localeCompare(String(bv)) * dir;
    });
  }, [filteredData, sortState, columns]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedData = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, safePage, pageSize]);

  const selectable = Boolean(bulkActions && bulkActions.length > 0);

  const selectedRows = useMemo(
    () => sortedData.filter((row) => selectedIds.has(getRowId(row))),
    [sortedData, selectedIds, getRowId],
  );

  const allOnPageSelected =
    pagedData.length > 0 && pagedData.every((row) => selectedIds.has(getRowId(row)));

  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        pagedData.forEach((row) => next.delete(getRowId(row)));
      } else {
        pagedData.forEach((row) => next.add(getRowId(row)));
      }
      return next;
    });
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const handleSort = (col: DataTableColumn<T>) => {
    if (!col.sortable || !col.sortValue) return;
    setSortState((prev) => {
      if (!prev || prev.columnId !== col.id) {
        return { columnId: col.id, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { columnId: col.id, direction: 'desc' };
      }
      return null;
    });
  };

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          {searchFilter ? (
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full rounded-sm border border-border bg-surface py-2 pr-8 pl-9 text-sm text-ink placeholder:text-muted/65 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-xs p-0.5 text-muted hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}
          {filtersSlot}
        </div>
        {actionsSlot ? <div className="flex items-center gap-2">{actionsSlot}</div> : null}
      </div>

      {/* Bulk actions bar */}
      {selectable && selectedRows.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-primary/25 bg-primary-soft px-4 py-2.5">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-medium tabular-nums text-primary">
              {selectedRows.length} selected
            </span>
            <button
              type="button"
              onClick={clearSelection}
              className="text-muted underline-offset-2 hover:text-ink hover:underline"
            >
              Clear selection
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {bulkActions?.map((action) => (
              <Button
                key={action.id}
                type="button"
                size="sm"
                variant={action.tone ?? 'outline'}
                onClick={() => void action.onAction(selectedRows, clearSelection)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Table / Cards Container */}
      <div className="overflow-hidden rounded-sm border border-border bg-surface">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-11 w-full" />
            ))}
          </div>
        ) : sortedData.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-serif text-lg font-medium text-ink">{emptyTitle}</p>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted">
              {emptyDescription}
            </p>
            {emptyAction ? <div className="mt-5 flex justify-center">{emptyAction}</div> : null}
          </div>
        ) : (
          <>
            {/* Mobile Card Layout */}
            {renderMobileCard ? (
              <div className="divide-y divide-border md:hidden">
                {pagedData.map((row) => {
                  const id = getRowId(row);
                  return (
                    <div key={id} className="p-4">
                      <div className="flex items-start gap-3">
                        {selectable ? (
                          <input
                            type="checkbox"
                            checked={selectedIds.has(id)}
                            onChange={() => toggleRow(id)}
                            aria-label="Select item"
                            className="mt-1 h-4 w-4 rounded-xs border-border accent-primary"
                          />
                        ) : null}
                        <div className="min-w-0 flex-1">{renderMobileCard(row)}</div>
                      </div>
                      {rowActions ? (
                        <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-border/70 pt-3">
                          {rowActions(row)}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}

            {/* Desktop Table */}
            <div className={`${renderMobileCard ? 'hidden md:block' : 'block'} overflow-x-auto`}>
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-bg/60 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                    {selectable ? (
                      <th className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          checked={allOnPageSelected}
                          onChange={toggleSelectAllOnPage}
                          aria-label="Select all rows on page"
                          className="h-4 w-4 rounded-xs border-border accent-primary"
                        />
                      </th>
                    ) : null}
                    {columns.map((col) => {
                      const isSorted = sortState?.columnId === col.id;
                      return (
                        <th
                          key={col.id}
                          className={`whitespace-nowrap px-4 py-3 ${
                            col.align === 'right' ? 'text-right' : 'text-left'
                          } ${col.className ?? ''}`}
                        >
                          {col.sortable && col.sortValue ? (
                            <button
                              type="button"
                              onClick={() => handleSort(col)}
                              className="inline-flex items-center gap-1 uppercase tracking-[0.08em] transition-colors hover:text-ink"
                            >
                              <span>{col.header}</span>
                              {isSorted ? (
                                sortState.direction === 'asc' ? (
                                  <ArrowUp className="h-3 w-3 text-primary" aria-hidden="true" />
                                ) : (
                                  <ArrowDown className="h-3 w-3 text-primary" aria-hidden="true" />
                                )
                              ) : (
                                <ArrowUpDown className="h-3 w-3 opacity-50" aria-hidden="true" />
                              )}
                            </button>
                          ) : (
                            col.header
                          )}
                        </th>
                      );
                    })}
                    {rowActions ? <th className="px-4 py-3 text-right">Actions</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pagedData.map((row) => {
                    const id = getRowId(row);
                    const checked = selectedIds.has(id);
                    return (
                      <tr
                        key={id}
                        className={`align-middle transition-colors ${
                          checked ? 'bg-primary-soft/45' : 'hover:bg-bg/45'
                        }`}
                      >
                        {selectable ? (
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRow(id)}
                              aria-label="Select row"
                              className="h-4 w-4 rounded-xs border-border accent-primary"
                            />
                          </td>
                        ) : null}
                        {columns.map((col) => (
                          <td
                            key={col.id}
                            className={`px-4 py-3 ${
                              col.align === 'right' ? 'text-right' : 'text-left'
                            } ${col.className ?? ''}`}
                          >
                            {col.render(row)}
                          </td>
                        ))}
                        {rowActions ? (
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {rowActions(row)}
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-bg/40 px-4 py-2.5 text-xs text-muted">
              <span className="tabular-nums">
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, sortedData.length)} of {sortedData.length}
              </span>

              {totalPages > 1 ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-xs border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <span className="px-2 tabular-nums">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-xs border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

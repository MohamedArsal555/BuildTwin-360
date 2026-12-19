import React from 'react';
import { cn } from '@/design-system/utils/cn';
import { TableSkeletonRows } from '../Skeleton/Skeleton';

/** Generic data table shared by every list screen (projects, activities, DPRs, materials, POs...). */
export function Table({
  columns = [],
  data = [],
  rowKey,
  isLoading,
  emptyMessage = 'No records found.',
  onRowClick,
  className,
}) {
  return (
    <div className={cn('surface-panel overflow-x-auto table-responsive-container', className)}>
      <table className="min-w-[620px] w-full sm:min-w-full text-left text-xs sm:text-sm">
        <thead className="border-b border-surface-border bg-surface-subtle">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  'px-3 sm:px-4 py-2.5 font-semibold text-ink-500 whitespace-nowrap text-xs',
                  col.headerClassName
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading && <TableSkeletonRows columns={columns} rowCount={6} />}
          {!isLoading && (!data || data.length === 0) && (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-8 text-center text-ink-500 text-xs sm:text-sm"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
          {!isLoading &&
            Array.isArray(data) &&
            data.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  'border-b border-surface-border last:border-0 transition-colors',
                  onRowClick && 'cursor-pointer hover:bg-surface-subtle'
                )}
              >
                {columns.map((col) => {
                  const value = row[col.key];
                  return (
                    <td
                      key={col.key}
                      className={cn('px-3 sm:px-4 py-2.5 text-ink-900', col.className)}
                    >
                      {col.render
                        ? col.render(row)
                        : String(value != null && value !== '' ? value : 'N/A')}
                    </td>
                  );
                })}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

export default Table;

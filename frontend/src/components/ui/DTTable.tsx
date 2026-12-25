import React from 'react';
import { ArrowRight } from 'lucide-react';

export interface DTTableColumn<T> {
  key: string;
  header: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  render?: (row: T, index: number) => React.ReactNode;
}

export interface DTTableProps<T> {
  columns: DTTableColumn<T>[];
  data: T[];
  rowKey: (row: T, index: number) => string | number;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  emptyMessage?: string;
  caption?: string;
  showRowArrow?: boolean;
  className?: string;
}

export function DTTable<T>({
  columns,
  data,
  rowKey,
  onRowClick,
  emptyMessage = 'No records found.',
  caption,
  showRowArrow = false,
  className = '',
}: DTTableProps<T>) {
  const displayRowArrow = Boolean(onRowClick && showRowArrow);
  const totalCols = columns.length + (displayRowArrow ? 1 : 0);

  return (
    <div className={`dt-table-wrapper ${className}`.trim()}>
      <table className="dt-table">
        {caption && (
          <caption
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              padding: 0,
              margin: -1,
              overflow: 'hidden',
              clip: 'rect(0, 0, 0, 0)',
              whiteSpace: 'nowrap',
              border: 0,
            }}
          >
            {caption}
          </caption>
        )}
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{
                  width: col.width,
                  textAlign: col.align || 'left',
                }}
              >
                {col.header}
              </th>
            ))}
            {displayRowArrow && (
              <th style={{ width: '40px', textAlign: 'right' }} aria-label="Navigate" />
            )}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={totalCols}
                style={{
                  textAlign: 'center',
                  padding: '36px 20px',
                  color: 'var(--dt-secondary)',
                }}
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rIdx) => (
              <tr
                key={rowKey(row, rIdx)}
                className={onRowClick ? 'dt-row-clickable' : ''}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    style={{ textAlign: col.align || 'left' }}
                  >
                    {col.render
                      ? col.render(row, rIdx)
                      : String((row as Record<string, unknown>)[col.key] ?? '')}
                  </td>
                ))}
                {displayRowArrow && (
                  <td style={{ textAlign: 'right', width: 40 }}>
                    <span className="dt-row-arrow" aria-hidden="true">
                      <ArrowRight size={14} />
                    </span>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

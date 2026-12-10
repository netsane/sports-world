import React from 'react';

type Props = {
  headers: React.ReactNode[];
  /** Preferred: matrix of cells */
  rows?: React.ReactNode[][];
  /** Alternative: raw tbody children */
  children?: React.ReactNode;
  onRowClick?: (rowIndex: number) => void;
};

export function DataTable({ headers, rows, children, onRowClick }: Props) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows
            ? rows.map((cells, ri) => (
                <tr
                  key={ri}
                  style={onRowClick ? { cursor: 'pointer' } : undefined}
                  onClick={onRowClick ? () => onRowClick(ri) : undefined}
                >
                  {cells.map((cell, ci) => (
                    <td key={ci}>{cell}</td>
                  ))}
                </tr>
              ))
            : children}
        </tbody>
      </table>
    </div>
  );
}

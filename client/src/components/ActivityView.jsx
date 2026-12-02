import React, { useMemo, useState } from 'react';
import { SearchNormal1, DocumentDownload } from 'iconsax-react';
import { exportToCsv } from '../constants';

export default function ActivityView({ logs }) {
  const [query, setQuery] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');

  const filtered = useMemo(() => {
    return logs.filter((log) => {
      if (entityFilter !== 'ALL' && log.entity_type !== entityFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        log.summary.toLowerCase().includes(q) ||
        log.entity_code.toLowerCase().includes(q) ||
        log.actor.toLowerCase().includes(q) ||
        log.action_type.toLowerCase().includes(q)
      );
    });
  }, [logs, query, entityFilter]);

  return (
    <div>
      <div className="toolbar">
        <div className="search-box">
          <SearchNormal1 size={16} color="currentColor" />
          <input
            className="search-input"
            placeholder="Filter audit trail by bag ID, donor code, action, or operator..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <select
            className="select-control"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
          >
            <option value="ALL">All Entities</option>
            <option value="Donor">Donors</option>
            <option value="Inventory">Inventory</option>
            <option value="Request">Requests</option>
          </select>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => exportToCsv('vitalpulse-audit-log.csv', filtered)}
          >
            <DocumentDownload size={15} color="currentColor" /> Export Audit CSV
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Category</th>
                <th>Reference</th>
                <th>Event Summary</th>
                <th>Operator</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 36, color: 'var(--text-tertiary)' }}>
                    No audit records match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id}>
                    <td className="tabular cell-secondary" style={{ whiteSpace: 'nowrap' }}>
                      {log.created_at}
                    </td>
                    <td>
                      <span className="pill pill-neutral">{log.entity_type}</span>
                    </td>
                    <td className="cell-primary tabular">{log.entity_code || '—'}</td>
                    <td>{log.summary}</td>
                    <td className="cell-secondary">{log.actor}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

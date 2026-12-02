import React from 'react';
import {
  SearchNormal1,
  Add,
  DocumentDownload,
  Trash,
} from 'iconsax-react';
import {
  BLOOD_GROUPS,
  COMPONENT_TYPES,
  daysUntil,
  exportToCsv,
  formatDate,
  getInventoryStatusPillClass,
} from '../constants';

const STATUS_OPTIONS = ['Available', 'Reserved', 'Issued', 'Quarantine', 'Expired'];

export default function InventoryView({
  inventory,
  filters,
  setFilters,
  onAddUnit,
  onChangeStatus,
  onDeleteUnit,
}) {
  const handleExport = () => {
    exportToCsv(
      'blood-inventory.csv',
      inventory.map((u) => ({
        UnitCode: u.unit_code,
        BloodGroup: u.blood_group,
        Component: u.component_type,
        VolumeMl: u.volume_ml,
        SourceDonor: u.donor_name,
        CollectedAt: u.collected_at,
        ExpiresAt: u.expires_at,
        StorageLocation: u.storage_location,
        Status: u.status,
      }))
    );
  };

  return (
    <div>
      <div className="toolbar">
        <div className="search-box">
          <SearchNormal1 size={16} color="currentColor" />
          <input
            className="search-input"
            placeholder="Search bag ID, donor source, or storage vault..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <select
            className="select-control"
            value={filters.component_type}
            onChange={(e) => setFilters({ ...filters, component_type: e.target.value })}
          >
            <option value="ALL">All Components</option>
            {COMPONENT_TYPES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            className="select-control"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="ALL">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <DocumentDownload size={15} color="currentColor" /> Export CSV
          </button>

          <button type="button" className="btn btn-primary" onClick={onAddUnit}>
            <Add size={17} color="currentColor" /> Intake Unit
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div className="segmented-pills">
          <button
            type="button"
            className={`seg-btn ${filters.blood_group === 'ALL' ? 'active' : ''}`}
            onClick={() => setFilters({ ...filters, blood_group: 'ALL' })}
          >
            All Groups
          </button>
          {BLOOD_GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              className={`seg-btn ${filters.blood_group === g ? 'active' : ''}`}
              onClick={() => setFilters({ ...filters, blood_group: g })}
            >
              {g}
            </button>
          ))}
        </div>
        <span className="cell-secondary tabular">
          <strong>{inventory.length}</strong> blood unit{inventory.length === 1 ? '' : 's'} · Sorted by FIFO expiry
        </span>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Bag ID</th>
                <th>Blood Group</th>
                <th>Component & Volume</th>
                <th>Donor / Source</th>
                <th>Cold Storage</th>
                <th>Expiration</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Operations</th>
              </tr>
            </thead>
            <tbody>
              {inventory.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: 'var(--text-tertiary)' }}>
                    No blood units match the current filters.
                  </td>
                </tr>
              ) : (
                inventory.map((unit) => {
                  const days = daysUntil(unit.expires_at);
                  const expiryLabel =
                    days < 0
                      ? `Expired ${Math.abs(days)}d ago`
                      : days === 0
                      ? 'Expires today'
                      : `${days}d remaining`;

                  return (
                    <tr key={unit.id}>
                      <td className="cell-primary tabular">{unit.unit_code}</td>
                      <td>
                        <span className="blood-group-chip">{unit.blood_group}</span>
                      </td>
                      <td>
                        <div className="cell-primary" style={{ fontWeight: 500 }}>{unit.component_type}</div>
                        <div className="cell-secondary tabular">{unit.volume_ml} mL</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{unit.donor_name}</div>
                        <div className="cell-secondary tabular">Collected {formatDate(unit.collected_at)}</div>
                      </td>
                      <td className="cell-secondary">{unit.storage_location}</td>
                      <td>
                        <div className="tabular" style={{ fontWeight: 500 }}>{formatDate(unit.expires_at)}</div>
                        <div
                          className="tabular"
                          style={{
                            fontSize: 11.5,
                            fontWeight: 600,
                            color:
                              days < 0 || days <= 3
                                ? 'var(--status-red)'
                                : days <= 7
                                ? 'var(--status-amber)'
                                : 'var(--text-tertiary)',
                          }}
                        >
                          {expiryLabel}
                        </div>
                      </td>
                      <td>
                        <span className={getInventoryStatusPillClass(unit.status)}>{unit.status}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          <select
                            className="select-control"
                            style={{ height: 30, fontSize: 12, padding: '0 8px' }}
                            value={unit.status}
                            onChange={(e) => onChangeStatus(unit.id, e.target.value)}
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            title="Delete unit"
                            onClick={() => onDeleteUnit(unit)}
                          >
                            <Trash size={15} color="var(--status-red)" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import {
  SearchNormal1,
  Add,
  Call,
  Flash,
  TickCircle,
  CloseCircle,
  Trash,
} from 'iconsax-react';
import {
  formatDate,
  getRequestStatusPillClass,
  getUrgencyPillClass,
} from '../constants';

export default function RequestsView({
  requests,
  filters,
  setFilters,
  onNewRequest,
  onFulfillRequest,
  onUpdateStatus,
  onDeleteRequest,
}) {
  return (
    <div>
      <div className="toolbar">
        <div className="search-box">
          <SearchNormal1 size={16} color="currentColor" />
          <input
            className="search-input"
            placeholder="Search request code, patient, hospital, or phone..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <select
            className="select-control"
            value={filters.urgency}
            onChange={(e) => setFilters({ ...filters, urgency: e.target.value })}
          >
            <option value="ALL">All Urgencies</option>
            <option value="Critical">Critical</option>
            <option value="Urgent">Urgent</option>
            <option value="Routine">Routine</option>
          </select>

          <select
            className="select-control"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="ALL">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Partially Fulfilled">Partially Fulfilled</option>
            <option value="Fulfilled">Fulfilled</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <button type="button" className="btn btn-primary" onClick={onNewRequest}>
            <Add size={17} color="currentColor" /> New Blood Request
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Request & Patient</th>
                <th>Hospital & Contact</th>
                <th>Blood Need</th>
                <th>Stock Match</th>
                <th>Urgency</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Dispatch</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-tertiary)' }}>
                    No blood requests found. Click "+ New Blood Request" to log a clinical request.
                  </td>
                </tr>
              ) : (
                requests.map((req) => {
                  const isOpen = !['Fulfilled', 'Cancelled'].includes(req.status);
                  const remaining = req.units_requested - req.units_fulfilled;

                  return (
                    <tr key={req.id}>
                      <td>
                        <div className="cell-primary">{req.patient_name}</div>
                        <div className="cell-secondary tabular">
                          {req.request_code} · {formatDate(req.created_at)}
                        </div>
                        {req.notes && (
                          <div className="cell-secondary" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {req.notes}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{req.hospital_name}</div>
                        {req.department && <div className="cell-secondary">{req.department}</div>}
                        <a href={`tel:${req.contact_number}`} className="phone-link tabular" style={{ fontSize: 12, marginTop: 2 }}>
                          <Call size={12} color="var(--text-tertiary)" /> {req.contact_number}
                        </a>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="blood-group-chip">{req.blood_group}</span>
                          <div>
                            <div style={{ fontWeight: 500 }}>{req.component_type}</div>
                            <div className="cell-secondary tabular">
                              {req.units_fulfilled} / {req.units_requested} units fulfilled
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {isOpen ? (
                          <div>
                            <div
                              className="tabular"
                              style={{
                                fontWeight: 600,
                                fontSize: 12.5,
                                color:
                                  req.compatibleAvailableCount >= remaining
                                    ? 'var(--status-green)'
                                    : req.compatibleAvailableCount > 0
                                      ? 'var(--status-amber)'
                                      : 'var(--status-red)',
                              }}
                            >
                              {req.compatibleAvailableCount} compatible ready
                            </div>
                            <div className="cell-secondary tabular">
                              {req.exactAvailableCount} exact {req.blood_group}
                            </div>
                          </div>
                        ) : (
                          <span className="cell-secondary">—</span>
                        )}
                      </td>
                      <td>
                        <span className={getUrgencyPillClass(req.urgency)}>{req.urgency}</span>
                      </td>
                      <td>
                        <span className={getRequestStatusPillClass(req.status)}>{req.status}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          {isOpen && (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={req.compatibleAvailableCount === 0}
                                title={
                                  req.compatibleAvailableCount === 0
                                    ? 'No compatible units in stock'
                                    : 'Auto-match & dispatch FIFO units'
                                }
                                onClick={() => onFulfillRequest(req.id)}
                              >
                                <Flash size={13} color="currentColor" variant="Bold" /> Fulfill
                              </button>
                              {req.status === 'Pending' && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  title="Approve request"
                                  onClick={() => onUpdateStatus(req.id, 'Approved')}
                                >
                                  <TickCircle size={14} color="currentColor" />
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                title="Cancel request"
                                onClick={() => onUpdateStatus(req.id, 'Cancelled')}
                              >
                                <CloseCircle size={15} color="var(--text-tertiary)" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            title="Delete request"
                            onClick={() => onDeleteRequest(req)}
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

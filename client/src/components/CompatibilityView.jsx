import React, { useEffect, useState } from 'react';
import { Call, ShieldTick, Drop, People } from 'iconsax-react';
import { api } from '../api';
import {
  BLOOD_GROUPS,
  COMPONENT_TYPES,
  formatDate,
  getEligibilityPillClass,
} from '../constants';

export default function CompatibilityView({ selectedGroup, setSelectedGroup, onRecordDonation }) {
  const [componentType, setComponentType] = useState('Packed RBC');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getCompatibility(selectedGroup, componentType)
      .then(setData)
      .finally(() => setLoading(false));
  }, [selectedGroup, componentType]);

  return (
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">ABO / Rh Compatibility & Emergency Donor Finder</h3>
            <p className="card-subtitle">
              Select a recipient blood group and component to locate safe compatible units and on-call donors
            </p>
          </div>
          <select
            className="select-control"
            value={componentType}
            onChange={(e) => setComponentType(e.target.value)}
          >
            {COMPONENT_TYPES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="card-body">
          <div style={{ marginBottom: 18 }}>
            <div className="form-label" style={{ marginBottom: 8 }}>Recipient Blood Group</div>
            <div className="segmented-pills">
              {BLOOD_GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`seg-btn ${selectedGroup === g ? 'active' : ''}`}
                  style={{ minWidth: 48 }}
                  onClick={() => setSelectedGroup(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {loading || !data ? (
            <p className="cell-secondary">Calculating clinical compatibility...</p>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 16,
              }}
            >
              <div style={{ padding: 16, borderRadius: 12, background: 'var(--bg-canvas)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>
                  <ShieldTick size={16} color="var(--status-green)" variant="Bold" />
                  Safe Donor Groups for {data.recipientGroup} ({data.componentType})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {data.compatibleDonorGroups.map((g) => (
                    <span key={g} className="blood-group-chip">{g}</span>
                  ))}
                </div>
              </div>

              <div style={{ padding: 16, borderRadius: 12, background: 'var(--bg-canvas)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>
                  <Drop size={16} color="var(--accent-crimson)" variant="Bold" />
                  {data.recipientGroup} Red Cells Can Donate To
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {data.canDonateRbcTo.map((g) => (
                    <span key={g} className="pill pill-neutral" style={{ fontWeight: 700 }}>{g}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {data && (
        <div className="split-grid" style={{ marginTop: 0 }}>
          {/* Compatible Units in Stock */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Compatible Units in Stock ({data.availableUnits.length})</h3>
                <p className="card-subtitle">Exact group prioritized, ordered by earliest expiry</p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Bag ID</th>
                    <th>Group</th>
                    <th>Storage</th>
                    <th>Expires</th>
                  </tr>
                </thead>
                <tbody>
                  {data.availableUnits.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: 28, color: 'var(--status-red)' }}>
                        No compatible {data.componentType} units currently available. Contact donors on the right.
                      </td>
                    </tr>
                  ) : (
                    data.availableUnits.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <div className="cell-primary tabular">{u.unit_code}</div>
                          <div className="cell-secondary tabular">{u.volume_ml} mL</div>
                        </td>
                        <td>
                          <span className="blood-group-chip">{u.blood_group}</span>
                        </td>
                        <td className="cell-secondary">{u.storage_location}</td>
                        <td className="tabular">{formatDate(u.expires_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Matching Donors with Phone */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <People size={17} color="currentColor" />
                <div>
                  <h3 className="card-title">Compatible Donors ({data.matchingDonors.length})</h3>
                  <p className="card-subtitle">Eligible donors listed first for immediate outreach</p>
                </div>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Donor</th>
                    <th>Group</th>
                    <th>Contact</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.matchingDonors.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <div className="cell-primary">{d.full_name}</div>
                        <div className="cell-secondary">{d.city}</div>
                      </td>
                      <td>
                        <span className="blood-group-chip">{d.blood_group}</span>
                      </td>
                      <td>
                        <a href={`tel:${d.contact_number}`} className="phone-link tabular" style={{ fontSize: 12.5 }}>
                          <Call size={12} color="var(--text-tertiary)" /> {d.contact_number}
                        </a>
                      </td>
                      <td>
                        <span className={getEligibilityPillClass(d.eligibility_status)}>
                          {d.eligibility_status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={d.eligibility_status === 'Deferred'}
                          onClick={() => onRecordDonation(d)}
                        >
                          Collect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

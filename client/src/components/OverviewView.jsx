import React, { useState } from 'react';
import {
  Drop,
  People,
  ClipboardText,
  Clock,
  ArrowRight2,
  Flash,
  Warning2,
} from 'iconsax-react';
import BloodBagCard from './BloodBagCard';
import {
  COMPONENT_TYPES,
  daysUntil,
  formatDate,
  getUrgencyPillClass,
  getRequestStatusPillClass,
} from '../constants';

const COMPONENT_META = {
  'Whole Blood': { code: 'WB', brand: 'WholeLine', standard: 'WHOLE BLOOD · 450 ML' },
  'Packed RBC': { code: 'RBC', brand: 'RedCell', standard: 'PACKED RBC · 320 ML' },
  'Fresh Frozen Plasma': { code: 'FFP', brand: 'PlasmaGold', standard: 'FRESH PLASMA · 250 ML' },
  Platelets: { code: 'PLT', brand: 'PlateMax', standard: 'PLATELETS · 250 ML' },
};

export default function OverviewView({
  dashboard,
  loading,
  onNavigate,
  onSelectBloodGroup,
  onFulfillRequest,
  onOpenNewDonor,
  onOpenAddUnit,
  onOpenNewRequest,
}) {
  const [bagMode, setBagMode] = useState('groups');

  if (loading || !dashboard) {
    return (
      <div className="card">
        <div className="card-body">Loading live clinical telemetry...</div>
      </div>
    );
  }

  const {
    settings,
    kpis,
    bloodGroupSummary,
    componentBreakdown,
    urgentRequests,
    expiringUnits,
    recentActivity,
  } = dashboard;

  const alertDays = settings?.expiring_alert_days ?? 7;
  const maxGroupUnits = Math.max(4, ...bloodGroupSummary.map((b) => b.availableUnits));
  const compMap = Object.fromEntries(componentBreakdown.map((c) => [c.component_type, c]));
  const maxCompUnits = Math.max(4, ...componentBreakdown.map((c) => c.availableUnits));

  return (
    <div>
      {/* Compact Horizontal KPI Bar */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: 'var(--accent-crimson-soft)', color: 'var(--accent-crimson)' }}>
            <Drop size={18} color="currentColor" variant="Bulk" />
          </div>
          <div className="kpi-body">
            <div className="kpi-head-row">
              <span className="kpi-label">Available Units</span>
              <span className="kpi-value tabular">{kpis.totalAvailableUnits}</span>
            </div>
            <div className="kpi-meta tabular">
              {(kpis.totalVolumeMl / 1000).toFixed(2)} L · {kpis.totalReservedUnits} reserved
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: 'var(--status-green-bg)', color: 'var(--status-green)' }}>
            <People size={18} color="currentColor" variant="Bulk" />
          </div>
          <div className="kpi-body">
            <div className="kpi-head-row">
              <span className="kpi-label">Eligible Donors</span>
              <span className="kpi-value tabular">{kpis.eligibleDonors}</span>
            </div>
            <div className="kpi-meta tabular">
              of {kpis.totalDonors} total · {kpis.cooldownDonors} cooldown
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: 'var(--status-blue-bg)', color: 'var(--status-blue)' }}>
            <ClipboardText size={18} color="currentColor" variant="Bulk" />
          </div>
          <div className="kpi-body">
            <div className="kpi-head-row">
              <span className="kpi-label">Open Requests</span>
              <span className="kpi-value tabular">{kpis.pendingRequests}</span>
            </div>
            <div className="kpi-meta tabular">
              {kpis.criticalRequests > 0 ? (
                <span style={{ color: 'var(--status-red)', fontWeight: 600 }}>
                  {kpis.criticalRequests} critical STAT
                </span>
              ) : (
                'No critical STAT'
              )}
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: 'var(--status-amber-bg)', color: 'var(--status-amber)' }}>
            <Clock size={18} color="currentColor" variant="Bulk" />
          </div>
          <div className="kpi-body">
            <div className="kpi-head-row">
              <span className="kpi-label">Expiring ({alertDays}d)</span>
              <span className="kpi-value tabular">{kpis.expiringSoonUnits}</span>
            </div>
            <div className="kpi-meta tabular">
              {kpis.totalIssuedUnits} dispatched to date
            </div>
          </div>
        </div>
      </div>

      {/* Compact Glossy Blood Bag Showcase */}
      <section className="bag-showcase-card">
        <div className="bag-showcase-header">
          <div>
            <h2 className="bag-showcase-title">Live Blood Inventory</h2>
            <p className="bag-showcase-sub">
              {kpis.totalAvailableUnits > 0
                ? `${kpis.totalAvailableUnits} unit(s) · ${(kpis.totalVolumeMl / 1000).toFixed(2)} L ready · Click a bottle to inspect or match`
                : 'No units in storage yet · Click + Intake Unit or record a donation to fill bottles'}
            </p>
          </div>

          <div className="bag-showcase-controls">
            <div className="segmented-pills" style={{ padding: 3 }}>
              <button
                type="button"
                className={`seg-btn ${bagMode === 'groups' ? 'active' : ''}`}
                style={{ padding: '4px 9px', fontSize: 12 }}
                onClick={() => setBagMode('groups')}
              >
                Blood Groups
              </button>
              <button
                type="button"
                className={`seg-btn ${bagMode === 'components' ? 'active' : ''}`}
                style={{ padding: '4px 9px', fontSize: 12 }}
                onClick={() => setBagMode('components')}
              >
                Components
              </button>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenNewDonor}>
              + Donor
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAddUnit}>
              + Intake Unit
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewRequest}>
              + Request
            </button>
          </div>
        </div>

        {bagMode === 'groups' ? (
          <div className="bag-shelf">
            {bloodGroupSummary.map((item) => {
              const fillPct = Math.round((item.availableUnits / maxGroupUnits) * 86);
              const palette = item.blood_group.includes('-') ? 'Whole Blood' : 'Packed RBC';
              return (
                <BloodBagCard
                  key={item.blood_group}
                  headline={item.blood_group}
                  subtitle={`${item.eligibleDonors} eligible`}
                  metaLine={item.stockStatus}
                  units={item.availableUnits}
                  volumeMl={item.availableVolumeMl}
                  fillPercent={fillPct}
                  paletteType={palette}
                  status={item.stockStatus}
                  onClick={() => onSelectBloodGroup(item.blood_group)}
                />
              );
            })}
          </div>
        ) : (
          <div className="bag-shelf components-mode">
            {COMPONENT_TYPES.map((compType) => {
              const stats = compMap[compType] || { availableUnits: 0, volumeMl: 0 };
              const meta = COMPONENT_META[compType];
              const fillPct = Math.round((stats.availableUnits / maxCompUnits) * 86);
              const status =
                stats.availableUnits <= (settings?.critical_threshold ?? 1)
                  ? 'Critical'
                  : stats.availableUnits <= (settings?.low_threshold ?? 3)
                  ? 'Low'
                  : 'Healthy';

              return (
                <BloodBagCard
                  key={compType}
                  headline={meta.code}
                  subtitle={meta.brand}
                  metaLine={meta.standard}
                  units={stats.availableUnits}
                  volumeMl={stats.volumeMl}
                  fillPercent={fillPct}
                  paletteType={compType}
                  status={status}
                  onClick={() => onNavigate('inventory')}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Single-Viewport 3-Column Bento Grid */}
      <div className="bento-grid-3">
        {/* Column 1: Priority Hospital Queue */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Hospital Queue</h3>
              <p className="card-subtitle">Active requests by urgency</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('requests')}>
              All <ArrowRight2 size={13} color="currentColor" />
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ padding: '8px 12px' }}>Hospital</th>
                  <th style={{ padding: '8px 12px' }}>Need</th>
                  <th style={{ padding: '8px 12px' }}>Status</th>
                  <th style={{ padding: '8px 12px' }}></th>
                </tr>
              </thead>
              <tbody>
                {urgentRequests.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: 20, fontSize: 12.5 }}>
                      No open hospital requests.
                    </td>
                  </tr>
                ) : (
                  urgentRequests.slice(0, 4).map((req) => (
                    <tr key={req.id}>
                      <td style={{ padding: '9px 12px' }}>
                        <div className="cell-primary" style={{ fontSize: 12.5 }}>{req.hospital_name}</div>
                        <div className="cell-secondary" style={{ fontSize: 11 }}>{req.patient_name}</div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <span className="blood-group-chip" style={{ minWidth: 34, height: 22, fontSize: 11.5, padding: '0 6px' }}>
                          {req.blood_group}
                        </span>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <span className={getUrgencyPillClass(req.urgency)} style={{ fontSize: 10.5, padding: '2px 7px' }}>
                          {req.urgency}
                        </span>
                      </td>
                      <td style={{ padding: '9px 12px', textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                          onClick={() => onFulfillRequest(req.id)}
                        >
                          <Flash size={11} color="currentColor" variant="Bold" /> Dispatch
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Column 2: Components + Expiry Alerts */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Components & Expiry</h3>
              <p className="card-subtitle">Stock breakdown & {alertDays}-day FIFO alerts</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('inventory')}>
              Stock <ArrowRight2 size={13} color="currentColor" />
            </button>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {componentBreakdown.length === 0 ? (
              <p className="cell-secondary" style={{ margin: 0, fontSize: 12 }}>
                No blood components in stock yet.
              </p>
            ) : (
              componentBreakdown.map((comp) => {
                const widthPct = Math.round((comp.availableUnits / maxCompUnits) * 100);
                return (
                  <div key={comp.component_type}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                      <span style={{ fontWeight: 600 }}>{comp.component_type}</span>
                      <span className="tabular" style={{ color: 'var(--text-secondary)' }}>
                        <strong>{comp.availableUnits}</strong> · {comp.volumeMl} mL
                      </span>
                    </div>
                    <div className="progress-track" style={{ margin: 0, height: 6 }}>
                      <div
                        className="progress-fill"
                        style={{
                          width: `${comp.availableUnits === 0 ? 0 : Math.max(widthPct, 6)}%`,
                          background: 'linear-gradient(90deg, #D70015 0%, #FF453A 100%)',
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}

            <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: 10, marginTop: 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
                <Warning2 size={14} color="#B25000" variant="Bold" />
                Expiring Within {alertDays} Days
              </div>
              {expiringUnits.length === 0 ? (
                <span className="cell-secondary" style={{ fontSize: 11.5 }}>All stored units are fresh.</span>
              ) : (
                expiringUnits.slice(0, 2).map((unit) => {
                  const days = daysUntil(unit.expires_at);
                  return (
                    <div
                      key={unit.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        padding: '3px 0',
                      }}
                    >
                      <span className="tabular">
                        <strong>{unit.unit_code}</strong> ({unit.blood_group})
                      </span>
                      <span className={days <= 3 ? 'pill pill-red tabular' : 'pill pill-amber tabular'} style={{ fontSize: 10.5, padding: '1px 7px' }}>
                        {days <= 0 ? 'Today' : `${days}d`} · {formatDate(unit.expires_at)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Column 3: Simple Activity Timeline */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Activity Timeline</h3>
              <p className="card-subtitle">Latest donations & dispatches</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('activity')}>
              All <ArrowRight2 size={13} color="currentColor" />
            </button>
          </div>
          <div className="card-body" style={{ paddingTop: 12, paddingBottom: 10 }}>
            {recentActivity.length === 0 ? (
              <p className="cell-secondary" style={{ margin: 0, fontSize: 12 }}>
                No recent events yet.
              </p>
            ) : (
              <div className="timeline-list">
                {recentActivity.slice(0, 4).map((act) => {
                  const dotColor = act.action_type.includes('REQUEST')
                    ? '#0066CC'
                    : act.action_type.includes('DONATION') || act.action_type.includes('ADDED')
                    ? '#1F8B4C'
                    : act.action_type.includes('EXPIRED') || act.action_type.includes('REMOVED')
                    ? '#D70015'
                    : '#86868B';

                  const parsedTime = new Date(`${act.created_at.replace(' ', 'T')}Z`);
                  const timeText = Number.isNaN(parsedTime.getTime())
                    ? act.created_at.slice(11, 16)
                    : parsedTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                  const shortTitle = act.action_type
                    .replace(/_/g, ' ')
                    .toLowerCase()
                    .replace(/\b\w/g, (c) => c.toUpperCase());

                  return (
                    <div key={act.id} className="timeline-row" style={{ minHeight: 42 }}>
                      <div className="timeline-rail">
                        <span className="timeline-dot" style={{ background: dotColor }} />
                        <span className="timeline-line" />
                      </div>
                      <div className="timeline-content" style={{ paddingBottom: 10 }}>
                        <div className="timeline-top">
                          <span className="timeline-title" style={{ fontSize: 12 }}>
                            {shortTitle}
                            {act.entity_code ? (
                              <span className="timeline-code tabular" style={{ fontSize: 10.5 }}>{act.entity_code}</span>
                            ) : null}
                          </span>
                          <span className="timeline-time tabular" style={{ fontSize: 11 }}>{timeText}</span>
                        </div>
                        <div className="timeline-desc" style={{ fontSize: 11.5 }}>{act.summary}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

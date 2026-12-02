import React from 'react';
import {
  SearchNormal1,
  Add,
  Call,
  Drop,
  Edit2,
  Trash,
  Clock,
  DocumentDownload,
} from 'iconsax-react';
import {
  BLOOD_GROUPS,
  ELIGIBILITY_OPTIONS,
  exportToCsv,
  formatDate,
  getEligibilityPillClass,
  getInitials,
} from '../constants';

export default function DonorsView({
  donors,
  filters,
  setFilters,
  onAddDonor,
  onEditDonor,
  onDeleteDonor,
  onRecordDonation,
  onViewHistory,
}) {
  const handleExport = () => {
    exportToCsv(
      'donors-directory.csv',
      donors.map((d) => ({
        DonorCode: d.donor_code,
        FullName: d.full_name,
        BloodGroup: d.blood_group,
        ContactNumber: d.contact_number,
        Email: d.email,
        Age: d.age,
        Gender: d.gender,
        City: d.city,
        Eligibility: d.eligibility_status,
        LastDonation: d.last_donation_date || 'Never',
        TotalDonations: d.total_donations,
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
            placeholder="Search by donor name, ID, contact number, or city..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <select
            className="select-control"
            value={filters.eligibility}
            onChange={(e) => setFilters({ ...filters, eligibility: e.target.value })}
          >
            <option value="ALL">All Eligibility</option>
            {ELIGIBILITY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>

          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <DocumentDownload size={15} color="currentColor" /> Export CSV
          </button>

          <button type="button" className="btn btn-primary" onClick={onAddDonor}>
            <Add size={17} color="currentColor" /> Register Donor
          </button>
        </div>
      </div>

      {/* Blood Group Segmented Filter */}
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
          Showing <strong>{donors.length}</strong> donor record{donors.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Donors Table */}
      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Donor Details</th>
                <th>Blood Group</th>
                <th>Contact Number</th>
                <th>Location & Profile</th>
                <th>Last Donation</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {donors.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-tertiary)' }}>
                    No donors match your search or filter criteria.
                  </td>
                </tr>
              ) : (
                donors.map((donor) => (
                  <tr key={donor.id}>
                    <td>
                      <div className="avatar-cell">
                        <div className="avatar-circle">{getInitials(donor.full_name)}</div>
                        <div>
                          <div className="cell-primary">{donor.full_name}</div>
                          <div className="cell-secondary tabular">{donor.donor_code}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="blood-group-chip">{donor.blood_group}</span>
                    </td>
                    <td>
                      <a href={`tel:${donor.contact_number}`} className="phone-link tabular">
                        <Call size={13} color="var(--text-tertiary)" />
                        {donor.contact_number}
                      </a>
                      {donor.email && <div className="cell-secondary">{donor.email}</div>}
                    </td>
                    <td>
                      <div className="cell-primary" style={{ fontWeight: 500 }}>{donor.city}</div>
                      <div className="cell-secondary tabular">
                        {donor.age} yrs · {donor.gender} · {donor.weight_kg} kg
                      </div>
                    </td>
                    <td>
                      <div className="tabular" style={{ fontWeight: 500 }}>{formatDate(donor.last_donation_date)}</div>
                      <div className="cell-secondary tabular">{donor.total_donations} total donations</div>
                    </td>
                    <td>
                      <span className={getEligibilityPillClass(donor.eligibility_status)}>
                        {donor.eligibility_status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          title="Record Donation"
                          onClick={() => onRecordDonation(donor)}
                          disabled={donor.eligibility_status === 'Deferred'}
                        >
                          <Drop size={14} color="var(--accent-crimson)" variant="Bold" /> Donate
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Donation History"
                          onClick={() => onViewHistory(donor.id)}
                        >
                          <Clock size={15} color="currentColor" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Edit Donor"
                          onClick={() => onEditDonor(donor)}
                        >
                          <Edit2 size={15} color="currentColor" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Delete Donor"
                          onClick={() => onDeleteDonor(donor)}
                        >
                          <Trash size={15} color="var(--status-red)" />
                        </button>
                      </div>
                    </td>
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

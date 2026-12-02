import React, { useEffect, useState } from 'react';
import { CloseCircle, Drop, InfoCircle, TickCircle, Setting2 } from 'iconsax-react';
import { BLOOD_GROUPS, COMPONENT_TYPES, formatDate, getInventoryStatusPillClass } from '../constants';
import { api } from '../api';

export function DonorFormModal({ open, donor, onClose, onSaved, notify }) {
  const isEdit = Boolean(donor);
  const emptyForm = {
    full_name: '',
    blood_group: 'O+',
    contact_number: '',
    email: '',
    age: '',
    gender: 'Male',
    weight_kg: '',
    city: '',
    address: '',
    eligibility_status: 'Eligible',
    notes: '',
  };
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (donor) {
      setForm({
        full_name: donor.full_name || '',
        blood_group: donor.blood_group || 'O+',
        contact_number: donor.contact_number || '',
        email: donor.email || '',
        age: donor.age || '',
        gender: donor.gender || 'Male',
        weight_kg: donor.weight_kg || '',
        city: donor.city || '',
        address: donor.address || '',
        eligibility_status: donor.eligibility_status || 'Eligible',
        notes: donor.notes || '',
      });
    } else {
      setForm(emptyForm);
    }
  }, [donor, open]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isEdit) {
        await api.updateDonor(donor.id, form);
        notify(`Updated profile for ${form.full_name}`);
      } else {
        await api.createDonor(form);
        notify(`Registered donor ${form.full_name} (${form.blood_group})`);
      }
      onSaved();
      onClose();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEdit ? `Edit Donor · ${donor.donor_code}` : 'Register New Blood Donor'}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <CloseCircle size={18} color="currentColor" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-field full">
                <label className="form-label">Full Name *</label>
                <input
                  className="input-control"
                  required
                  placeholder="Enter donor's full legal name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Blood Group *</label>
                <select
                  className="select-control"
                  value={form.blood_group}
                  onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                >
                  {BLOOD_GROUPS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Contact Number *</label>
                <input
                  className="input-control"
                  required
                  placeholder="Phone number"
                  value={form.contact_number}
                  onChange={(e) => setForm({ ...form, contact_number: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="input-control"
                  placeholder="Optional email address"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">City *</label>
                <input
                  className="input-control"
                  required
                  placeholder="City / District"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Age (18–65) *</label>
                <input
                  type="number"
                  min={18}
                  max={65}
                  required
                  placeholder="18 - 65"
                  className="input-control"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Gender</label>
                <select
                  className="select-control"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Weight (kg)</label>
                <input
                  type="number"
                  min={45}
                  max={200}
                  placeholder="e.g. 65"
                  className="input-control"
                  value={form.weight_kg}
                  onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Eligibility Status</label>
                <select
                  className="select-control"
                  value={form.eligibility_status}
                  onChange={(e) => setForm({ ...form, eligibility_status: e.target.value })}
                >
                  <option value="Eligible">Eligible</option>
                  <option value="Cooldown">Cooldown</option>
                  <option value="Deferred">Deferred</option>
                </select>
              </div>

              <div className="form-field full">
                <label className="form-label">Street Address</label>
                <input
                  className="input-control"
                  placeholder="Optional street address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>

              <div className="form-field full">
                <label className="form-label">Clinical Notes</label>
                <textarea
                  rows={2}
                  className="textarea-control"
                  placeholder="Optional screening notes or preferences..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Register Donor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function RecordDonationModal({ donor, coordinatorName, onClose, onSaved, notify }) {
  const [form, setForm] = useState({
    component_type: 'Packed RBC',
    volume_ml: 320,
    hemoglobin_g_dl: 14.0,
    blood_pressure: '120/80',
    collected_by: coordinatorName || '',
    storage_location: '',
    notes: '',
    override_cooldown: false,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (donor) {
      setForm((prev) => ({
        ...prev,
        collected_by: coordinatorName || prev.collected_by || '',
      }));
    }
  }, [donor, coordinatorName]);

  if (!donor) return null;

  const handleComponentChange = (comp) => {
    const defaults = {
      'Whole Blood': 450,
      'Packed RBC': 320,
      Platelets: 250,
      'Fresh Frozen Plasma': 250,
    };
    setForm({ ...form, component_type: comp, volume_ml: defaults[comp] || 320 });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.recordDonation(donor.id, form);
      notify(`Recorded ${res.unit.unit_code} (${donor.blood_group} ${form.component_type}) into inventory`);
      onSaved();
      onClose();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Record Blood Donation</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <CloseCircle size={18} color="currentColor" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 16px',
                borderRadius: 12,
                background: 'var(--bg-canvas)',
                marginBottom: 18,
              }}
            >
              <div>
                <div className="cell-primary">{donor.full_name}</div>
                <div className="cell-secondary">
                  {donor.donor_code} · {donor.contact_number} · {donor.city}
                </div>
              </div>
              <span className="blood-group-chip lg">{donor.blood_group}</span>
            </div>

            {donor.eligibility_status === 'Cooldown' && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'var(--status-amber-bg)',
                  color: 'var(--status-amber)',
                  marginBottom: 16,
                  fontSize: 12.5,
                }}
              >
                <InfoCircle size={17} color="currentColor" variant="Bold" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  Donor is currently in cooldown (last donated {formatDate(donor.last_donation_date)}).
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={form.override_cooldown}
                      onChange={(e) => setForm({ ...form, override_cooldown: e.target.checked })}
                    />
                    Physician clearance override (e.g., apheresis interval)
                  </label>
                </div>
              </div>
            )}

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Component Type</label>
                <select
                  className="select-control"
                  value={form.component_type}
                  onChange={(e) => handleComponentChange(e.target.value)}
                >
                  {COMPONENT_TYPES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Volume (mL)</label>
                <input
                  type="number"
                  min={100}
                  max={600}
                  required
                  className="input-control"
                  value={form.volume_ml}
                  onChange={(e) => setForm({ ...form, volume_ml: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Hemoglobin (g/dL)</label>
                <input
                  type="number"
                  step="0.1"
                  min={10}
                  max={20}
                  className="input-control"
                  value={form.hemoglobin_g_dl}
                  onChange={(e) => setForm({ ...form, hemoglobin_g_dl: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Blood Pressure</label>
                <input
                  className="input-control"
                  value={form.blood_pressure}
                  onChange={(e) => setForm({ ...form, blood_pressure: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Collected By *</label>
                <input
                  required
                  className="input-control"
                  placeholder="Clinician or nurse name"
                  value={form.collected_by}
                  onChange={(e) => setForm({ ...form, collected_by: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Storage Vault / Rack</label>
                <input
                  className="input-control"
                  placeholder="Auto-assigned if blank"
                  value={form.storage_location}
                  onChange={(e) => setForm({ ...form, storage_location: e.target.value })}
                />
              </div>

              <div className="form-field full">
                <label className="form-label">Collection Notes</label>
                <textarea
                  rows={2}
                  className="textarea-control"
                  placeholder="Screening & vitals notes..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Drop size={15} color="currentColor" variant="Bold" />
              {submitting ? 'Recording...' : 'Record & Add Unit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DonorHistoryModal({ donorId, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!donorId) return;
    setLoading(true);
    api
      .getDonorDetail(donorId)
      .then(setDetail)
      .finally(() => setLoading(false));
  }, [donorId]);

  if (!donorId) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 660 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Donor Clinical Profile & History</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <CloseCircle size={18} color="currentColor" />
          </button>
        </div>
        <div className="modal-body">
          {loading ? (
            <p className="cell-secondary">Loading donor history...</p>
          ) : detail ? (
            <>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: 16,
                  background: 'var(--bg-canvas)',
                  borderRadius: 14,
                  marginBottom: 18,
                }}
              >
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{detail.donor.full_name}</div>
                  <div className="cell-secondary" style={{ marginTop: 2 }}>
                    {detail.donor.donor_code} · {detail.donor.contact_number} · {detail.donor.email || 'No email'}
                  </div>
                  <div className="cell-secondary" style={{ marginTop: 2 }}>
                    {detail.donor.age} yrs · {detail.donor.gender} · {detail.donor.weight_kg} kg · {detail.donor.city}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="blood-group-chip lg">{detail.donor.blood_group}</span>
                  <div className="cell-secondary" style={{ marginTop: 6 }}>
                    {detail.donor.total_donations} total donations
                  </div>
                </div>
              </div>

              <h4 style={{ margin: '0 0 10px', fontSize: 13.5, fontWeight: 600 }}>Donation Ledger</h4>
              {detail.history.length === 0 ? (
                <p className="cell-secondary">No recorded donations logged in this system yet.</p>
              ) : (
                <div className="table-wrap" style={{ border: '1px solid var(--border-hairline)', borderRadius: 12 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Unit</th>
                        <th>Component</th>
                        <th>Vitals</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.history.map((rec) => (
                        <tr key={rec.id}>
                          <td className="tabular">{formatDate(rec.donation_date)}</td>
                          <td className="cell-primary tabular">{rec.unit_code || rec.record_code}</td>
                          <td>
                            {rec.component_type} ({rec.volume_ml} mL)
                          </td>
                          <td className="cell-secondary tabular">
                            Hb {rec.hemoglobin_g_dl} · BP {rec.blood_pressure}
                          </td>
                          <td>
                            {rec.unit_status ? (
                              <span className={getInventoryStatusPillClass(rec.unit_status)}>{rec.unit_status}</span>
                            ) : (
                              <span className="pill pill-neutral">Archived</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : null}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function AddUnitModal({ open, onClose, onSaved, notify }) {
  const [form, setForm] = useState({
    blood_group: 'O+',
    component_type: 'Packed RBC',
    volume_ml: 320,
    donor_name: '',
    storage_location: '',
  });
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const unit = await api.addInventoryUnit(form);
      notify(`Added ${unit.unit_code} (${unit.blood_group} ${unit.component_type}) to cold storage`);
      onSaved();
      onClose();
      setForm({
        blood_group: 'O+',
        component_type: 'Packed RBC',
        volume_ml: 320,
        donor_name: '',
        storage_location: '',
      });
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Intake Blood Unit</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <CloseCircle size={18} color="currentColor" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Blood Group *</label>
                <select
                  className="select-control"
                  value={form.blood_group}
                  onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                >
                  {BLOOD_GROUPS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Component *</label>
                <select
                  className="select-control"
                  value={form.component_type}
                  onChange={(e) => setForm({ ...form, component_type: e.target.value })}
                >
                  {COMPONENT_TYPES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Volume (mL) *</label>
                <input
                  type="number"
                  required
                  min={50}
                  max={600}
                  className="input-control"
                  value={form.volume_ml}
                  onChange={(e) => setForm({ ...form, volume_ml: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Storage Vault / Rack</label>
                <input
                  className="input-control"
                  placeholder="Auto-assigned by component if blank"
                  value={form.storage_location}
                  onChange={(e) => setForm({ ...form, storage_location: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label className="form-label">Source / Donor Reference *</label>
                <input
                  required
                  className="input-control"
                  placeholder="Donor name or external blood center transfer reference"
                  value={form.donor_name}
                  onChange={(e) => setForm({ ...form, donor_name: e.target.value })}
                />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <TickCircle size={15} color="currentColor" variant="Bold" />
              {submitting ? 'Adding...' : 'Add to Inventory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CreateRequestModal({ open, onClose, onSaved, notify }) {
  const emptyReq = {
    patient_name: '',
    hospital_name: '',
    department: '',
    blood_group: 'O+',
    component_type: 'Packed RBC',
    units_requested: 1,
    urgency: 'Urgent',
    contact_number: '',
    notes: '',
  };
  const [form, setForm] = useState(emptyReq);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await api.createRequest(form);
      notify(`Created ${created.urgency} blood request ${created.request_code}`);
      onSaved();
      onClose();
      setForm(emptyReq);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>New Hospital Blood Request</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <CloseCircle size={18} color="currentColor" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Patient Name *</label>
                <input
                  className="input-control"
                  required
                  placeholder="Patient full name"
                  value={form.patient_name}
                  onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Hospital / Clinic *</label>
                <input
                  className="input-control"
                  required
                  placeholder="Requesting hospital name"
                  value={form.hospital_name}
                  onChange={(e) => setForm({ ...form, hospital_name: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Department</label>
                <input
                  className="input-control"
                  placeholder="e.g. Surgery, ICU, Oncology"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Coordinator Contact *</label>
                <input
                  className="input-control"
                  required
                  placeholder="Phone number"
                  value={form.contact_number}
                  onChange={(e) => setForm({ ...form, contact_number: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Required Blood Group *</label>
                <select
                  className="select-control"
                  value={form.blood_group}
                  onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                >
                  {BLOOD_GROUPS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Component *</label>
                <select
                  className="select-control"
                  value={form.component_type}
                  onChange={(e) => setForm({ ...form, component_type: e.target.value })}
                >
                  {COMPONENT_TYPES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Units Needed *</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  className="input-control"
                  value={form.units_requested}
                  onChange={(e) => setForm({ ...form, units_requested: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Clinical Urgency</label>
                <select
                  className="select-control"
                  value={form.urgency}
                  onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                >
                  <option value="Routine">Routine</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Critical">Critical (STAT)</option>
                </select>
              </div>
              <div className="form-field full">
                <label className="form-label">Clinical Indication / Notes</label>
                <textarea
                  rows={2}
                  className="textarea-control"
                  placeholder="Crossmatch requirements, surgical bay, physician contact..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Blood Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function SettingsModal({ open, settings, onClose, onSaved, notify }) {
  const [form, setForm] = useState({
    facility_name: '',
    coordinator_name: '',
    critical_threshold: 1,
    low_threshold: 3,
    cooldown_days: 56,
    expiring_alert_days: 7,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (settings && open) {
      setForm({
        facility_name: settings.facility_name || '',
        coordinator_name: settings.coordinator_name || '',
        critical_threshold: settings.critical_threshold ?? 1,
        low_threshold: settings.low_threshold ?? 3,
        cooldown_days: settings.cooldown_days ?? 56,
        expiring_alert_days: settings.expiring_alert_days ?? 7,
      });
    }
  }, [settings, open]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.updateSettings(form);
      notify('Operations settings saved to SQLite');
      onSaved();
      onClose();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Operations & SQL Policy Settings</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <CloseCircle size={18} color="currentColor" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-field full">
                <label className="form-label">Facility / Blood Bank Name *</label>
                <input
                  required
                  className="input-control"
                  value={form.facility_name}
                  onChange={(e) => setForm({ ...form, facility_name: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label className="form-label">Active On-Duty Coordinator *</label>
                <input
                  required
                  className="input-control"
                  value={form.coordinator_name}
                  onChange={(e) => setForm({ ...form, coordinator_name: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Critical Stock Threshold (≤ units)</label>
                <input
                  type="number"
                  min={0}
                  className="input-control"
                  value={form.critical_threshold}
                  onChange={(e) => setForm({ ...form, critical_threshold: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Low Stock Threshold (≤ units)</label>
                <input
                  type="number"
                  min={1}
                  className="input-control"
                  value={form.low_threshold}
                  onChange={(e) => setForm({ ...form, low_threshold: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Donor Cooldown Interval (days)</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  className="input-control"
                  value={form.cooldown_days}
                  onChange={(e) => setForm({ ...form, cooldown_days: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Expiry Alert Window (days)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  className="input-control"
                  value={form.expiring_alert_days}
                  onChange={(e) => setForm({ ...form, expiring_alert_days: e.target.value })}
                />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Setting2 size={15} color="currentColor" />
              {submitting ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

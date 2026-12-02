const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { initDatabase, queryAll, queryOne, run, transaction, getDbStats } = require('./db');
const {
  BLOOD_GROUPS,
  COMPONENT_SHELF_LIFE_DAYS,
  STORAGE_LOCATIONS,
  getCompatibleDonorGroups,
  getRecipientsForDonor,
} = require('./compatibility');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(baseDateStr, days) {
  const d = new Date(baseDateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function getSettings() {
  return queryOne(`SELECT * FROM clinic_settings WHERE id = 1`);
}

function nextCode(table, column, prefix, startNum) {
  const row = queryOne(`SELECT ${column} AS code FROM ${table} ORDER BY id DESC LIMIT 1`);
  if (!row || !row.code) return `${prefix}-${startNum}`;
  const match = String(row.code).match(/(\d+)$/);
  const num = match ? parseInt(match[1], 10) + 1 : startNum;
  return `${prefix}-${num}`;
}

function logActivity(actionType, entityType, entityCode, summary, actorOverride = null) {
  const actor = actorOverride || getSettings()?.coordinator_name || 'System';
  run(
    `INSERT INTO activity_logs (action_type, entity_type, entity_code, summary, actor) VALUES (?, ?, ?, ?, ?)`,
    [actionType, entityType, entityCode, summary, actor],
    { skipSave: true }
  );
}

function refreshDynamicStatuses() {
  const today = todayISO();
  const settings = getSettings();
  const cooldownDays = Number(settings?.cooldown_days) || 56;

  // 1. Auto-expire outdated blood bags
  const expired = queryAll(
    `SELECT id, unit_code, blood_group, component_type FROM blood_inventory WHERE status IN ('Available', 'Reserved') AND expires_at < ?`,
    [today]
  );

  // 2. Auto-graduate donors whose cooldown interval has elapsed
  const cooldownDonors = queryAll(
    `SELECT id, donor_code, full_name, last_donation_date FROM donors WHERE eligibility_status = 'Cooldown' AND last_donation_date IS NOT NULL`
  );
  const readyDonors = cooldownDonors.filter((d) => addDaysISO(d.last_donation_date, cooldownDays) <= today);

  if (expired.length > 0 || readyDonors.length > 0) {
    transaction(() => {
      for (const unit of expired) {
        run(
          `UPDATE blood_inventory SET status = 'Expired', updated_at = datetime('now') WHERE id = ?`,
          [unit.id],
          { skipSave: true }
        );
        logActivity(
          'UNIT_EXPIRED',
          'Inventory',
          unit.unit_code,
          `${unit.blood_group} ${unit.component_type} (${unit.unit_code}) marked Expired past shelf-life`,
          'Automated Shelf-Life Monitor'
        );
      }
      for (const donor of readyDonors) {
        run(
          `UPDATE donors SET eligibility_status = 'Eligible', updated_at = datetime('now') WHERE id = ?`,
          [donor.id],
          { skipSave: true }
        );
        logActivity(
          'DONOR_ELIGIBLE',
          'Donor',
          donor.donor_code,
          `${donor.full_name} (${donor.donor_code}) completed ${cooldownDays}-day cooldown and is now Eligible`,
          'Automated Eligibility Monitor'
        );
      }
    });
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    db: getDbStats(),
    settings: getSettings(),
    timestamp: new Date().toISOString(),
  });
});

// SETTINGS ENDPOINTS
app.get('/api/settings', (req, res) => {
  res.json(getSettings());
});

app.put('/api/settings', (req, res) => {
  const current = getSettings();
  const {
    facility_name = current.facility_name,
    coordinator_name = current.coordinator_name,
    critical_threshold = current.critical_threshold,
    low_threshold = current.low_threshold,
    cooldown_days = current.cooldown_days,
    expiring_alert_days = current.expiring_alert_days,
  } = req.body;

  if (!String(facility_name).trim() || !String(coordinator_name).trim()) {
    return res.status(400).json({ error: 'Facility name and active coordinator name are required.' });
  }

  const crit = Math.max(0, Number(critical_threshold));
  const low = Math.max(crit + 1, Number(low_threshold));
  const cooldown = Math.max(1, Number(cooldown_days) || 56);
  const expAlert = Math.max(1, Number(expiring_alert_days) || 7);

  const updated = transaction(() => {
    run(
      `UPDATE clinic_settings SET
        facility_name = ?,
        coordinator_name = ?,
        critical_threshold = ?,
        low_threshold = ?,
        cooldown_days = ?,
        expiring_alert_days = ?,
        updated_at = datetime('now')
       WHERE id = 1`,
      [facility_name.trim(), coordinator_name.trim(), crit, low, cooldown, expAlert],
      { skipSave: true }
    );
    logActivity(
      'SETTINGS_UPDATED',
      'System',
      'CFG-01',
      `Updated operations settings (${facility_name.trim()} · Coordinator: ${coordinator_name.trim()})`,
      coordinator_name.trim()
    );
    return getSettings();
  });

  res.json(updated);
});

app.get('/api/dashboard', (req, res) => {
  refreshDynamicStatuses();
  const settings = getSettings();
  const today = todayISO();
  const soonDate = addDaysISO(today, Number(settings.expiring_alert_days) || 7);
  const critThreshold = Number(settings.critical_threshold) ?? 1;
  const lowThreshold = Number(settings.low_threshold) ?? 3;

  const invStats = queryOne(`
    SELECT
      COUNT(CASE WHEN status = 'Available' THEN 1 END) AS totalAvailableUnits,
      COALESCE(SUM(CASE WHEN status = 'Available' THEN volume_ml ELSE 0 END), 0) AS totalVolumeMl,
      COUNT(CASE WHEN status = 'Reserved' THEN 1 END) AS totalReservedUnits,
      COUNT(CASE WHEN status = 'Issued' THEN 1 END) AS totalIssuedUnits,
      COUNT(CASE WHEN status = 'Available' AND expires_at <= ? THEN 1 END) AS expiringSoonUnits
    FROM blood_inventory
  `, [soonDate]);

  const donorStats = queryOne(`
    SELECT
      COUNT(*) AS totalDonors,
      COUNT(CASE WHEN eligibility_status = 'Eligible' THEN 1 END) AS eligibleDonors,
      COUNT(CASE WHEN eligibility_status = 'Cooldown' THEN 1 END) AS cooldownDonors
    FROM donors
  `);

  const reqStats = queryOne(`
    SELECT
      COUNT(CASE WHEN status IN ('Pending', 'Approved', 'Partially Fulfilled') THEN 1 END) AS pendingRequests,
      COUNT(CASE WHEN status IN ('Pending', 'Approved', 'Partially Fulfilled') AND urgency = 'Critical' THEN 1 END) AS criticalRequests
    FROM blood_requests
  `);

  const invByGroup = queryAll(`
    SELECT
      blood_group,
      COUNT(CASE WHEN status = 'Available' THEN 1 END) AS availableUnits,
      COUNT(CASE WHEN status = 'Reserved' THEN 1 END) AS reservedUnits,
      COALESCE(SUM(CASE WHEN status = 'Available' THEN volume_ml ELSE 0 END), 0) AS availableVolumeMl
    FROM blood_inventory
    GROUP BY blood_group
  `);

  const donorsByGroup = queryAll(`
    SELECT
      blood_group,
      COUNT(*) AS totalDonors,
      COUNT(CASE WHEN eligibility_status = 'Eligible' THEN 1 END) AS eligibleDonors
    FROM donors
    GROUP BY blood_group
  `);

  const invMap = Object.fromEntries(invByGroup.map((r) => [r.blood_group, r]));
  const donorMap = Object.fromEntries(donorsByGroup.map((r) => [r.blood_group, r]));

  const bloodGroupSummary = BLOOD_GROUPS.map((group) => {
    const inv = invMap[group] || { availableUnits: 0, reservedUnits: 0, availableVolumeMl: 0 };
    const don = donorMap[group] || { totalDonors: 0, eligibleDonors: 0 };
    let stockStatus = 'Healthy';
    if (inv.availableUnits <= critThreshold) stockStatus = 'Critical';
    else if (inv.availableUnits <= lowThreshold) stockStatus = 'Low';

    return {
      blood_group: group,
      availableUnits: inv.availableUnits,
      reservedUnits: inv.reservedUnits,
      availableVolumeMl: inv.availableVolumeMl,
      totalDonors: don.totalDonors,
      eligibleDonors: don.eligibleDonors,
      stockStatus,
    };
  });

  const componentBreakdown = queryAll(`
    SELECT
      component_type,
      COUNT(CASE WHEN status = 'Available' THEN 1 END) AS availableUnits,
      COALESCE(SUM(CASE WHEN status = 'Available' THEN volume_ml ELSE 0 END), 0) AS volumeMl
    FROM blood_inventory
    GROUP BY component_type
    ORDER BY availableUnits DESC
  `);

  const urgentRequests = queryAll(`
    SELECT * FROM blood_requests
    WHERE status IN ('Pending', 'Approved', 'Partially Fulfilled')
    ORDER BY
      CASE urgency WHEN 'Critical' THEN 1 WHEN 'Urgent' THEN 2 ELSE 3 END,
      created_at DESC
    LIMIT 6
  `);

  const expiringUnits = queryAll(`
    SELECT * FROM blood_inventory
    WHERE status = 'Available' AND expires_at <= ?
    ORDER BY expires_at ASC
    LIMIT 8
  `, [soonDate]);

  const recentActivity = queryAll(`
    SELECT * FROM activity_logs
    ORDER BY created_at DESC, id DESC
    LIMIT 10
  `);

  res.json({
    settings,
    db: getDbStats(),
    kpis: {
      totalAvailableUnits: invStats.totalAvailableUnits || 0,
      totalVolumeMl: invStats.totalVolumeMl || 0,
      totalReservedUnits: invStats.totalReservedUnits || 0,
      totalIssuedUnits: invStats.totalIssuedUnits || 0,
      expiringSoonUnits: invStats.expiringSoonUnits || 0,
      totalDonors: donorStats.totalDonors || 0,
      eligibleDonors: donorStats.eligibleDonors || 0,
      cooldownDonors: donorStats.cooldownDonors || 0,
      pendingRequests: reqStats.pendingRequests || 0,
      criticalRequests: reqStats.criticalRequests || 0,
    },
    bloodGroupSummary,
    componentBreakdown,
    urgentRequests,
    expiringUnits,
    recentActivity,
  });
});

// DONORS ENDPOINTS
app.get('/api/donors', (req, res) => {
  refreshDynamicStatuses();
  const { q = '', blood_group = 'ALL', eligibility = 'ALL' } = req.query;
  const conditions = [];
  const params = [];

  if (q.trim()) {
    const term = `%${q.trim()}%`;
    conditions.push(`(full_name LIKE ? OR donor_code LIKE ? OR contact_number LIKE ? OR city LIKE ? OR email LIKE ?)`);
    params.push(term, term, term, term, term);
  }
  if (blood_group && blood_group !== 'ALL') {
    conditions.push(`blood_group = ?`);
    params.push(blood_group);
  }
  if (eligibility && eligibility !== 'ALL') {
    conditions.push(`eligibility_status = ?`);
    params.push(eligibility);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const donors = queryAll(`SELECT * FROM donors ${where} ORDER BY id DESC`, params);
  res.json(donors);
});

app.get('/api/donors/:id', (req, res) => {
  const donor = queryOne(`SELECT * FROM donors WHERE id = ?`, [Number(req.params.id)]);
  if (!donor) return res.status(404).json({ error: 'Donor not found' });
  const history = queryAll(
    `SELECT r.*, i.unit_code, i.status AS unit_status
     FROM donation_records r
     LEFT JOIN blood_inventory i ON r.unit_id = i.id
     WHERE r.donor_id = ?
     ORDER BY r.donation_date DESC, r.id DESC`,
    [donor.id]
  );
  res.json({ donor, history });
});

app.post('/api/donors', (req, res) => {
  const {
    full_name,
    blood_group,
    contact_number,
    email = '',
    age,
    gender = 'Male',
    weight_kg = 65,
    city,
    address = '',
    eligibility_status = 'Eligible',
    notes = '',
  } = req.body;

  if (!full_name || !blood_group || !contact_number || !city || !age) {
    return res.status(400).json({ error: 'Full name, blood group, contact number, age, and city are required.' });
  }
  const numericAge = Number(age);
  if (Number.isNaN(numericAge) || numericAge < 18 || numericAge > 65) {
    return res.status(400).json({ error: 'Donor age must be between 18 and 65 years.' });
  }

  try {
    const created = transaction(() => {
      const donorCode = nextCode('donors', 'donor_code', 'DON', 1001);
      const info = run(
        `INSERT INTO donors (
          donor_code, full_name, blood_group, contact_number, email, age, gender,
          weight_kg, city, address, eligibility_status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          donorCode,
          full_name.trim(),
          blood_group,
          contact_number.trim(),
          email.trim(),
          numericAge,
          gender,
          Number(weight_kg) || 65,
          city.trim(),
          address.trim(),
          eligibility_status,
          notes.trim(),
        ],
        { skipSave: true }
      );
      logActivity(
        'DONOR_REGISTERED',
        'Donor',
        donorCode,
        `Registered ${blood_group} donor ${full_name.trim()} (${city.trim()})`
      );
      return queryOne(`SELECT * FROM donors WHERE id = ?`, [info.lastInsertRowid]);
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/donors/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne(`SELECT * FROM donors WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Donor not found' });

  const {
    full_name = existing.full_name,
    blood_group = existing.blood_group,
    contact_number = existing.contact_number,
    email = existing.email,
    age = existing.age,
    gender = existing.gender,
    weight_kg = existing.weight_kg,
    city = existing.city,
    address = existing.address,
    eligibility_status = existing.eligibility_status,
    notes = existing.notes,
  } = req.body;

  const numericAge = Number(age);
  if (Number.isNaN(numericAge) || numericAge < 18 || numericAge > 65) {
    return res.status(400).json({ error: 'Donor age must be between 18 and 65 years.' });
  }

  try {
    const updated = transaction(() => {
      run(
        `UPDATE donors SET
          full_name = ?, blood_group = ?, contact_number = ?, email = ?, age = ?,
          gender = ?, weight_kg = ?, city = ?, address = ?, eligibility_status = ?,
          notes = ?, updated_at = datetime('now')
         WHERE id = ?`,
        [
          full_name.trim(),
          blood_group,
          contact_number.trim(),
          email.trim(),
          numericAge,
          gender,
          Number(weight_kg) || 65,
          city.trim(),
          address.trim(),
          eligibility_status,
          notes.trim(),
          id,
        ],
        { skipSave: true }
      );
      logActivity(
        'DONOR_UPDATED',
        'Donor',
        existing.donor_code,
        `Updated profile for ${full_name.trim()} (${blood_group})`
      );
      return queryOne(`SELECT * FROM donors WHERE id = ?`, [id]);
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/donors/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne(`SELECT * FROM donors WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Donor not found' });

  transaction(() => {
    run(`DELETE FROM donors WHERE id = ?`, [id], { skipSave: true });
    logActivity(
      'DONOR_REMOVED',
      'Donor',
      existing.donor_code,
      `Removed donor record ${existing.full_name} (${existing.donor_code})`
    );
  });
  res.json({ deleted: true, id });
});

app.post('/api/donors/:id/donate', (req, res) => {
  const id = Number(req.params.id);
  const donor = queryOne(`SELECT * FROM donors WHERE id = ?`, [id]);
  if (!donor) return res.status(404).json({ error: 'Donor not found' });

  const settings = getSettings();
  const {
    component_type = 'Packed RBC',
    volume_ml = 320,
    hemoglobin_g_dl = 14.0,
    blood_pressure = '120/80',
    collected_by = settings.coordinator_name,
    storage_location,
    notes = '',
    override_cooldown = false,
  } = req.body;

  if (!String(collected_by).trim()) {
    return res.status(400).json({ error: 'Collecting clinician/staff name is required.' });
  }
  if (donor.eligibility_status === 'Deferred') {
    return res.status(400).json({ error: `${donor.full_name} is currently medically deferred.` });
  }
  if (donor.eligibility_status === 'Cooldown' && !override_cooldown) {
    return res.status(400).json({
      error: `${donor.full_name} is in a post-donation cooldown period. Enable physician clearance override if approved.`,
    });
  }

  try {
    const result = transaction(() => {
      const today = todayISO();
      const shelfLife = COMPONENT_SHELF_LIFE_DAYS[component_type] || 35;
      const expiresAt = addDaysISO(today, shelfLife);
      const unitCode = nextCode('blood_inventory', 'unit_code', 'BAG', 8001);
      const recordCode = nextCode('donation_records', 'record_code', 'REC', 3100);
      const rack = (storage_location && storage_location.trim()) || STORAGE_LOCATIONS[component_type] || 'Cold Storage';
      const vol = Number(volume_ml) || 450;

      const unitRes = run(
        `INSERT INTO blood_inventory (
          unit_code, blood_group, component_type, volume_ml, donor_id, donor_name,
          collected_at, expires_at, storage_location, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Available')`,
        [unitCode, donor.blood_group, component_type, vol, donor.id, donor.full_name, today, expiresAt, rack],
        { skipSave: true }
      );

      run(
        `INSERT INTO donation_records (
          record_code, donor_id, unit_id, blood_group, component_type, volume_ml,
          hemoglobin_g_dl, blood_pressure, collected_by, donation_date, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          recordCode,
          donor.id,
          unitRes.lastInsertRowid,
          donor.blood_group,
          component_type,
          vol,
          Number(hemoglobin_g_dl) || 14.0,
          blood_pressure,
          collected_by.trim(),
          today,
          notes,
        ],
        { skipSave: true }
      );

      run(
        `UPDATE donors SET
          last_donation_date = ?,
          total_donations = total_donations + 1,
          eligibility_status = 'Cooldown',
          updated_at = datetime('now')
         WHERE id = ?`,
        [today, donor.id],
        { skipSave: true }
      );

      logActivity(
        'DONATION_RECORDED',
        'Donor',
        donor.donor_code,
        `Collected ${vol} mL ${donor.blood_group} ${component_type} (${unitCode}) from ${donor.full_name}`,
        collected_by.trim()
      );

      return {
        donor: queryOne(`SELECT * FROM donors WHERE id = ?`, [donor.id]),
        unit: queryOne(`SELECT * FROM blood_inventory WHERE id = ?`, [unitRes.lastInsertRowid]),
      };
    });

    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// INVENTORY ENDPOINTS
app.get('/api/inventory', (req, res) => {
  refreshDynamicStatuses();
  const { q = '', blood_group = 'ALL', component_type = 'ALL', status = 'ALL' } = req.query;
  const conditions = [];
  const params = [];

  if (q.trim()) {
    const term = `%${q.trim()}%`;
    conditions.push(`(unit_code LIKE ? OR donor_name LIKE ? OR storage_location LIKE ?)`);
    params.push(term, term, term);
  }
  if (blood_group && blood_group !== 'ALL') {
    conditions.push(`blood_group = ?`);
    params.push(blood_group);
  }
  if (component_type && component_type !== 'ALL') {
    conditions.push(`component_type = ?`);
    params.push(component_type);
  }
  if (status && status !== 'ALL') {
    conditions.push(`status = ?`);
    params.push(status);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const units = queryAll(`SELECT * FROM blood_inventory ${where} ORDER BY expires_at ASC, id DESC`, params);
  res.json(units);
});

app.post('/api/inventory', (req, res) => {
  const {
    blood_group,
    component_type = 'Packed RBC',
    volume_ml = 320,
    donor_name,
    collected_at = todayISO(),
    storage_location,
    status = 'Available',
  } = req.body;

  if (!blood_group || !donor_name || !String(donor_name).trim()) {
    return res.status(400).json({ error: 'Blood group and source/donor reference are required.' });
  }

  try {
    const created = transaction(() => {
      const unitCode = nextCode('blood_inventory', 'unit_code', 'BAG', 8001);
      const shelfLife = COMPONENT_SHELF_LIFE_DAYS[component_type] || 35;
      const expiresAt = req.body.expires_at || addDaysISO(collected_at, shelfLife);
      const rack = (storage_location && storage_location.trim()) || STORAGE_LOCATIONS[component_type] || 'Cold Storage';

      const info = run(
        `INSERT INTO blood_inventory (
          unit_code, blood_group, component_type, volume_ml, donor_name,
          collected_at, expires_at, storage_location, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [unitCode, blood_group, component_type, Number(volume_ml) || 320, donor_name.trim(), collected_at, expiresAt, rack, status],
        { skipSave: true }
      );

      logActivity(
        'UNIT_ADDED',
        'Inventory',
        unitCode,
        `Added ${volume_ml} mL ${blood_group} ${component_type} (${unitCode}) to ${rack}`
      );

      return queryOne(`SELECT * FROM blood_inventory WHERE id = ?`, [info.lastInsertRowid]);
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/inventory/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  const existing = queryOne(`SELECT * FROM blood_inventory WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Blood unit not found' });

  const valid = ['Available', 'Reserved', 'Issued', 'Quarantine', 'Expired'];
  if (!valid.includes(status)) {
    return res.status(400).json({ error: 'Invalid unit status' });
  }

  transaction(() => {
    run(`UPDATE blood_inventory SET status = ?, updated_at = datetime('now') WHERE id = ?`, [status, id], { skipSave: true });
    logActivity(
      `UNIT_${status.toUpperCase()}`,
      'Inventory',
      existing.unit_code,
      `Marked ${existing.blood_group} ${existing.component_type} (${existing.unit_code}) as ${status}`
    );
  });

  res.json(queryOne(`SELECT * FROM blood_inventory WHERE id = ?`, [id]));
});

app.delete('/api/inventory/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne(`SELECT * FROM blood_inventory WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Blood unit not found' });

  transaction(() => {
    run(`DELETE FROM blood_inventory WHERE id = ?`, [id], { skipSave: true });
    logActivity('UNIT_REMOVED', 'Inventory', existing.unit_code, `Removed blood unit ${existing.unit_code} (${existing.blood_group})`);
  });
  res.json({ deleted: true, id });
});

// BLOOD REQUESTS ENDPOINTS
app.get('/api/requests', (req, res) => {
  refreshDynamicStatuses();
  const { q = '', status = 'ALL', urgency = 'ALL' } = req.query;
  const conditions = [];
  const params = [];

  if (q.trim()) {
    const term = `%${q.trim()}%`;
    conditions.push(`(request_code LIKE ? OR patient_name LIKE ? OR hospital_name LIKE ? OR contact_number LIKE ?)`);
    params.push(term, term, term, term);
  }
  if (status && status !== 'ALL') {
    conditions.push(`status = ?`);
    params.push(status);
  }
  if (urgency && urgency !== 'ALL') {
    conditions.push(`urgency = ?`);
    params.push(urgency);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const requests = queryAll(
    `SELECT * FROM blood_requests ${where}
     ORDER BY
       CASE status WHEN 'Pending' THEN 1 WHEN 'Approved' THEN 2 WHEN 'Partially Fulfilled' THEN 3 WHEN 'Fulfilled' THEN 4 ELSE 5 END,
       CASE urgency WHEN 'Critical' THEN 1 WHEN 'Urgent' THEN 2 ELSE 3 END,
       id DESC`,
    params
  );

  const availableUnits = queryAll(`SELECT blood_group, component_type FROM blood_inventory WHERE status = 'Available'`);

  const enriched = requests.map((reqItem) => {
    const compatGroups = getCompatibleDonorGroups(reqItem.blood_group, reqItem.component_type);
    const exactMatch = availableUnits.filter(
      (u) => u.blood_group === reqItem.blood_group && u.component_type === reqItem.component_type
    ).length;
    const compatibleMatch = availableUnits.filter(
      (u) => compatGroups.includes(u.blood_group) && u.component_type === reqItem.component_type
    ).length;
    return {
      ...reqItem,
      exactAvailableCount: exactMatch,
      compatibleAvailableCount: compatibleMatch,
      compatibleGroups: compatGroups,
    };
  });

  res.json(enriched);
});

app.post('/api/requests', (req, res) => {
  const {
    patient_name,
    hospital_name,
    department = '',
    blood_group,
    component_type = 'Packed RBC',
    units_requested = 1,
    urgency = 'Routine',
    contact_number,
    notes = '',
  } = req.body;

  if (!patient_name || !hospital_name || !blood_group || !contact_number) {
    return res.status(400).json({ error: 'Patient name, hospital name, blood group, and contact number are required.' });
  }

  try {
    const created = transaction(() => {
      const reqCode = nextCode('blood_requests', 'request_code', 'REQ', 5001);
      const info = run(
        `INSERT INTO blood_requests (
          request_code, patient_name, hospital_name, department, blood_group,
          component_type, units_requested, urgency, contact_number, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`,
        [
          reqCode,
          patient_name.trim(),
          hospital_name.trim(),
          department.trim(),
          blood_group,
          component_type,
          Math.max(1, Number(units_requested) || 1),
          urgency,
          contact_number.trim(),
          notes.trim(),
        ],
        { skipSave: true }
      );
      logActivity(
        'REQUEST_CREATED',
        'Request',
        reqCode,
        `${urgency} ${blood_group} ${component_type} request (${units_requested} units) for ${hospital_name.trim()}`
      );
      return queryOne(`SELECT * FROM blood_requests WHERE id = ?`, [info.lastInsertRowid]);
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/requests/:id/fulfill', (req, res) => {
  refreshDynamicStatuses();
  const id = Number(req.params.id);
  const { allowCompatible = true } = req.body || {};

  const requestRow = queryOne(`SELECT * FROM blood_requests WHERE id = ?`, [id]);
  if (!requestRow) return res.status(404).json({ error: 'Request not found' });
  if (requestRow.status === 'Fulfilled' || requestRow.status === 'Cancelled') {
    return res.status(400).json({ error: `Request ${requestRow.request_code} is already ${requestRow.status}.` });
  }

  const remaining = requestRow.units_requested - requestRow.units_fulfilled;
  if (remaining <= 0) {
    return res.status(400).json({ error: 'No remaining units to fulfill.' });
  }

  const compatGroups = allowCompatible
    ? getCompatibleDonorGroups(requestRow.blood_group, requestRow.component_type)
    : [requestRow.blood_group];

  const placeholders = compatGroups.map(() => '?').join(', ');
  const candidates = queryAll(
    `SELECT * FROM blood_inventory
     WHERE status = 'Available'
       AND component_type = ?
       AND blood_group IN (${placeholders})
     ORDER BY
       CASE WHEN blood_group = ? THEN 0 ELSE 1 END,
       expires_at ASC,
       id ASC
     LIMIT ?`,
    [requestRow.component_type, ...compatGroups, requestRow.blood_group, remaining]
  );

  if (candidates.length === 0) {
    return res.status(409).json({
      error: `No available ${requestRow.component_type} units matching ${compatGroups.join(', ')} in stock.`,
    });
  }

  const outcome = transaction(() => {
    const dispatchedCodes = [];
    for (const unit of candidates) {
      run(`UPDATE blood_inventory SET status = 'Issued', updated_at = datetime('now') WHERE id = ?`, [unit.id], { skipSave: true });
      dispatchedCodes.push(`${unit.unit_code} (${unit.blood_group})`);
    }
    const newFulfilled = requestRow.units_fulfilled + candidates.length;
    const newStatus = newFulfilled >= requestRow.units_requested ? 'Fulfilled' : 'Partially Fulfilled';

    run(
      `UPDATE blood_requests SET units_fulfilled = ?, status = ?, updated_at = datetime('now') WHERE id = ?`,
      [newFulfilled, newStatus, id],
      { skipSave: true }
    );

    logActivity(
      'REQUEST_FULFILLED',
      'Request',
      requestRow.request_code,
      `Dispatched ${candidates.length} unit(s) [${dispatchedCodes.join(', ')}] to ${requestRow.hospital_name} (${requestRow.request_code})`
    );

    return {
      request: queryOne(`SELECT * FROM blood_requests WHERE id = ?`, [id]),
      dispatchedUnits: candidates,
    };
  });

  res.json(outcome);
});

app.patch('/api/requests/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  const existing = queryOne(`SELECT * FROM blood_requests WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Request not found' });

  const valid = ['Pending', 'Approved', 'Cancelled'];
  if (!valid.includes(status)) {
    return res.status(400).json({ error: 'Invalid status transition' });
  }

  transaction(() => {
    run(`UPDATE blood_requests SET status = ?, updated_at = datetime('now') WHERE id = ?`, [status, id], { skipSave: true });
    logActivity('REQUEST_STATUS', 'Request', existing.request_code, `Marked ${existing.request_code} (${existing.hospital_name}) as ${status}`);
  });

  res.json(queryOne(`SELECT * FROM blood_requests WHERE id = ?`, [id]));
});

app.delete('/api/requests/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne(`SELECT * FROM blood_requests WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Request not found' });

  transaction(() => {
    run(`DELETE FROM blood_requests WHERE id = ?`, [id], { skipSave: true });
    logActivity('REQUEST_REMOVED', 'Request', existing.request_code, `Removed blood request ${existing.request_code} (${existing.hospital_name})`);
  });
  res.json({ deleted: true, id });
});

// COMPATIBILITY & DONOR MATCHING
app.get('/api/compatibility', (req, res) => {
  refreshDynamicStatuses();
  const { blood_group = 'O-', component_type = 'Packed RBC' } = req.query;
  const compatibleDonorGroups = getCompatibleDonorGroups(blood_group, component_type);
  const canDonateRbcTo = getRecipientsForDonor(blood_group);

  const placeholders = compatibleDonorGroups.map(() => '?').join(', ');
  const availableUnits = queryAll(
    `SELECT * FROM blood_inventory
     WHERE status = 'Available' AND component_type = ? AND blood_group IN (${placeholders})
     ORDER BY CASE WHEN blood_group = ? THEN 0 ELSE 1 END, expires_at ASC`,
    [component_type, ...compatibleDonorGroups, blood_group]
  );

  const matchingDonors = queryAll(
    `SELECT * FROM donors
     WHERE blood_group IN (${placeholders})
     ORDER BY
       CASE eligibility_status WHEN 'Eligible' THEN 1 WHEN 'Cooldown' THEN 2 ELSE 3 END,
       CASE WHEN blood_group = ? THEN 0 ELSE 1 END,
       total_donations DESC`,
    [...compatibleDonorGroups, blood_group]
  );

  res.json({
    recipientGroup: blood_group,
    componentType: component_type,
    compatibleDonorGroups,
    canDonateRbcTo,
    availableUnits,
    matchingDonors,
  });
});

app.get('/api/activity', (req, res) => {
  const logs = queryAll(`SELECT * FROM activity_logs ORDER BY created_at DESC, id DESC LIMIT 100`);
  res.json(logs);
});

const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Blood Bank API running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize SQLite database:', err);
    process.exit(1);
  });

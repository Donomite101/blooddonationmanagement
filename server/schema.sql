PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS clinic_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  facility_name TEXT NOT NULL DEFAULT 'Blood Bank Operations',
  coordinator_name TEXT NOT NULL DEFAULT 'On-Duty Coordinator',
  critical_threshold INTEGER NOT NULL DEFAULT 1,
  low_threshold INTEGER NOT NULL DEFAULT 3,
  cooldown_days INTEGER NOT NULL DEFAULT 56,
  expiring_alert_days INTEGER NOT NULL DEFAULT 7,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS donors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  donor_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  blood_group TEXT NOT NULL CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  contact_number TEXT NOT NULL,
  email TEXT DEFAULT '',
  age INTEGER NOT NULL CHECK (age >= 18 AND age <= 65),
  gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  weight_kg REAL DEFAULT 65,
  city TEXT NOT NULL,
  address TEXT DEFAULT '',
  last_donation_date TEXT DEFAULT NULL,
  eligibility_status TEXT NOT NULL DEFAULT 'Eligible' CHECK (eligibility_status IN ('Eligible', 'Cooldown', 'Deferred')),
  total_donations INTEGER NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS blood_inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit_code TEXT NOT NULL UNIQUE,
  blood_group TEXT NOT NULL CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  component_type TEXT NOT NULL CHECK (component_type IN ('Whole Blood', 'Packed RBC', 'Platelets', 'Fresh Frozen Plasma')),
  volume_ml INTEGER NOT NULL DEFAULT 450,
  donor_id INTEGER REFERENCES donors(id) ON DELETE SET NULL,
  donor_name TEXT NOT NULL DEFAULT '',
  collected_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  storage_location TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'Reserved', 'Issued', 'Quarantine', 'Expired')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS donation_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  record_code TEXT NOT NULL UNIQUE,
  donor_id INTEGER NOT NULL REFERENCES donors(id) ON DELETE CASCADE,
  unit_id INTEGER REFERENCES blood_inventory(id) ON DELETE SET NULL,
  blood_group TEXT NOT NULL,
  component_type TEXT NOT NULL,
  volume_ml INTEGER NOT NULL DEFAULT 450,
  hemoglobin_g_dl REAL DEFAULT 13.8,
  blood_pressure TEXT DEFAULT '120/80',
  collected_by TEXT NOT NULL,
  donation_date TEXT NOT NULL,
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS blood_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_code TEXT NOT NULL UNIQUE,
  patient_name TEXT NOT NULL,
  hospital_name TEXT NOT NULL,
  department TEXT DEFAULT '',
  blood_group TEXT NOT NULL CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  component_type TEXT NOT NULL CHECK (component_type IN ('Whole Blood', 'Packed RBC', 'Platelets', 'Fresh Frozen Plasma')),
  units_requested INTEGER NOT NULL CHECK (units_requested > 0),
  units_fulfilled INTEGER NOT NULL DEFAULT 0,
  urgency TEXT NOT NULL DEFAULT 'Routine' CHECK (urgency IN ('Routine', 'Urgent', 'Critical')),
  contact_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Partially Fulfilled', 'Fulfilled', 'Cancelled')),
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_code TEXT DEFAULT '',
  summary TEXT NOT NULL,
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_donors_blood_group ON donors(blood_group);
CREATE INDEX IF NOT EXISTS idx_donors_eligibility ON donors(eligibility_status);
CREATE INDEX IF NOT EXISTS idx_inventory_group_status ON blood_inventory(blood_group, status);
CREATE INDEX IF NOT EXISTS idx_inventory_expires ON blood_inventory(expires_at);
CREATE INDEX IF NOT EXISTS idx_requests_status ON blood_requests(status, urgency);

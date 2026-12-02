// Clinical ABO/Rh compatibility helpers for Red Cell / Whole Blood and Plasma

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

// Donors who can donate RBC/Whole Blood TO a recipient of key blood_group
const RBC_COMPATIBLE_DONORS = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
};

// Donors who can donate Plasma (FFP) TO a recipient of key blood_group
const PLASMA_COMPATIBLE_DONORS = {
  'AB+': ['AB+', 'AB-'],
  'AB-': ['AB+', 'AB-'],
  'A+': ['A+', 'A-', 'AB+', 'AB-'],
  'A-': ['A+', 'A-', 'AB+', 'AB-'],
  'B+': ['B+', 'B-', 'AB+', 'AB-'],
  'B-': ['B+', 'B-', 'AB+', 'AB-'],
  'O+': ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'],
  'O-': ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'],
};

const COMPONENT_SHELF_LIFE_DAYS = {
  'Whole Blood': 35,
  'Packed RBC': 42,
  'Platelets': 5,
  'Fresh Frozen Plasma': 365,
};

const STORAGE_LOCATIONS = {
  'Whole Blood': 'Vault A · Rack 1 (2–6 °C)',
  'Packed RBC': 'Vault A · Rack 2 (2–6 °C)',
  'Platelets': 'Agitator B · Shelf 1 (20–24 °C)',
  'Fresh Frozen Plasma': 'Freezer C · Bay 3 (-30 °C)',
};

function getCompatibleDonorGroups(recipientGroup, componentType = 'Packed RBC') {
  if (componentType === 'Fresh Frozen Plasma') {
    return PLASMA_COMPATIBLE_DONORS[recipientGroup] || [recipientGroup];
  }
  return RBC_COMPATIBLE_DONORS[recipientGroup] || [recipientGroup];
}

function getRecipientsForDonor(donorGroup) {
  return BLOOD_GROUPS.filter((recipient) =>
    RBC_COMPATIBLE_DONORS[recipient].includes(donorGroup)
  );
}

module.exports = {
  BLOOD_GROUPS,
  RBC_COMPATIBLE_DONORS,
  PLASMA_COMPATIBLE_DONORS,
  COMPONENT_SHELF_LIFE_DAYS,
  STORAGE_LOCATIONS,
  getCompatibleDonorGroups,
  getRecipientsForDonor,
};

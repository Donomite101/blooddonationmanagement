export const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export const COMPONENT_TYPES = [
  'Whole Blood',
  'Packed RBC',
  'Platelets',
  'Fresh Frozen Plasma',
];

export const ELIGIBILITY_OPTIONS = ['Eligible', 'Cooldown', 'Deferred'];

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function formatDate(dateStr) {
  if (!dateStr) return 'Never';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function getEligibilityPillClass(status) {
  if (status === 'Eligible') return 'pill pill-green';
  if (status === 'Cooldown') return 'pill pill-amber';
  return 'pill pill-red';
}

export function getInventoryStatusPillClass(status) {
  if (status === 'Available') return 'pill pill-green';
  if (status === 'Reserved') return 'pill pill-blue';
  if (status === 'Quarantine') return 'pill pill-amber';
  if (status === 'Issued') return 'pill pill-neutral';
  return 'pill pill-red';
}

export function getUrgencyPillClass(urgency) {
  if (urgency === 'Critical') return 'pill pill-red';
  if (urgency === 'Urgent') return 'pill pill-amber';
  return 'pill pill-blue';
}

export function getRequestStatusPillClass(status) {
  if (status === 'Fulfilled') return 'pill pill-green';
  if (status === 'Approved' || status === 'Partially Fulfilled') return 'pill pill-blue';
  if (status === 'Pending') return 'pill pill-amber';
  return 'pill pill-neutral';
}

export function exportToCsv(filename, rows) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),
  getDashboard: () => request('/dashboard'),

  // Settings
  getSettings: () => request('/settings'),
  updateSettings: (payload) => request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  // Donors
  getDonors: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/donors${qs ? `?${qs}` : ''}`);
  },
  getDonorDetail: (id) => request(`/donors/${id}`),
  createDonor: (payload) => request('/donors', { method: 'POST', body: JSON.stringify(payload) }),
  updateDonor: (id, payload) => request(`/donors/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteDonor: (id) => request(`/donors/${id}`, { method: 'DELETE' }),
  recordDonation: (id, payload) => request(`/donors/${id}/donate`, { method: 'POST', body: JSON.stringify(payload) }),

  // Inventory
  getInventory: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/inventory${qs ? `?${qs}` : ''}`);
  },
  addInventoryUnit: (payload) => request('/inventory', { method: 'POST', body: JSON.stringify(payload) }),
  updateInventoryStatus: (id, status) =>
    request(`/inventory/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteInventoryUnit: (id) => request(`/inventory/${id}`, { method: 'DELETE' }),

  // Requests
  getRequests: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/requests${qs ? `?${qs}` : ''}`);
  },
  createRequest: (payload) => request('/requests', { method: 'POST', body: JSON.stringify(payload) }),
  fulfillRequest: (id, allowCompatible = true) =>
    request(`/requests/${id}/fulfill`, { method: 'POST', body: JSON.stringify({ allowCompatible }) }),
  updateRequestStatus: (id, status) =>
    request(`/requests/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteRequest: (id) => request(`/requests/${id}`, { method: 'DELETE' }),

  // Compatibility & Audit
  getCompatibility: (bloodGroup, componentType = 'Packed RBC') =>
    request(`/compatibility?${new URLSearchParams({ blood_group: bloodGroup, component_type: componentType })}`),
  getActivity: () => request('/activity'),
};

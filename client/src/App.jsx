import React, { useCallback, useEffect, useState } from 'react';
import {
  Drop,
  Element4,
  People,
  BoxTick,
  ClipboardText,
  ArrowSwapHorizontal,
  DocumentText,
  Refresh2,
  HambergerMenu,
  TickCircle,
  InfoCircle,
  Setting2,
} from 'iconsax-react';
import { api } from './api';
import OverviewView from './components/OverviewView';
import DonorsView from './components/DonorsView';
import InventoryView from './components/InventoryView';
import RequestsView from './components/RequestsView';
import CompatibilityView from './components/CompatibilityView';
import ActivityView from './components/ActivityView';
import {
  AddUnitModal,
  CreateRequestModal,
  DonorFormModal,
  DonorHistoryModal,
  RecordDonationModal,
  SettingsModal,
} from './components/Modals';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', subtitle: 'Live telemetry & blood bank stock levels', icon: Element4 },
  { id: 'donors', label: 'Donors Directory', subtitle: 'Donor details, blood groups, contact numbers & donations', icon: People },
  { id: 'inventory', label: 'Blood Availability', subtitle: 'Cold-storage bag inventory, components & expiration', icon: BoxTick },
  { id: 'requests', label: 'Hospital Requests', subtitle: 'Triage clinical demand and dispatch compatible units', icon: ClipboardText },
  { id: 'compatibility', label: 'Compatibility Finder', subtitle: 'ABO/Rh crossmatch matrix and eligible donor outreach', icon: ArrowSwapHorizontal },
  { id: 'activity', label: 'Audit Log', subtitle: 'Chronological SQLite transaction ledger', icon: DocumentText },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboard, setDashboard] = useState(null);
  const [donors, setDonors] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [requests, setRequests] = useState([]);
  const [activity, setActivity] = useState([]);
  const [dbOnline, setDbOnline] = useState(true);
  const [loading, setLoading] = useState(true);

  const [donorFilters, setDonorFilters] = useState({ q: '', blood_group: 'ALL', eligibility: 'ALL' });
  const [inventoryFilters, setInventoryFilters] = useState({ q: '', blood_group: 'ALL', component_type: 'ALL', status: 'ALL' });
  const [requestFilters, setRequestFilters] = useState({ q: '', urgency: 'ALL', status: 'ALL' });
  const [compatGroup, setCompatGroup] = useState('O-');

  // Modals
  const [donorModalOpen, setDonorModalOpen] = useState(false);
  const [editingDonor, setEditingDonor] = useState(null);
  const [donatingDonor, setDonatingDonor] = useState(null);
  const [historyDonorId, setHistoryDonorId] = useState(null);
  const [addUnitOpen, setAddUnitOpen] = useState(false);
  const [createRequestOpen, setCreateRequestOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshDashboardAndActivity = useCallback(async () => {
    const [dashData, actData] = await Promise.all([api.getDashboard(), api.getActivity()]);
    setDashboard(dashData);
    setActivity(actData);
    setDbOnline(Boolean(dashData?.db?.connected));
  }, []);

  const loadDonors = useCallback(async () => {
    const data = await api.getDonors(donorFilters);
    setDonors(data);
  }, [donorFilters]);

  const loadInventory = useCallback(async () => {
    const data = await api.getInventory(inventoryFilters);
    setInventory(data);
  }, [inventoryFilters]);

  const loadRequests = useCallback(async () => {
    const data = await api.getRequests(requestFilters);
    setRequests(data);
  }, [requestFilters]);

  const refreshAll = useCallback(async () => {
    try {
      await Promise.all([
        refreshDashboardAndActivity(),
        loadDonors(),
        loadInventory(),
        loadRequests(),
      ]);
      setDbOnline(true);
    } catch (err) {
      setDbOnline(false);
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [refreshDashboardAndActivity, loadDonors, loadInventory, loadRequests, notify]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleSelectBloodGroupFromOverview = (group) => {
    setCompatGroup(group);
    setActiveTab('compatibility');
  };

  const handleDeleteDonor = async (donor) => {
    if (!window.confirm(`Remove donor ${donor.full_name} (${donor.donor_code})?`)) return;
    try {
      await api.deleteDonor(donor.id);
      notify(`Removed donor ${donor.full_name}`);
      refreshAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleInventoryStatus = async (unitId, status) => {
    try {
      await api.updateInventoryStatus(unitId, status);
      notify(`Updated unit status to ${status}`);
      refreshAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteUnit = async (unit) => {
    if (!window.confirm(`Delete unit ${unit.unit_code} (${unit.blood_group}) from inventory?`)) return;
    try {
      await api.deleteInventoryUnit(unit.id);
      notify(`Deleted unit ${unit.unit_code}`);
      refreshAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleFulfillRequest = async (requestId) => {
    try {
      const res = await api.fulfillRequest(requestId, true);
      const codes = res.dispatchedUnits.map((u) => u.unit_code).join(', ');
      notify(`Dispatched ${res.dispatchedUnits.length} unit(s) [${codes}] for ${res.request.request_code}`);
      refreshAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleRequestStatus = async (requestId, status) => {
    try {
      await api.updateRequestStatus(requestId, status);
      notify(`Updated request status to ${status}`);
      refreshAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteRequest = async (reqItem) => {
    if (!window.confirm(`Delete blood request ${reqItem.request_code} (${reqItem.hospital_name})?`)) return;
    try {
      await api.deleteRequest(reqItem.id);
      notify(`Deleted request ${reqItem.request_code}`);
      refreshAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const openRequestsCount = dashboard?.kpis?.pendingRequests || 0;
  const criticalCount = dashboard?.kpis?.criticalRequests || 0;
  const settings = dashboard?.settings;

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="brand-header">
          <div className="brand-mark">
            <Drop size={20} color="#ffffff" variant="Bold" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="brand-title" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {settings?.facility_name || 'Blood Bank'}
            </div>
            <div className="brand-subtitle" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {settings?.coordinator_name || 'Loading...'}
            </div>
          </div>
        </div>

        <div className="nav-section-label">Clinical Workspace</div>
        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
              >
                <span className="nav-item-left">
                  <Icon size={17} color="currentColor" variant={isActive ? 'Bold' : 'Linear'} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'requests' && openRequestsCount > 0 && (
                  <span className={`nav-badge ${criticalCount > 0 ? 'critical' : ''}`}>
                    {openRequestsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="main-content">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-menu-btn"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              <HambergerMenu size={16} color="currentColor" />
            </button>
            <div className="topbar-title-group">
              <h1>{currentNav.label}</h1>
              <p>{currentNav.subtitle}</p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSettingsOpen(true)}
              title="Configure facility, coordinator & stock thresholds"
            >
              <Setting2 size={15} color="currentColor" /> Settings
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={refreshAll}
              title="Sync with SQLite database"
            >
              <Refresh2 size={15} color="currentColor" /> Sync
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingDonor(null);
                setDonorModalOpen(true);
              }}
            >
              + New Donor
            </button>
          </div>
        </header>

        <main className="page-container">
          {activeTab === 'overview' && (
            <OverviewView
              dashboard={dashboard}
              loading={loading}
              onNavigate={setActiveTab}
              onSelectBloodGroup={handleSelectBloodGroupFromOverview}
              onFulfillRequest={handleFulfillRequest}
              onOpenNewDonor={() => {
                setEditingDonor(null);
                setDonorModalOpen(true);
              }}
              onOpenAddUnit={() => setAddUnitOpen(true)}
              onOpenNewRequest={() => setCreateRequestOpen(true)}
            />
          )}

          {activeTab === 'donors' && (
            <DonorsView
              donors={donors}
              filters={donorFilters}
              setFilters={setDonorFilters}
              onAddDonor={() => {
                setEditingDonor(null);
                setDonorModalOpen(true);
              }}
              onEditDonor={(donor) => {
                setEditingDonor(donor);
                setDonorModalOpen(true);
              }}
              onDeleteDonor={handleDeleteDonor}
              onRecordDonation={(donor) => setDonatingDonor(donor)}
              onViewHistory={(id) => setHistoryDonorId(id)}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryView
              inventory={inventory}
              filters={inventoryFilters}
              setFilters={setInventoryFilters}
              onAddUnit={() => setAddUnitOpen(true)}
              onChangeStatus={handleInventoryStatus}
              onDeleteUnit={handleDeleteUnit}
            />
          )}

          {activeTab === 'requests' && (
            <RequestsView
              requests={requests}
              filters={requestFilters}
              setFilters={setRequestFilters}
              onNewRequest={() => setCreateRequestOpen(true)}
              onFulfillRequest={handleFulfillRequest}
              onUpdateStatus={handleRequestStatus}
              onDeleteRequest={handleDeleteRequest}
            />
          )}

          {activeTab === 'compatibility' && (
            <CompatibilityView
              selectedGroup={compatGroup}
              setSelectedGroup={setCompatGroup}
              onRecordDonation={(donor) => setDonatingDonor(donor)}
            />
          )}

          {activeTab === 'activity' && <ActivityView logs={activity} />}
        </main>
      </div>

      {/* Modals */}
      <DonorFormModal
        open={donorModalOpen}
        donor={editingDonor}
        onClose={() => setDonorModalOpen(false)}
        onSaved={refreshAll}
        notify={notify}
      />

      <RecordDonationModal
        donor={donatingDonor}
        coordinatorName={settings?.coordinator_name}
        onClose={() => setDonatingDonor(null)}
        onSaved={refreshAll}
        notify={notify}
      />

      <DonorHistoryModal
        donorId={historyDonorId}
        onClose={() => setHistoryDonorId(null)}
      />

      <AddUnitModal
        open={addUnitOpen}
        onClose={() => setAddUnitOpen(false)}
        onSaved={refreshAll}
        notify={notify}
      />

      <CreateRequestModal
        open={createRequestOpen}
        onClose={() => setCreateRequestOpen(false)}
        onSaved={refreshAll}
        notify={notify}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSaved={refreshAll}
        notify={notify}
      />

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type === 'error' ? 'error' : ''}`}>
            {t.type === 'error' ? (
              <InfoCircle size={17} color="#ffffff" variant="Bold" />
            ) : (
              <TickCircle size={17} color="#34C759" variant="Bold" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

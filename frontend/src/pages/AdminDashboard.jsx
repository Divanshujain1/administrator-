import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { StatsCard } from '../components/StatsCard';
import { StarRating } from '../components/StarRating';
import { AddStoreModal } from '../components/AddStoreModal';
import { AddUserModal } from '../components/AddUserModal';
import { UserDetailsModal } from '../components/UserDetailsModal';
import { useToast } from '../components/Toast';
import {
  Users,
  Store,
  Star,
  Search,
  Plus,
  ArrowUpDown,
  Download,
  Filter,
  ShieldCheck,
  Eye
} from 'lucide-react';

export const AdminDashboard = () => {
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('stores');
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [stores, setStores] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [storeSearch, setStoreSearch] = useState('');
  const [storeSortField, setStoreSortField] = useState('name');
  const [storeSortOrder, setStoreSortOrder] = useState('asc');

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userSortField, setUserSortField] = useState('name');
  const [userSortOrder, setUserSortOrder] = useState('asc');

  const [isAddStoreOpen, setIsAddStoreOpen] = useState(false);
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [isUserDetailsOpen, setIsUserDetailsOpen] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsData, storesData, usersData] = await Promise.all([
        api.getAdminStats(),
        api.getStores(),
        api.getUsers()
      ]);
      setStats(statsData || { totalUsers: 0, totalStores: 0, totalRatings: 0 });
      setStores(storesData?.stores || storesData || []);
      setUsers(usersData?.users || usersData || []);
    } catch {
      addToast('Failed to refresh data from server', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleStoreSort = (field) => {
    if (storeSortField === field) {
      setStoreSortOrder(storeSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setStoreSortField(field);
      setStoreSortOrder('asc');
    }
  };

  const handleUserSort = (field) => {
    if (userSortField === field) {
      setUserSortOrder(userSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setUserSortField(field);
      setUserSortOrder('asc');
    }
  };

  const filteredStores = useMemo(() => {
    const q = storeSearch.toLowerCase();
    const result = stores.filter((s) => {
      const nameMatch = s.name?.toLowerCase().includes(q);
      const emailMatch = s.email?.toLowerCase().includes(q);
      const addressMatch = s.address?.toLowerCase().includes(q);
      return nameMatch || emailMatch || addressMatch;
    });

    result.sort((a, b) => {
      let valA = a[storeSortField] ?? '';
      let valB = b[storeSortField] ?? '';

      if (storeSortField === 'avgRating') {
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
      } else {
        valA = String(valA).toLowerCase();
        valB = String(valB).toLowerCase();
      }

      if (valA < valB) return storeSortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return storeSortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [stores, storeSearch, storeSortField, storeSortOrder]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.toLowerCase();
    const result = users.filter((u) => {
      const nameMatch = u.name?.toLowerCase().includes(q);
      const emailMatch = u.email?.toLowerCase().includes(q);
      const addressMatch = u.address?.toLowerCase().includes(q);
      const roleMatch = userRoleFilter === 'ALL' || u.role === userRoleFilter;
      return (nameMatch || emailMatch || addressMatch) && roleMatch;
    });

    result.sort((a, b) => {
      let valA = a[userSortField] ?? '';
      let valB = b[userSortField] ?? '';

      valA = String(valA).toLowerCase();
      valB = String(valB).toLowerCase();

      if (valA < valB) return userSortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return userSortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [users, userSearch, userRoleFilter, userSortField, userSortOrder]);

  const exportStoresCSV = () => {
    const headers = ['ID', 'Name', 'Email', 'Address', 'Average Rating', 'Total Ratings'];
    const rows = filteredStores.map((s) => [
      s.id,
      `"${s.name.replace(/"/g, '""')}"`,
      s.email,
      `"${s.address.replace(/"/g, '""')}"`,
      s.avgRating || 0,
      s.totalRatings || 0
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'stores_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportUsersCSV = () => {
    const headers = ['ID', 'Name', 'Email', 'Address', 'Role', 'Store Name', 'Store Rating'];
    const rows = filteredUsers.map((u) => [
      u.id,
      `"${u.name.replace(/"/g, '""')}"`,
      u.email,
      `"${u.address.replace(/"/g, '""')}"`,
      u.role,
      u.store ? `"${u.store.name.replace(/"/g, '""')}"` : '',
      u.store?.avgRating || ''
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'users_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCreateStore = async (storePayload) => {
    await api.createStore(storePayload);
    fetchData();
  };

  const handleCreateUser = async (userPayload) => {
    await api.createUser(userPayload);
    fetchData();
  };

  const openUserDetails = (user) => {
    setSelectedUser(user);
    setIsUserDetailsOpen(true);
  };

  const storeOwners = useMemo(() => {
    return users.filter((u) => u.role === 'STORE_OWNER');
  }, [users]);

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">System Administrator</h1>
          <p className="page-subtitle">
            Platform metrics, user directories, and store administration
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => setIsAddStoreOpen(true)}
            className="btn btn-primary btn-sm"
          >
            <Plus size={16} /> Add Store
          </button>
          <button
            onClick={() => setIsAddUserOpen(true)}
            className="btn btn-secondary btn-sm"
          >
            <Plus size={16} /> Add User
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <StatsCard
          title="Total Registered Users"
          value={stats.totalUsers}
          icon={Users}
          color="blue"
          subtitle="All platform roles"
        />
        <StatsCard
          title="Total Stores"
          value={stats.totalStores}
          icon={Store}
          color="cyan"
          subtitle="Registered outlets"
        />
        <StatsCard
          title="Submitted Ratings"
          value={stats.totalRatings}
          icon={Star}
          color="amber"
          subtitle="Customer evaluations"
        />
      </div>

      <div className="tabs-header">
        <button
          className={`tab-btn ${activeTab === 'stores' ? 'active' : ''}`}
          onClick={() => setActiveTab('stores')}
        >
          Stores Directory ({stores.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Users Management ({users.length})
        </button>
      </div>

      {activeTab === 'stores' && (
        <div>
          <div className="toolbar">
            <div className="search-box">
              <Search className="search-icon" size={18} />
              <input
                type="text"
                className="input-field"
                placeholder="Search stores by Name, Email, or Address..."
                value={storeSearch}
                onChange={(e) => setStoreSearch(e.target.value)}
              />
            </div>

            <button onClick={exportStoresCSV} className="btn btn-outline btn-sm">
              <Download size={15} /> Export CSV
            </button>
          </div>

          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th className="sortable" onClick={() => handleStoreSort('name')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Store Name <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th className="sortable" onClick={() => handleStoreSort('email')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Email <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th className="sortable" onClick={() => handleStoreSort('address')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Address <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th className="sortable" onClick={() => handleStoreSort('avgRating')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Overall Rating <ArrowUpDown size={13} />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredStores.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      No stores found matching your criteria
                    </td>
                  </tr>
                ) : (
                  filteredStores.map((store) => (
                    <tr key={store.id}>
                      <td style={{ fontWeight: 600, color: '#f3f4f6' }}>{store.name}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{store.email}</td>
                      <td style={{ color: 'var(--text-secondary)', maxWidth: 320 }}>
                        {store.address}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <StarRating rating={store.avgRating || 0} size={15} showLabel={true} />
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            ({store.totalRatings || 0})
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div>
          <div className="toolbar">
            <div className="search-box">
              <Search className="search-icon" size={18} />
              <input
                type="text"
                className="input-field"
                placeholder="Search users by Name, Email, or Address..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Filter size={16} color="var(--text-muted)" />
              <select
                className="custom-select"
                style={{ width: 'auto', padding: '0.65rem 1rem' }}
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
              >
                <option value="ALL">All Roles</option>
                <option value="USER">Normal Users</option>
                <option value="STORE_OWNER">Store Owners</option>
                <option value="ADMIN">Administrators</option>
              </select>
            </div>

            <button onClick={exportUsersCSV} className="btn btn-outline btn-sm">
              <Download size={15} /> Export CSV
            </button>
          </div>

          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th className="sortable" onClick={() => handleUserSort('name')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Name <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th className="sortable" onClick={() => handleUserSort('email')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Email <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th className="sortable" onClick={() => handleUserSort('address')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Address <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th className="sortable" onClick={() => handleUserSort('role')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Role <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      No users found matching your criteria
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td style={{ fontWeight: 600, color: '#f3f4f6' }}>{user.name}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{user.email}</td>
                      <td style={{ color: 'var(--text-secondary)', maxWidth: 280 }}>
                        {user.address}
                      </td>
                      <td>
                        {user.role === 'ADMIN' && (
                          <span className="role-badge admin">
                            <ShieldCheck size={12} /> Admin
                          </span>
                        )}
                        {user.role === 'STORE_OWNER' && (
                          <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <span className="role-badge owner">
                              <Store size={12} /> Store Owner
                            </span>
                            {user.store && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: '#fbbf24' }}>
                                <Star size={12} fill="#fbbf24" />
                                <span>{user.store.avgRating ? Number(user.store.avgRating).toFixed(1) : 'No ratings'}</span>
                              </div>
                            )}
                          </div>
                        )}
                        {user.role === 'USER' && (
                          <span className="role-badge user">
                            Normal User
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          onClick={() => openUserDetails(user)}
                          className="btn btn-secondary btn-sm"
                          title="View Full User Details"
                        >
                          <Eye size={14} /> Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AddStoreModal
        isOpen={isAddStoreOpen}
        onClose={() => setIsAddStoreOpen(false)}
        onStoreCreated={handleCreateStore}
        owners={storeOwners}
      />

      <AddUserModal
        isOpen={isAddUserOpen}
        onClose={() => setIsAddUserOpen(false)}
        onUserCreated={handleCreateUser}
      />

      <UserDetailsModal
        user={selectedUser}
        isOpen={isUserDetailsOpen}
        onClose={() => setIsUserDetailsOpen(false)}
      />
    </div>
  );
};

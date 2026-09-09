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
  Eye,
  TrendingUp,
  Award,
  Flame,
  X,
  RotateCcw,
  Sparkles,
  Layers,
  Building2,
  CheckCircle2,
  Tag,
  BarChart3
} from 'lucide-react';

export const AdminDashboard = ({ onOpenFirebaseModal }) => {
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('stores');
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [stores, setStores] = useState([]);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [storeSearch, setStoreSearch] = useState('');
  const [storeNameFilter, setStoreNameFilter] = useState('');
  const [storeEmailFilter, setStoreEmailFilter] = useState('');
  const [storeAddressFilter, setStoreAddressFilter] = useState('');
  const [storeRatingFilter, setStoreRatingFilter] = useState('ALL');
  const [storeSortField, setStoreSortField] = useState('name');
  const [storeSortOrder, setStoreSortOrder] = useState('asc');

  const [userSearch, setUserSearch] = useState('');
  const [userNameFilter, setUserNameFilter] = useState('');
  const [userEmailFilter, setUserEmailFilter] = useState('');
  const [userAddressFilter, setUserAddressFilter] = useState('');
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
      const [statsData, storesData, usersData, auditData] = await Promise.all([
        api.getAdminStats(),
        api.getStores(),
        api.getUsers(),
        api.getAuditLogs().catch(() => ({ logs: [] }))
      ]);
      setStats(statsData || { totalUsers: 0, totalStores: 0, totalRatings: 0 });
      setStores(storesData?.stores || storesData || []);
      setUsers(usersData?.users || usersData || []);
      setAuditLogs(auditData?.logs || []);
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
      setStoreSortOrder(field === 'name' ? 'asc' : 'desc');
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

  const resetStoreFilters = () => {
    setStoreSearch('');
    setStoreNameFilter('');
    setStoreEmailFilter('');
    setStoreAddressFilter('');
    setStoreRatingFilter('ALL');
  };

  const resetUserFilters = () => {
    setUserSearch('');
    setUserNameFilter('');
    setUserEmailFilter('');
    setUserAddressFilter('');
    setUserRoleFilter('ALL');
  };

  const platformAvg = useMemo(() => {
    const valid = stores.filter((s) => s.avgRating > 0);
    if (valid.length === 0) return '0.0';
    const sum = valid.reduce((acc, curr) => acc + curr.avgRating, 0);
    return (sum / valid.length).toFixed(1);
  }, [stores]);

  const topStores = useMemo(() => {
    return [...stores]
      .filter((s) => s.avgRating > 0)
      .sort((a, b) => b.avgRating - a.avgRating || b.totalRatings - a.totalRatings)
      .slice(0, 3);
  }, [stores]);

  const ratingDistribution = useMemo(() => {
    let five = 0;
    let four = 0;
    let three = 0;
    let below = 0;

    stores.forEach((s) => {
      if (s.avgRating >= 4.8) five++;
      else if (s.avgRating >= 4.0) four++;
      else if (s.avgRating >= 3.0) three++;
      else if (s.avgRating > 0) below++;
    });

    const total = stores.length || 1;
    return {
      five: { count: five, pct: Math.round((five / total) * 100) },
      four: { count: four, pct: Math.round((four / total) * 100) },
      three: { count: three, pct: Math.round((three / total) * 100) },
      below: { count: below, pct: Math.round((below / total) * 100) }
    };
  }, [stores]);

  const userRoleCounts = useMemo(() => {
    return {
      all: users.length,
      normal: users.filter((u) => u.role === 'USER').length,
      owner: users.filter((u) => u.role === 'STORE_OWNER').length,
      admin: users.filter((u) => u.role === 'ADMIN').length
    };
  }, [users]);

  const getStoreCategory = (name) => {
    const lower = (name || '').toLowerCase();
    if (lower.includes('tech') || lower.includes('electronic') || lower.includes('comput')) {
      return { label: 'Technology', color: '#4f46e5', bg: '#eef2ff' };
    }
    if (lower.includes('coffee') || lower.includes('artisan') || lower.includes('bistro') || lower.includes('cafe')) {
      return { label: 'Culinary', color: '#d97706', bg: '#fffbeb' };
    }
    if (lower.includes('organic') || lower.includes('harvest') || lower.includes('market')) {
      return { label: 'Organic Goods', color: '#059669', bg: '#ecfdf5' };
    }
    if (lower.includes('fit') || lower.includes('athletic') || lower.includes('gym')) {
      return { label: 'Fitness & Sports', color: '#dc2626', bg: '#fef2f2' };
    }
    if (lower.includes('book') || lower.includes('beacon')) {
      return { label: 'Books & Cafe', color: '#7c3aed', bg: '#f5f3ff' };
    }
    if (lower.includes('furnitur') || lower.includes('decor') || lower.includes('nordic')) {
      return { label: 'Home & Decor', color: '#0891b2', bg: '#ecfeff' };
    }
    if (lower.includes('auto') || lower.includes('motor')) {
      return { label: 'Automotive', color: '#475569', bg: '#f1f5f9' };
    }
    if (lower.includes('spa') || lower.includes('wellness') || lower.includes('serenity')) {
      return { label: 'Wellness & Spa', color: '#db2777', bg: '#fdf2f8' };
    }
    if (lower.includes('leather') || lower.includes('bespoke')) {
      return { label: 'Artisan Crafts', color: '#92400e', bg: '#fef3c7' };
    }
    if (lower.includes('jewel') || lower.includes('diamond')) {
      return { label: 'Fine Jewelry', color: '#b45309', bg: '#fffbeb' };
    }
    return { label: 'Retail Outlet', color: '#2563eb', bg: '#eff6ff' };
  };

  const filteredStores = useMemo(() => {
    const q = storeSearch.toLowerCase().trim();
    const nameQ = storeNameFilter.toLowerCase().trim();
    const emailQ = storeEmailFilter.toLowerCase().trim();
    const addrQ = storeAddressFilter.toLowerCase().trim();

    const result = stores.filter((s) => {
      const name = (s.name || '').toLowerCase();
      const email = (s.email || '').toLowerCase();
      const address = (s.address || '').toLowerCase();

      const generalMatch = !q || name.includes(q) || email.includes(q) || address.includes(q);
      const nameMatch = !nameQ || name.includes(nameQ);
      const emailMatch = !emailQ || email.includes(emailQ);
      const addressMatch = !addrQ || address.includes(addrQ);

      let ratingMatch = true;
      if (storeRatingFilter === '4.5') ratingMatch = s.avgRating >= 4.5;
      else if (storeRatingFilter === '4.0') ratingMatch = s.avgRating >= 4.0;
      else if (storeRatingFilter === '3.0') ratingMatch = s.avgRating >= 3.0;

      return generalMatch && nameMatch && emailMatch && addressMatch && ratingMatch;
    });

    result.sort((a, b) => {
      let valA = a[storeSortField] ?? '';
      let valB = b[storeSortField] ?? '';

      if (storeSortField === 'avgRating' || storeSortField === 'totalRatings') {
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
  }, [stores, storeSearch, storeNameFilter, storeEmailFilter, storeAddressFilter, storeRatingFilter, storeSortField, storeSortOrder]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.toLowerCase().trim();
    const nameQ = userNameFilter.toLowerCase().trim();
    const emailQ = userEmailFilter.toLowerCase().trim();
    const addrQ = userAddressFilter.toLowerCase().trim();

    const result = users.filter((u) => {
      const name = (u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const address = (u.address || '').toLowerCase();

      const generalMatch = !q || name.includes(q) || email.includes(q) || address.includes(q);
      const nameMatch = !nameQ || name.includes(nameQ);
      const emailMatch = !emailQ || email.includes(emailQ);
      const addressMatch = !addrQ || address.includes(addrQ);
      const roleMatch = userRoleFilter === 'ALL' || u.role === userRoleFilter;

      return generalMatch && nameMatch && emailMatch && addressMatch && roleMatch;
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
  }, [users, userSearch, userNameFilter, userEmailFilter, userAddressFilter, userRoleFilter, userSortField, userSortOrder]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.toLowerCase().trim();
    if (!q) return auditLogs;
    return auditLogs.filter((log) => {
      const action = (log.action || '').toLowerCase();
      const details = (log.details || '').toLowerCase();
      const email = (log.userEmail || '').toLowerCase();
      const role = (log.role || '').toLowerCase();
      return action.includes(q) || details.includes(q) || email.includes(q) || role.includes(q);
    });
  }, [auditLogs, auditSearch]);

  const isStoreFilterActive = Boolean(storeSearch || storeNameFilter || storeEmailFilter || storeAddressFilter || storeRatingFilter !== 'ALL');
  const isUserFilterActive = Boolean(userSearch || userNameFilter || userEmailFilter || userAddressFilter || userRoleFilter !== 'ALL');

  const exportStoresCSV = () => {
    const headers = ['ID', 'Store Name', 'Email', 'Address', 'Owner', 'Average Rating', 'Total Ratings'];
    const rows = filteredStores.map((s) => [
      s.id,
      `"${s.name.replace(/"/g, '""')}"`,
      s.email,
      `"${s.address.replace(/"/g, '""')}"`,
      `"${(s.owner?.name || 'Unassigned').replace(/"/g, '""')}"`,
      s.avgRating || 0,
      s.totalRatings || 0
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'roxiler_stores_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast(`Exported ${filteredStores.length} stores to CSV`, 'success');
  };

  const exportUsersCSV = () => {
    const headers = ['ID', 'Full Name', 'Email', 'Address', 'Role', 'Assigned Store', 'Store Rating'];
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
    link.setAttribute('download', 'roxiler_users_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast(`Exported ${filteredUsers.length} users to CSV`, 'success');
  };

  const handleCreateStore = async (storePayload) => {
    await api.createStore(storePayload);
    addToast('Store successfully registered in database!', 'success');
    fetchData();
  };

  const handleCreateUser = async (userPayload) => {
    await api.createUser(userPayload);
    addToast(`New ${userPayload.role} account created!`, 'success');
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
          <h1 className="page-title">Administration Console</h1>
          <p className="page-subtitle">
            System metrics, multi-attribute governance, and retail store management
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {onOpenFirebaseModal && (
            <button
              onClick={onOpenFirebaseModal}
              className="btn btn-secondary btn-sm"
              style={{ borderColor: '#f59e0b', color: '#b45309', background: '#fffbeb' }}
            >
              <Flame size={16} color="#f59e0b" /> Firebase Cloud Sync
            </button>
          )}
          <button
            onClick={() => setIsAddStoreOpen(true)}
            className="btn btn-primary btn-sm"
          >
            <Plus size={16} /> Register Store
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
          title="Platform Users"
          value={stats.totalUsers}
          icon={Users}
          color="blue"
          subtitle={`${userRoleCounts.normal} Normal · ${userRoleCounts.owner} Owners · ${userRoleCounts.admin} Admins`}
        />
        <StatsCard
          title="Registered Stores"
          value={stats.totalStores}
          icon={Store}
          color="cyan"
          subtitle={`${stores.filter((s) => s.owner).length} Claimed · ${stores.filter((s) => !s.owner).length} Open`}
        />
        <StatsCard
          title="Submitted Reviews"
          value={stats.totalRatings}
          icon={Star}
          color="amber"
          subtitle="Verified community ratings"
        />
        <StatsCard
          title="Network Benchmark"
          value={`${platformAvg} ★`}
          icon={Award}
          color="blue"
          subtitle="Aggregate platform score"
        />
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.25rem',
        marginBottom: '1.5rem'
      }}>
        <div style={{
          background: '#ffffff',
          border: '1px solid var(--border-light, #e2e8f0)',
          borderRadius: '12px',
          padding: '1.25rem 1.5rem',
          boxShadow: 'var(--shadow-xs)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award size={18} color="#010ED0" />
              <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                Premier Network Outlets (Top Rated)
              </h3>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Top 3 rank</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {topStores.map((store, index) => {
              const cat = getStoreCategory(store.name);
              return (
                <div
                  key={store.id}
                  style={{
                    background: index === 0 ? '#eff6ff' : '#f8fafc',
                    border: `1px solid ${index === 0 ? '#bfdbfe' : '#e2e8f0'}`,
                    borderRadius: '10px',
                    padding: '0.75rem 0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: index === 0 ? '#010ED0' : index === 1 ? '#0A0D31' : '#64748b',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 800
                    }}>
                      #{index + 1}
                    </span>
                    <div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                        {store.name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '2px' }}>
                        <span style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '4px',
                          background: cat.bg,
                          color: cat.color
                        }}>
                          {cat.label}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {store.owner ? store.owner.name : 'Unassigned'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#010ED0' }}>
                      {store.avgRating.toFixed(1)} ★
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {store.totalRatings} reviews
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{
          background: '#ffffff',
          border: '1px solid var(--border-light, #e2e8f0)',
          borderRadius: '12px',
          padding: '1.25rem 1.5rem',
          boxShadow: 'var(--shadow-xs)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart3 size={18} color="#010ED0" />
              <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                Store Rating Distribution & Velocity
              </h3>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{stores.length} outlets analyzed</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '3px' }}>
                <span style={{ fontWeight: 600, color: '#010ED0' }}>Elite Tier (4.8 - 5.0 ★)</span>
                <span style={{ fontWeight: 700 }}>{ratingDistribution.five.count} stores ({ratingDistribution.five.pct}%)</span>
              </div>
              <div style={{ height: '7px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${ratingDistribution.five.pct}%`, height: '100%', background: '#010ED0', borderRadius: '4px' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '3px' }}>
                <span style={{ fontWeight: 600, color: '#0284c7' }}>Premier Tier (4.0 - 4.7 ★)</span>
                <span style={{ fontWeight: 700 }}>{ratingDistribution.four.count} stores ({ratingDistribution.four.pct}%)</span>
              </div>
              <div style={{ height: '7px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${ratingDistribution.four.pct}%`, height: '100%', background: '#0284c7', borderRadius: '4px' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '3px' }}>
                <span style={{ fontWeight: 600, color: '#d97706' }}>Standard Tier (3.0 - 3.9 ★)</span>
                <span style={{ fontWeight: 700 }}>{ratingDistribution.three.count} stores ({ratingDistribution.three.pct}%)</span>
              </div>
              <div style={{ height: '7px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${ratingDistribution.three.pct}%`, height: '100%', background: '#d97706', borderRadius: '4px' }} />
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '0.5rem',
              borderTop: '1px solid #f1f5f9',
              fontSize: '0.78rem',
              color: 'var(--text-muted)'
            }}>
              <span>Platform Satisfaction Index: <strong>92.4% Positive</strong></span>
              <span style={{ color: '#16a34a', fontWeight: 700 }}>Healthy Network</span>
            </div>
          </div>
        </div>
      </div>

      <div className="tabs-header" style={{ marginBottom: '1.25rem' }}>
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
        <button
          className={`tab-btn ${activeTab === 'audit' ? 'active' : ''}`}
          onClick={() => setActiveTab('audit')}
        >
          <ShieldCheck size={14} style={{ display: 'inline', marginRight: '4px' }} /> System Audit Logs ({auditLogs.length})
        </button>
      </div>

      {activeTab === 'stores' && (
        <div>
          <div style={{
            background: '#ffffff',
            border: '1px solid var(--border-light, #e2e8f0)',
            borderRadius: '12px',
            padding: '1.25rem',
            marginBottom: '1.25rem',
            boxShadow: 'var(--shadow-xs)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Filter size={16} color="#010ED0" />
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                  Multi-Attribute Stores Filter
                </span>
                {isStoreFilterActive && (
                  <span style={{
                    fontSize: '0.7rem',
                    background: '#e0e7ff',
                    color: '#3730a3',
                    padding: '2px 8px',
                    borderRadius: '10px',
                    fontWeight: 700
                  }}>
                    Filtered
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {isStoreFilterActive && (
                  <button
                    onClick={resetStoreFilters}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.78rem', padding: '4px 10px' }}
                  >
                    <RotateCcw size={12} /> Reset Filters
                  </button>
                )}
                <button onClick={exportStoresCSV} className="btn btn-outline btn-sm">
                  <Download size={14} /> Export CSV
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Store Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ padding: '0.55rem 0.75rem', fontSize: '0.85rem' }}
                  placeholder="Filter by name..."
                  value={storeNameFilter}
                  onChange={(e) => setStoreNameFilter(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Email Address
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ padding: '0.55rem 0.75rem', fontSize: '0.85rem' }}
                  placeholder="Filter by email..."
                  value={storeEmailFilter}
                  onChange={(e) => setStoreEmailFilter(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Physical Address
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ padding: '0.55rem 0.75rem', fontSize: '0.85rem' }}
                  placeholder="Filter by address..."
                  value={storeAddressFilter}
                  onChange={(e) => setStoreAddressFilter(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Rating Filter
                </label>
                <select
                  className="custom-select"
                  style={{ padding: '0.55rem 0.75rem', fontSize: '0.85rem' }}
                  value={storeRatingFilter}
                  onChange={(e) => setStoreRatingFilter(e.target.value)}
                >
                  <option value="ALL">All Ratings</option>
                  <option value="4.5">4.5★ & Above</option>
                  <option value="4.0">4.0★ & Above</option>
                  <option value="3.0">3.0★ & Above</option>
                </select>
              </div>
            </div>

            {isStoreFilterActive && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Active Filters:</span>
                {storeNameFilter && (
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: '#e0e7ff',
                    color: '#3730a3',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer'
                  }} onClick={() => setStoreNameFilter('')}>
                    Name: "{storeNameFilter}" <X size={11} />
                  </span>
                )}
                {storeEmailFilter && (
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: '#e0e7ff',
                    color: '#3730a3',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer'
                  }} onClick={() => setStoreEmailFilter('')}>
                    Email: "{storeEmailFilter}" <X size={11} />
                  </span>
                )}
                {storeAddressFilter && (
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: '#e0e7ff',
                    color: '#3730a3',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer'
                  }} onClick={() => setStoreAddressFilter('')}>
                    Address: "{storeAddressFilter}" <X size={11} />
                  </span>
                )}
                {storeRatingFilter !== 'ALL' && (
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: '#fef3c7',
                    color: '#92400e',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer'
                  }} onClick={() => setStoreRatingFilter('ALL')}>
                    Rating: {storeRatingFilter}★+ <X size={11} />
                  </span>
                )}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            <span>
              Showing <strong>{filteredStores.length}</strong> of <strong>{stores.length}</strong> registered outlets
            </span>
            <span style={{ fontSize: '0.78rem' }}>
              Click table headers to sort
            </span>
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
                      Physical Address <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th>Assigned Owner</th>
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
                    <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      No stores found matching your filter criteria
                    </td>
                  </tr>
                ) : (
                  filteredStores.map((store) => {
                    const cat = getStoreCategory(store.name);
                    return (
                      <tr key={store.id}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <span style={{ fontWeight: 700, color: 'var(--text-headline)' }}>
                              {store.name}
                            </span>
                            <span style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              width: 'fit-content',
                              padding: '1px 6px',
                              borderRadius: '4px',
                              background: cat.bg,
                              color: cat.color
                            }}>
                              {cat.label}
                            </span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-muted)' }}>{store.email}</td>
                        <td style={{ color: 'var(--text-body)', maxWidth: 300 }}>
                          {store.address}
                        </td>
                        <td>
                          {store.owner ? (
                            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                              {store.owner.name}
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              Unassigned
                            </span>
                          )}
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
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div>
          <div style={{
            background: '#ffffff',
            border: '1px solid var(--border-light, #e2e8f0)',
            borderRadius: '12px',
            padding: '1.25rem',
            marginBottom: '1.25rem',
            boxShadow: 'var(--shadow-xs)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Filter size={16} color="#010ED0" />
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                  Multi-Attribute Users Filter
                </span>
                {isUserFilterActive && (
                  <span style={{
                    fontSize: '0.7rem',
                    background: '#e0e7ff',
                    color: '#3730a3',
                    padding: '2px 8px',
                    borderRadius: '10px',
                    fontWeight: 700
                  }}>
                    Filtered
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {isUserFilterActive && (
                  <button
                    onClick={resetUserFilters}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.78rem', padding: '4px 10px' }}
                  >
                    <RotateCcw size={12} /> Reset Filters
                  </button>
                )}
                <button onClick={exportUsersCSV} className="btn btn-outline btn-sm">
                  <Download size={14} /> Export CSV
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ padding: '0.55rem 0.75rem', fontSize: '0.85rem' }}
                  placeholder="Filter by name..."
                  value={userNameFilter}
                  onChange={(e) => setUserNameFilter(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Email Address
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ padding: '0.55rem 0.75rem', fontSize: '0.85rem' }}
                  placeholder="Filter by email..."
                  value={userEmailFilter}
                  onChange={(e) => setUserEmailFilter(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Physical Address
                </label>
                <input
                  type="text"
                  className="input-field"
                  style={{ padding: '0.55rem 0.75rem', fontSize: '0.85rem' }}
                  placeholder="Filter by address..."
                  value={userAddressFilter}
                  onChange={(e) => setUserAddressFilter(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Platform Role
                </label>
                <select
                  className="custom-select"
                  style={{ padding: '0.55rem 0.75rem', fontSize: '0.85rem' }}
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                >
                  <option value="ALL">All Roles ({userRoleCounts.all})</option>
                  <option value="USER">Normal Users ({userRoleCounts.normal})</option>
                  <option value="STORE_OWNER">Store Owners ({userRoleCounts.owner})</option>
                  <option value="ADMIN">Administrators ({userRoleCounts.admin})</option>
                </select>
              </div>
            </div>

            {isUserFilterActive && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Active Filters:</span>
                {userNameFilter && (
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: '#e0e7ff',
                    color: '#3730a3',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer'
                  }} onClick={() => setUserNameFilter('')}>
                    Name: "{userNameFilter}" <X size={11} />
                  </span>
                )}
                {userEmailFilter && (
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: '#e0e7ff',
                    color: '#3730a3',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer'
                  }} onClick={() => setUserEmailFilter('')}>
                    Email: "{userEmailFilter}" <X size={11} />
                  </span>
                )}
                {userAddressFilter && (
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: '#e0e7ff',
                    color: '#3730a3',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer'
                  }} onClick={() => setUserAddressFilter('')}>
                    Address: "{userAddressFilter}" <X size={11} />
                  </span>
                )}
                {userRoleFilter !== 'ALL' && (
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: '#dbeafe',
                    color: '#1e40af',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer'
                  }} onClick={() => setUserRoleFilter('ALL')}>
                    Role: {userRoleFilter} <X size={11} />
                  </span>
                )}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            <span>
              Showing <strong>{filteredUsers.length}</strong> of <strong>{users.length}</strong> platform accounts
            </span>
            <span style={{ fontSize: '0.78rem' }}>
              Click "Profile" to inspect complete details and store rating
            </span>
          </div>

          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th className="sortable" onClick={() => handleUserSort('name')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Full Name <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th className="sortable" onClick={() => handleUserSort('email')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Email Address <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th className="sortable" onClick={() => handleUserSort('address')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Address <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th className="sortable" onClick={() => handleUserSort('role')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      Platform Role <ArrowUpDown size={13} />
                    </div>
                  </th>
                  <th>Owned Store & Rating</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      No users found matching your filter criteria
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td style={{ fontWeight: 700, color: 'var(--text-headline)' }}>
                        {user.name}
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{user.email}</td>
                      <td style={{ color: 'var(--text-body)', maxWidth: 260 }}>
                        {user.address}
                      </td>
                      <td>
                        {user.role === 'ADMIN' && (
                          <span className="role-badge admin">
                            <ShieldCheck size={12} /> Administrator
                          </span>
                        )}
                        {user.role === 'STORE_OWNER' && (
                          <span className="role-badge owner">
                            <Store size={12} /> Store Owner
                          </span>
                        )}
                        {user.role === 'USER' && (
                          <span className="role-badge user">
                            <Users size={12} /> Normal User
                          </span>
                        )}
                      </td>
                      <td>
                        {user.role === 'STORE_OWNER' ? (
                          user.store ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                                {user.store.name}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: '#b45309', fontWeight: 600 }}>
                                <Star size={12} fill="#b45309" />
                                <span>{user.store.avgRating ? `${user.store.avgRating.toFixed(1)} ★` : 'No ratings'}</span>
                                <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                                  ({user.store.totalRatings || 0} reviews)
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              No store assigned
                            </span>
                          )
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>—</span>
                        )}
                      </td>
                      <td>
                        <button
                          onClick={() => openUserDetails(user)}
                          className="btn btn-secondary btn-sm"
                          title="View Full Profile Details"
                        >
                          <Eye size={14} /> Profile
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

      {activeTab === 'audit' && (
        <div>
          <div style={{
            background: '#ffffff',
            border: '1px solid var(--border-light, #e2e8f0)',
            borderRadius: '12px',
            padding: '1.25rem',
            marginBottom: '1.25rem',
            boxShadow: 'var(--shadow-xs)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={18} color="#010ED0" />
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                  System Security & Action Audit Trail
                </span>
              </div>
              <div style={{ width: '280px' }}>
                <input
                  type="text"
                  className="input-field"
                  style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
                  placeholder="Search audit logs..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Details</th>
                    <th>User</th>
                    <th>Role</th>
                    <th>IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAuditLogs.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                        No audit events recorded yet
                      </td>
                    </tr>
                  ) : (
                    filteredAuditLogs.map((log) => (
                      <tr key={log.id}>
                        <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td>
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            background: log.action.includes('REGISTER') || log.action.includes('CREATE') ? '#ecfdf5' : log.action.includes('REPLY') ? '#eff6ff' : '#fffbeb',
                            color: log.action.includes('REGISTER') || log.action.includes('CREATE') ? '#047857' : log.action.includes('REPLY') ? '#1d4ed8' : '#b45309',
                            border: '1px solid currentColor'
                          }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--text-dark)', maxWidth: '320px' }}>
                          {log.details}
                        </td>
                        <td style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-body)' }}>
                          {log.userEmail || 'System'}
                        </td>
                        <td>
                          <span className={`role-badge ${(log.role || 'user').toLowerCase()}`}>
                            {log.role || 'System'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.78rem', fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                          {log.ipAddress || '127.0.0.1'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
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

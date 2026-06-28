import { useState, useEffect } from 'react';
import api from '../api';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddSection, setShowAddSection] = useState(false);
  const [newSection, setNewSection] = useState({ name: '', location: '', total_slots: 10 });
  const [addingSection, setAddingSection] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = () => {
    api.get('/admin/analytics')
      .then(res => setAnalytics(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  const addSection = async (e) => {
    e.preventDefault();
    if (!newSection.name) return;
    setAddingSection(true);
    try {
      await api.post('/admin/sections', newSection);
      setNewSection({ name: '', location: '', total_slots: 10 });
      setShowAddSection(false);
      fetchAnalytics();
    } catch (err) {
      alert('Failed to add section.');
    } finally {
      setAddingSection(false);
    }
  };

  const deleteSection = async (id) => {
    if (!window.confirm('Are you sure? This will delete all slots and bookings for this section.')) return;
    try {
      await api.delete(`/admin/sections/${id}`);
      fetchAnalytics();
    } catch (err) {
      alert('Failed to delete section.');
    }
  };

  const getLoadLevel = (pct) => {
    return pct >= 70 ? 'high' : pct >= 40 ? 'medium' : '';
  };

  if (loading) {
    return (
      <div className="page container">
        <div className="skeleton skeleton-title"></div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton skeleton-card" style={{ height: 100 }}></div>
          ))}
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="page container">
        <div className="alert alert-error">⚠️ Failed to load analytics. Make sure your database is running.</div>
      </div>
    );
  }

  const { bookings: bookingStats, revenue, sectionLoad, recentBookings, users: userStats } = analytics;

  return (
    <div className="page container">
      <div className="dashboard-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="subtitle">Platform overview and management</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowAddSection(!showAddSection)}
        >
          {showAddSection ? '✕ Cancel' : '+ Add Section'}
        </button>
      </div>

      {/* Add Section Form */}
      {showAddSection && (
        <div className="card" style={{ marginBottom: '1.5rem', animation: 'slideDown 0.3s ease' }}>
          <h3 className="card-title" style={{ marginBottom: '1rem' }}>Add New DTP Section</h3>
          <form onSubmit={addSection} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: '1rem', alignItems: 'end' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Name</label>
              <input
                className="form-input"
                placeholder="DTP Section E"
                value={newSection.name}
                onChange={(e) => setNewSection({ ...newSection, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Location</label>
              <input
                className="form-input"
                placeholder="Building, Room"
                value={newSection.location}
                onChange={(e) => setNewSection({ ...newSection, location: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Slots</label>
              <input
                className="form-input"
                type="number"
                min="1"
                max="50"
                value={newSection.total_slots}
                onChange={(e) => setNewSection({ ...newSection, total_slots: parseInt(e.target.value) })}
                style={{ width: 80 }}
              />
            </div>
            <button type="submit" className="btn btn-success" disabled={addingSection}>
              {addingSection ? '...' : 'Add'}
            </button>
          </form>
        </div>
      )}

      {/* Overview Stats */}
      <div className="stats-grid">
        <div className="card stat-card primary">
          <div className="stat-value">{bookingStats.total_bookings}</div>
          <div className="stat-title">Total Bookings</div>
        </div>
        <div className="card stat-card success">
          <div className="stat-value">₹{parseFloat(revenue.total_revenue).toLocaleString()}</div>
          <div className="stat-title">Revenue</div>
        </div>
        <div className="card stat-card warning">
          <div className="stat-value">{userStats.students}</div>
          <div className="stat-title">Students</div>
        </div>
        <div className="card stat-card danger">
          <div className="stat-value">{bookingStats.pending_bookings}</div>
          <div className="stat-title">Pending Payments</div>
        </div>
      </div>

      {/* Section Load Balancing */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Section Load Balancing</h3>
          <span className="badge badge-available">{sectionLoad.length} sections</span>
        </div>

        <div style={{ display: 'grid', gap: '1.25rem' }}>
          {sectionLoad.map(section => {
            const pct = parseFloat(section.load_percentage) || 0;
            return (
              <div key={section.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ minWidth: 180 }}>
                  <strong>{section.name}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{section.location}</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div className="load-meter">
                    <div className={`load-meter-fill ${getLoadLevel(pct)}`} style={{ width: `${pct}%` }}></div>
                  </div>
                  <div className="load-label">
                    <span>{section.available} available / {section.booked} booked</span>
                    <span>{pct}%</span>
                  </div>
                </div>
                <button
                  className="btn btn-sm btn-danger"
                  onClick={() => deleteSection(section.id)}
                >
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Recent Bookings</h3>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Section</th>
                <th>Date</th>
                <th>Time</th>
                <th>Payment</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map(b => (
                <tr key={b.id}>
                  <td>#{b.id}</td>
                  <td>
                    <strong>{b.student_name}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.student_email}</div>
                  </td>
                  <td>{b.section_name}</td>
                  <td>{new Date(b.date).toLocaleDateString('en-IN')}</td>
                  <td>
                    {b.start_time && b.end_time ? 
                      `${parseInt(b.start_time) % 12 || 12}:${b.start_time.split(':')[1]} ${parseInt(b.start_time) >= 12 ? 'PM' : 'AM'} - ${parseInt(b.end_time) % 12 || 12}:${b.end_time.split(':')[1]} ${parseInt(b.end_time) >= 12 ? 'PM' : 'AM'}`
                      : '-'}
                  </td>
                  <td>
                    <span className={`badge badge-${b.payment_status === 'paid' ? 'paid' : b.payment_status === 'pending' ? 'pending' : 'failed'}`}>
                      {b.payment_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Stats */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Platform Users</h3>
        </div>
        <div className="stats-grid" style={{ marginBottom: 0 }}>
          <div style={{ textAlign: 'center', padding: '1rem' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary-light)' }}>{userStats.total_users}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Total</div>
          </div>
          <div style={{ textAlign: 'center', padding: '1rem' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>{userStats.students}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Students</div>
          </div>
          <div style={{ textAlign: 'center', padding: '1rem' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-amber)' }}>{userStats.staff}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Staff</div>
          </div>
          <div style={{ textAlign: 'center', padding: '1rem' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-red)' }}>{userStats.admins}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Admins</div>
          </div>
        </div>
      </div>
    </div>
  );
}

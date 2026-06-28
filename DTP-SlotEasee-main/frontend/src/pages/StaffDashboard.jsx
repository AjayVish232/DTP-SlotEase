import { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';

export default function StaffDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = () => {
    api.get('/bookings/all')
      .then(res => setBookings(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  const markDone = async (slotId) => {
    try {
      await api.patch(`/bookings/${slotId}/done`);
      fetchBookings();
    } catch (err) {
      alert('Failed to mark slot as done.');
    }
  };

  const formatTime = (t) => {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hr = parseInt(h);
    return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayBookings = bookings.filter(b => b.date && b.date.startsWith(todayStr));
  const upcomingBookings = bookings.filter(b => b.date && b.date > todayStr);

  if (loading) {
    return (
      <div className="page container">
        <div className="skeleton skeleton-title"></div>
        {[1, 2, 3].map(i => (
          <div key={i} className="skeleton skeleton-card" style={{ marginBottom: '1rem', height: 80 }}></div>
        ))}
      </div>
    );
  }

  return (
    <div className="page container">
      <div className="dashboard-header">
        <div>
          <h1>Staff Dashboard</h1>
          <p className="subtitle">Manage bookings and slot status — {user?.name}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="card stat-card primary">
          <div className="stat-value">{bookings.length}</div>
          <div className="stat-title">Total Bookings</div>
        </div>
        <div className="card stat-card warning">
          <div className="stat-value">{todayBookings.length}</div>
          <div className="stat-title">Today's Bookings</div>
        </div>
        <div className="card stat-card success">
          <div className="stat-value">{upcomingBookings.length}</div>
          <div className="stat-title">Upcoming</div>
        </div>
        <div className="card stat-card danger">
          <div className="stat-value">{bookings.filter(b => b.payment_status === 'pending').length}</div>
          <div className="stat-title">Pending Payment</div>
        </div>
      </div>

      {/* Today's Bookings */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Today's Bookings</h3>
          <span className="badge badge-pending">{todayBookings.length} slots</span>
        </div>

        {todayBookings.length === 0 ? (
          <div className="empty-state" style={{ padding: '2rem' }}>
            <div className="empty-icon">📋</div>
            <h3>No Bookings Today</h3>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Section</th>
                  <th>Time</th>
                  <th>Payment</th>
                  <th>Slot Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {todayBookings.map(b => (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.student_name}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{b.student_email}</div>
                    </td>
                    <td>{b.section_name}</td>
                    <td>{formatTime(b.start_time)} - {formatTime(b.end_time)}</td>
                    <td>
                      <span className={`badge badge-${b.payment_status === 'paid' ? 'paid' : 'pending'}`}>
                        <span className="badge-dot"></span>
                        {b.payment_status}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${b.slot_status}`}>
                        {b.slot_status}
                      </span>
                    </td>
                    <td>
                      {b.slot_status === 'booked' && (
                        <button
                          className="btn btn-sm btn-success"
                          onClick={() => markDone(b.slot_id)}
                        >
                          ✓ Mark Done
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* All Bookings */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">All Bookings</h3>
          <span className="badge badge-available">{bookings.length} total</span>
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
              {bookings.slice(0, 50).map(b => (
                <tr key={b.id}>
                  <td>#{b.id}</td>
                  <td>{b.student_name}</td>
                  <td>{b.section_name}</td>
                  <td>{new Date(b.date).toLocaleDateString('en-IN')}</td>
                  <td>{formatTime(b.start_time)} - {formatTime(b.end_time)}</td>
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
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';

export default function StudentDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = () => {
    api.get('/bookings/my')
      .then(res => setBookings(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  const cancelBooking = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    setCancellingId(id);
    try {
      await api.patch(`/bookings/${id}/cancel`);
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  const formatTime = (t) => {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hr = parseInt(h);
    return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
  };

  const upcoming = bookings.filter(b => {
    const slotDate = new Date(b.date);
    return slotDate >= new Date(new Date().toDateString()) && b.payment_status !== 'refunded';
  });

  const past = bookings.filter(b => {
    const slotDate = new Date(b.date);
    return slotDate < new Date(new Date().toDateString()) || b.payment_status === 'refunded';
  });

  if (loading) {
    return (
      <div className="page container">
        <div className="skeleton skeleton-title"></div>
        {[1, 2, 3].map(i => (
          <div key={i} className="skeleton skeleton-card" style={{ marginBottom: '1rem', height: 100 }}></div>
        ))}
      </div>
    );
  }

  return (
    <div className="page container">
      <div className="dashboard-header">
        <div>
          <h1>My Bookings</h1>
          <p className="subtitle">Welcome back, {user?.name}</p>
        </div>
        <Link to="/" className="btn btn-primary">+ Book New Slot</Link>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="card stat-card primary">
          <div className="stat-value">{bookings.length}</div>
          <div className="stat-title">Total Bookings</div>
        </div>
        <div className="card stat-card success">
          <div className="stat-value">{bookings.filter(b => b.payment_status === 'paid').length}</div>
          <div className="stat-title">Paid</div>
        </div>
        <div className="card stat-card warning">
          <div className="stat-value">{bookings.filter(b => b.payment_status === 'pending').length}</div>
          <div className="stat-title">Pending Payment</div>
        </div>
        <div className="card stat-card danger">
          <div className="stat-value">{upcoming.length}</div>
          <div className="stat-title">Upcoming</div>
        </div>
      </div>

      {/* Upcoming Bookings */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Upcoming Bookings</h3>
          <span className="badge badge-available">{upcoming.length} active</span>
        </div>

        {upcoming.length === 0 ? (
          <div className="empty-state" style={{ padding: '2rem' }}>
            <div className="empty-icon">📅</div>
            <h3>No Upcoming Bookings</h3>
            <p>Book a DTP slot to get started!</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Payment</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map(b => (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.section_name}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{b.location}</div>
                    </td>
                    <td>{new Date(b.date).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}</td>
                    <td>{formatTime(b.start_time)} - {formatTime(b.end_time)}</td>
                    <td>
                      <span className={`badge badge-${b.payment_status === 'paid' ? 'paid' : b.payment_status === 'pending' ? 'pending' : 'failed'}`}>
                        <span className="badge-dot"></span>
                        {b.payment_status}
                      </span>
                    </td>
                    <td>
                      {b.payment_status === 'pending' && (
                        <Link to={`/book/${b.slot_id}`} className="btn btn-sm btn-success" style={{ marginRight: '0.5rem' }}>
                          Pay Now
                        </Link>
                      )}
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => cancelBooking(b.id)}
                        disabled={cancellingId === b.id}
                      >
                        {cancellingId === b.id ? '...' : 'Cancel'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Past Bookings */}
      {past.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Booking History</h3>
            <span className="badge badge-unavailable">{past.length} past</span>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Payment</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {past.map(b => (
                  <tr key={b.id}>
                    <td>{b.section_name}</td>
                    <td>{new Date(b.date).toLocaleDateString('en-IN')}</td>
                    <td>{formatTime(b.start_time)} - {formatTime(b.end_time)}</td>
                    <td>
                      <span className={`badge badge-${b.payment_status === 'paid' ? 'paid' : b.payment_status === 'refunded' ? 'pending' : 'failed'}`}>
                        {b.payment_status}
                      </span>
                    </td>
                    <td>₹{b.amount || '50.00'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';

export default function Home() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    api.get('/sections')
      .then(res => setSections(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const getLoadLevel = (section) => {
    const total = parseInt(section.total_current_slots) || 1;
    const booked = parseInt(section.booked_slots) || 0;
    const pct = (booked / total) * 100;
    if (pct >= 70) return 'high';
    if (pct >= 40) return 'medium';
    return '';
  };

  const getLoadPct = (section) => {
    const total = parseInt(section.total_current_slots) || 1;
    const booked = parseInt(section.booked_slots) || 0;
    return Math.round((booked / total) * 100);
  };

  const sectionIcons = ['🖨️', '📄', '🖥️', '📊', '🏢', '📁'];

  if (loading) {
    return (
      <div className="page container">
        <h1 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>DTP Sections</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
          Browse and book slots across campus DTP sections
        </p>
        <div className="sections-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton skeleton-card"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page container">
      <div className="dashboard-header">
        <div>
          <h1 style={{ fontSize: '1.75rem' }}>DTP Sections</h1>
          <p className="subtitle">Browse and book slots across campus DTP sections</p>
        </div>
        {!user && (
          <Link to="/login" className="btn btn-primary">Sign in to Book</Link>
        )}
      </div>

      {sections.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No Sections Available</h3>
          <p>Check back later for available DTP sections.</p>
        </div>
      ) : (
        <div className="sections-grid">
          {sections.map((section, idx) => {
            const loadPct = getLoadPct(section);
            const loadLevel = getLoadLevel(section);
            return (
              <div key={section.id} className="card section-card">
                <div className="section-icon">{sectionIcons[idx % sectionIcons.length]}</div>
                <h3>{section.name}</h3>
                <div className="location">📍 {section.location || 'Campus'}</div>

                <div className="section-stats">
                  <div className="section-stat stat-available">
                    <span className="stat-number">{section.available_slots || 0}</span>
                    <span className="stat-label">Available</span>
                  </div>
                  <div className="section-stat stat-booked">
                    <span className="stat-number">{section.booked_slots || 0}</span>
                    <span className="stat-label">Booked</span>
                  </div>
                  <div className="section-stat stat-total">
                    <span className="stat-number">{section.total_current_slots || 0}</span>
                    <span className="stat-label">Total</span>
                  </div>
                </div>

                <div className="load-meter">
                  <div 
                    className={`load-meter-fill ${loadLevel}`} 
                    style={{ width: `${loadPct}%` }}
                  ></div>
                </div>
                <div className="load-label">
                  <span>Load: {loadPct}%</span>
                  <span className={`badge badge-${loadPct >= 70 ? 'booked' : loadPct >= 40 ? 'pending' : 'available'}`}>
                    <span className="badge-dot pulse"></span>
                    {loadPct >= 70 ? 'Busy' : loadPct >= 40 ? 'Moderate' : 'Available'}
                  </span>
                </div>

                {user && user.role === 'student' && (
                  <Link 
                    to={`/book/${section.id}`} 
                    className="btn btn-primary btn-block"
                    style={{ marginTop: '1rem' }}
                  >
                    Book Slot →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

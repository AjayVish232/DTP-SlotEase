import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path ? 'active' : '';

  return (
    <nav className="navbar">
      <div className="container">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">📋</span>
          DTP SlotEase
        </Link>

        <div className="navbar-links">
          <Link to="/" className={isActive('/')}>Sections</Link>

          {user ? (
            <>
              {user.role === 'student' && (
                <Link to="/dashboard" className={isActive('/dashboard')}>My Bookings</Link>
              )}
              {user.role === 'staff' && (
                <Link to="/staff" className={isActive('/staff')}>Staff Panel</Link>
              )}
              {user.role === 'admin' && (
                <>
                  <Link to="/staff" className={isActive('/staff')}>Bookings</Link>
                  <Link to="/admin" className={isActive('/admin')}>Admin</Link>
                </>
              )}
              <div className="nav-user">
                <div className="nav-user-info">
                  <div className="nav-user-name">{user.name}</div>
                  <div className="nav-user-role">{user.role}</div>
                </div>
                <button className="btn-logout" onClick={logout}>Logout</button>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className={isActive('/login')}>Login</Link>
              <Link to="/register" className={`btn btn-primary btn-sm ${isActive('/register')}`}>Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

import { useEffect, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';

function App() {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('ttm_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('ttm_token') || '');
  const navigate = useNavigate();

  useEffect(() => {
    if (token) {
      localStorage.setItem('ttm_token', token);
    } else {
      localStorage.removeItem('ttm_token');
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('ttm_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('ttm_user');
    }
  }, [user]);

  const handleLogin = (user, token) => {
    setUser(user);
    setToken(token);
    navigate('/dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    setToken('');
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="brand">
          Team Task Manager
        </Link>
        <nav>
          {user ? (
            <>
              <span>{user.name} ({user.role})</span>
              <button className="link-button" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/signup">Signup</Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="/signup" element={<Signup onSignup={handleLogin} />} />
          <Route
            path="/dashboard"
            element={<ProtectedRoute user={user}>
              <Dashboard user={user} token={token} />
            </ProtectedRoute>}
          />
          <Route path="/*" element={<ProtectedRoute user={user}>
            <Dashboard user={user} token={token} />
          </ProtectedRoute>} />
        </Routes>
      </main>
    </div>
  );
}

export default App;

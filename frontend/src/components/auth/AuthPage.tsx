import React, { useState, useEffect } from 'react';
import {
  Activity,
  ArrowLeft,
  LogIn,
  ShieldCheck,
  Sun,
  Moon,
  UserPlus,
  Lock,
} from 'lucide-react';
import { api, AuthResponse } from '../../services/api';
import { User, UserRole } from '../../types';

interface AuthPageProps {
  mode: 'login' | 'register';
  theme: 'dark' | 'light';
  selectedPlan?: string | null;
  sessionMessage?: string | null;
  onToggleTheme: () => void;
  onSwitchMode: (mode: 'login' | 'register') => void;
  onBackHome: () => void;
  onAuthSuccess: (user: User) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  mode,
  theme,
  selectedPlan,
  sessionMessage,
  onToggleTheme,
  onSwitchMode,
  onBackHome,
  onAuthSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('OPERATOR');
  const [department, setDepartment] = useState('Platform Engineering');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (mode === 'register') {
        await api.post('/auth/register/', {
          username,
          email,
          password,
          role,
          department,
        });
      }

      const authData = await api.post<AuthResponse>('/auth/token/', {
        username,
        password,
      });

      localStorage.setItem('opspilot_token', authData.access);
      localStorage.setItem('opspilot_refresh', authData.refresh);

      const user: User = {
        id: authData.user.id,
        username: authData.user.username,
        email: authData.user.email,
        role: authData.user.role,
        isActive: true,
        dateJoined: new Date().toISOString(),
      };

      onAuthSuccess(user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <header className="apple-subnav">
        <div className="apple-subnav-inner">
          <button className="apple-brand" onClick={onBackHome}>
            <Activity size={18} />
            <span>OpsPilot</span>
            <span className="apple-pro-pill">PRO</span>
          </button>

          <div className="apple-nav-actions">
            <button className="apple-ghost-btn" onClick={onToggleTheme}>
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <button className="apple-pill-secondary" onClick={onBackHome}>
              <ArrowLeft size={14} /> Back to Home
            </button>
          </div>
        </div>
      </header>

      <main className="auth-container">
        <div className="auth-card">
          <div className="auth-card-head">
            <div className="auth-logo-mark">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h1>{mode === 'register' ? 'Create OpsPilot Account' : 'Sign In to OpsPilot'}</h1>
              <p>
                {mode === 'register'
                  ? 'Provision your role and launch the infrastructure control plane.'
                  : 'Authenticate with your JWT credentials to access live telemetry & inventory.'}
              </p>
            </div>
          </div>

          {selectedPlan && mode === 'register' && (
            <div className="auth-plan-banner">
              Selected Workspace Tier: <strong>{selectedPlan.toUpperCase()}</strong>
            </div>
          )}

          {sessionMessage && <div className="auth-info-banner">{sessionMessage}</div>}
          {error && <div className="modal-alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="modal-form">
            <div className="form-group">
              <label>Username</label>
              <input
                type="text"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin"
              />
            </div>

            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="engineer@company.io"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>RBAC Role</label>
                    <select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                      <option value="ADMIN">ADMIN (Full Control)</option>
                      <option value="OPERATOR">OPERATOR (Manage &amp; Probe)</option>
                      <option value="VIEWER">VIEWER (Read-Only)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Team / Department</label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="SRE / DevOps"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 8 characters' : '••••••••'}
              />
            </div>

            <button type="submit" className="btn-primary auth-submit-btn" disabled={loading}>
              {loading ? (
                'Authenticating...'
              ) : mode === 'register' ? (
                <>
                  <UserPlus size={15} /> Create Account &amp; Enter Console
                </>
              ) : (
                <>
                  <LogIn size={15} /> Sign In to Control Plane
                </>
              )}
            </button>
          </form>

          <div className="auth-card-footer">
            {mode === 'login' ? (
              <span>
                New to OpsPilot?{' '}
                <button className="btn-link" onClick={() => onSwitchMode('register')}>
                  Create an account
                </button>
              </span>
            ) : (
              <span>
                Already have credentials?{' '}
                <button className="btn-link" onClick={() => onSwitchMode('login')}>
                  Sign in instead
                </button>
              </span>
            )}
            <span className="auth-sec-note">
              <Lock size={11} /> JWT Bearer Auth
            </span>
          </div>
        </div>
      </main>
    </div>
  );
};

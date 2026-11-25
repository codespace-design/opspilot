import React, { useState } from 'react';
import { ShieldCheck, X, LogIn, UserPlus } from 'lucide-react';
import { api, AuthResponse } from '../../services/api';
import { User, UserRole } from '../../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: User) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('OPERATOR');
  const [department, setDepartment] = useState('DevOps');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isRegister) {
        // Register new user
        await api.post('/auth/register/', {
          username,
          email,
          password,
          role,
          department,
        });
      }

      // Obtain JWT token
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
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-title">
            <ShieldCheck size={20} className="modal-icon" />
            <h3>{isRegister ? 'Register OpsPilot Account' : 'Sign In to Control Plane'}</h3>
          </div>
          <button className="btn-close" onClick={onClose}><X size={18} /></button>
        </div>

        {error && <div className="modal-alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Username</label>
            <input 
              type="text" 
              required 
              value={username} 
              onChange={e => setUsername(e.target.value)} 
              placeholder="e.g. devops_admin"
            />
          </div>

          {isRegister && (
            <>
              <div className="form-group">
                <label>Email Address</label>
                <input 
                  type="email" 
                  required 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                  placeholder="admin@opspilot.local"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Role</label>
                  <select value={role} onChange={e => setRole(e.target.value as UserRole)}>
                    <option value="ADMIN">Administrator (Full Access)</option>
                    <option value="OPERATOR">Operator (Manage & Automate)</option>
                    <option value="VIEWER">Viewer (Read-Only)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Department</label>
                  <input 
                    type="text" 
                    value={department} 
                    onChange={e => setDepartment(e.target.value)} 
                    placeholder="e.g. Platform Eng"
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
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              placeholder="••••••••"
            />
          </div>

          <div className="modal-actions">
            <button 
              type="button" 
              className="btn-link"
              onClick={() => { setIsRegister(!isRegister); setError(null); }}
            >
              {isRegister ? 'Already have an account? Sign In' : 'Need an account? Register'}
            </button>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Authenticating...' : isRegister ? (
                <><UserPlus size={16} /> Register</>
              ) : (
                <><LogIn size={16} /> Sign In</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

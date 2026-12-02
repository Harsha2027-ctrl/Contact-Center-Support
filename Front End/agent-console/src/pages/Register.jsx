import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserPlus, Mail, Lock, User, Sparkles } from 'lucide-react';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('AGENT');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(name, email, password, role);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Try another email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-root">
      <style>{`
        @keyframes authFadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .auth-root {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          position: relative;
          overflow: hidden;
          background: linear-gradient(145deg, #0b0f1a 0%, #134e4a 35%, #1e1b4b 70%, #4c1d95 100%);
        }
        .auth-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px);
          background-size: 48px 48px;
          pointer-events: none;
        }
        .auth-glow {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
        }
        .auth-glow-1 {
          width: 360px; height: 360px;
          background: radial-gradient(circle, rgba(20,184,166,0.3) 0%, transparent 70%);
          top: -80px; right: -40px;
        }
        .auth-glow-2 {
          width: 300px; height: 300px;
          background: radial-gradient(circle, rgba(99,102,241,0.28) 0%, transparent 70%);
          bottom: -60px; left: -40px;
        }
        .auth-card {
          width: 100%;
          max-width: 440px;
          position: relative;
          z-index: 2;
          background: rgba(255, 255, 255, 0.96);
          border-radius: 22px;
          padding: 36px 32px;
          border: 1px solid rgba(255,255,255,0.6);
          box-shadow: 0 24px 48px rgba(0, 0, 0, 0.35);
          animation: authFadeUp 0.5s ease both;
        }
        .auth-input-wrap {
          position: relative;
          margin-bottom: 14px;
        }
        .auth-input-wrap input {
          width: 100%;
          padding: 12px 14px 12px 42px;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          font-size: 15px;
          transition: border-color 0.2s, box-shadow 0.2s;
          background: #0f172a;
          color: #f1f5f9;
        }
        .auth-input-wrap input::placeholder {
          color: #64748b;
        }
        .auth-input-wrap input:focus {
          outline: none;
          border-color: #0d9488;
          box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.2);
        }
        .role-chip {
          flex: 1;
          text-align: center;
          padding: 10px 8px;
          border-radius: 12px;
          border: 2px solid #e2e8f0;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
          background: #f8fafc;
          color: #475569;
        }
        .role-chip.active {
          border-color: #0d9488;
          background: #f0fdfa;
          color: #0f766e;
          box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.12);
        }
      `}</style>

      <div className="auth-grid" />
      <div className="auth-glow auth-glow-1" />
      <div className="auth-glow auth-glow-2" />

      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            background: 'linear-gradient(135deg, #0d9488, #4f46e5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
            boxShadow: '0 12px 24px rgba(13, 148, 136, 0.35)'
          }}>
            <Sparkles size={28} color="white" />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: '#0f172a' }}>Create account</h1>
          <p style={{ color: '#64748b', marginTop: 6, fontSize: 14 }}>Join Pathora · contact center knowledge</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#334155' }}>Full name</label>
          <div className="auth-input-wrap">
            <User size={16} style={{ position: 'absolute', left: 14, top: 14, color: '#94a3b8', zIndex: 1 }} />
            <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Your name" />
          </div>

          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#334155' }}>Email</label>
          <div className="auth-input-wrap">
            <Mail size={16} style={{ position: 'absolute', left: 14, top: 14, color: '#94a3b8', zIndex: 1 }} />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@company.com" />
          </div>

          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#334155' }}>Password</label>
          <div className="auth-input-wrap">
            <Lock size={16} style={{ position: 'absolute', left: 14, top: 14, color: '#94a3b8', zIndex: 1 }} />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="At least 6 characters"
            />
          </div>

          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8, color: '#334155' }}>Role</label>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {['AGENT', 'SUPERVISOR', 'ADMIN'].map((r) => (
              <button
                key={r}
                type="button"
                className={`role-chip ${role === r ? 'active' : ''}`}
                onClick={() => setRole(r)}
              >
                {r.charAt(0) + r.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {error && (
            <div style={{
              background: '#fef2f2', color: '#b91c1c', padding: 12,
              borderRadius: 10, marginBottom: 16, fontSize: 14
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{
              width: '100%', padding: 13, fontSize: 15, fontWeight: 700,
              background: 'linear-gradient(135deg, #0d9488, #4f46e5)',
              border: 'none', borderRadius: 12,
              boxShadow: '0 8px 20px rgba(13, 148, 136, 0.3)',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8
            }}
          >
            <UserPlus size={18} />
            {loading ? 'Creating…' : 'Create account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 22, fontSize: 14, color: '#64748b' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#0d9488', fontWeight: 600 }}>Sign in</Link>
        </p>
        <p style={{ textAlign: 'center', marginTop: 10, fontSize: 13 }}>
          <Link to="/" style={{ color: '#94a3b8' }}>← Back to home</Link>
        </p>
      </div>
    </div>
  );
}
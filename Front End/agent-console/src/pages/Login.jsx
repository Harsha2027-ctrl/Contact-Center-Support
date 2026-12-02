import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, Mail, Lock, Shield, Sparkles, Headphones, GitBranch } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials.');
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
          background: linear-gradient(145deg, #0b0f1a 0%, #1e1b4b 40%, #4c1d95 100%);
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
          width: 380px; height: 380px;
          background: radial-gradient(circle, rgba(99,102,241,0.35) 0%, transparent 70%);
          top: -80px; left: -60px;
        }
        .auth-glow-2 {
          width: 320px; height: 320px;
          background: radial-gradient(circle, rgba(168,85,247,0.28) 0%, transparent 70%);
          bottom: -60px; right: -40px;
        }
        .auth-card {
          width: 100%;
          max-width: 400px;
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
          margin-bottom: 16px;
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
          border-color: #7c3aed;
          box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.2);
        }
        .auth-side {
          display: none;
        }
        @media (min-width: 960px) {
          .auth-layout {
            display: flex;
            width: 100%;
            max-width: 960px;
            gap: 0;
            position: relative;
            z-index: 2;
            animation: authFadeUp 0.5s ease both;
            align-items: center;
          }
          .auth-side {
            display: flex;
            flex-direction: column;
            justify-content: center;
            flex: 1;
            padding: 40px 36px 40px 20px;
            color: #fff;
          }
          .auth-card {
            max-width: 400px;
            flex-shrink: 0;
          }
        }
      `}</style>

      <div className="auth-grid" />
      <div className="auth-glow auth-glow-1" />
      <div className="auth-glow auth-glow-2" />

      <div className="auth-layout" style={{
        width: '100%', maxWidth: 960, display: 'flex',
        justifyContent: 'center', alignItems: 'center',
        position: 'relative', zIndex: 2
      }}>
        <div className="auth-side">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: 'linear-gradient(135deg, #6366f1, #a855f7)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Shield size={22} color="white" />
            </div>
            <strong style={{ fontSize: 20 }}>Pathora</strong>
          </div>
          <h2 style={{ fontSize: 32, fontWeight: 800, margin: '0 0 12px', lineHeight: 1.2, color: '#fff' }}>
            Decision trees that guide every support call
          </h2>
          <p style={{ opacity: 0.85, fontSize: 15, lineHeight: 1.6, marginBottom: 28, maxWidth: 360, color: '#e9d5ff' }}>
            Agents walk published trees, supervisors track outcomes, admins build the knowledge base.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { icon: <Headphones size={16} />, t: 'Live agent console with flowchart paths' },
              { icon: <GitBranch size={16} />, t: 'Publish trees only when preview looks right' },
              { icon: <Sparkles size={16} />, t: 'AI search across questions & resolutions' }
            ].map((item) => (
              <div key={item.t} style={{
                display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, opacity: 0.9, color: '#e2e8f0'
              }}>
                <span style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: 'rgba(255,255,255,0.12)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>{item.icon}</span>
                {item.t}
              </div>
            ))}
          </div>
        </div>

        <div className="auth-card">
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 16,
              background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px',
              boxShadow: '0 12px 24px rgba(79, 70, 229, 0.35)'
            }}>
              <Shield size={28} color="white" />
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: '#0f172a' }}>Welcome back</h1>
            <p style={{ color: '#64748b', marginTop: 6, fontSize: 14 }}>Sign in to your Pathora workspace</p>
          </div>

          <form onSubmit={handleSubmit}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#334155' }}>Email</label>
            <div className="auth-input-wrap">
              <Mail size={16} style={{ position: 'absolute', left: 14, top: 14, color: '#94a3b8', zIndex: 1 }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@company.com"
              />
            </div>

            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#334155' }}>Password</label>
            <div className="auth-input-wrap">
              <Lock size={16} style={{ position: 'absolute', left: 14, top: 14, color: '#94a3b8', zIndex: 1 }} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
              />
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
                background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                border: 'none', borderRadius: 12,
                boxShadow: '0 8px 20px rgba(79, 70, 229, 0.35)',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8
              }}
            >
              <LogIn size={18} />
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 22, fontSize: 14, color: '#64748b' }}>
            No account?{' '}
            <Link to="/register" style={{ color: '#7c3aed', fontWeight: 600 }}>Create one</Link>
          </p>
          <p style={{ textAlign: 'center', marginTop: 10, fontSize: 13 }}>
            <Link to="/" style={{ color: '#94a3b8' }}>← Back to home</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
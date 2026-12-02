import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMySessions, getAllSessions } from '../api/sessions';
import { getPublishedTrees } from '../api/trees';
import { getOverviewAnalytics } from '../api/analytics';
import {
  Headphones, Settings, BarChart3, Search, History,
  ArrowRight, Sparkles, Shield, Clock, CheckCircle,
  AlertTriangle, Zap, TrendingUp, Users, GitBranch
} from 'lucide-react';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const { user } = useAuth();
  const isStaff = user?.role === 'ADMIN' || user?.role === 'SUPERVISOR';

  const [sessions, setSessions] = useState([]);
  const [treeCount, setTreeCount] = useState(0);
  const [overview, setOverview] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingStats(true);
      try {
        const sessReq = isStaff ? getAllSessions() : getMySessions();
        const [sessRes, treesRes] = await Promise.all([
          sessReq.catch(() => ({ data: [] })),
          getPublishedTrees().catch(() => ({ data: [] }))
        ]);
        if (cancelled) return;
        setSessions(sessRes.data || []);
        setTreeCount((treesRes.data || []).length);

        if (isStaff) {
          try {
            const ov = await getOverviewAnalytics(7);
            if (!cancelled) setOverview(ov.data);
          } catch {
            /* optional */
          }
        }
      } finally {
        if (!cancelled) setLoadingStats(false);
      }
    })();
    return () => { cancelled = true; };
  }, [isStaff]);

  const stats = useMemo(() => {
    const total = sessions.length;
    const resolved = sessions.filter(
      (s) => s.resolved || (s.outcome || '').toUpperCase() === 'RESOLVED'
    ).length;
    const escalated = sessions.filter(
      (s) => s.escalated || (s.outcome || '').toUpperCase() === 'ESCALATED'
    ).length;
    const open = sessions.filter(
      (s) => (s.outcome || '').toUpperCase() === 'OPEN' || (!s.endedAt && !s.resolved && !s.escalated)
    ).length;
    return { total, resolved, escalated, open };
  }, [sessions]);

  const recentSessions = useMemo(
    () => [...sessions].slice(0, 5),
    [sessions]
  );

  const modules = [
    {
      title: 'Agent Console',
      desc: 'Start guided sessions, walk flowcharts, resolve or escalate live cases.',
      icon: Headphones,
      to: '/agent',
      gradient: 'linear-gradient(135deg, #4f46e5, #6366f1)',
      soft: 'rgba(99,102,241,0.18)',
      accent: '#a5b4fc'
    },
    {
      title: 'AI Search',
      desc: 'Ranked search across questions and resolutions — open the right tree fast.',
      icon: Search,
      to: '/search',
      gradient: 'linear-gradient(135deg, #7c3aed, #a855f7)',
      soft: 'rgba(168,85,247,0.18)',
      accent: '#c084fc',
      badge: 'AI'
    },
    {
      title: 'Session History',
      desc: isStaff
        ? 'All agents’ sessions, customer details, and path replay.'
        : 'Your attended customers, outcomes, and path replay.',
      icon: History,
      to: '/history',
      gradient: 'linear-gradient(135deg, #0d9488, #14b8a6)',
      soft: 'rgba(20,184,166,0.18)',
      accent: '#5eead4'
    },
    {
      title: 'Admin Panel',
      desc: 'Categories, trees, nodes, branches, preview, publish.',
      icon: Settings,
      to: '/admin',
      gradient: 'linear-gradient(135deg, #0891b2, #06b6d4)',
      soft: 'rgba(6,182,212,0.18)',
      accent: '#67e8f9',
      roles: ['ADMIN', 'SUPERVISOR']
    },
    {
      title: 'Analytics',
      desc: 'KPIs, outcomes, agent leaderboard, daily volume, export.',
      icon: BarChart3,
      to: '/analytics',
      gradient: 'linear-gradient(135deg, #d97706, #f59e0b)',
      soft: 'rgba(245,158,11,0.18)',
      accent: '#fbbf24',
      roles: ['ADMIN', 'SUPERVISOR']
    }
  ].filter((m) => !m.roles || m.roles.includes(user?.role));

  const tips = isStaff
    ? [
        'Publish trees only after preview looks correct.',
        'Use Analytics → last 7 days to spot high escalation rates.',
        'History shows every agent’s path for QA.'
      ]
    : [
        'Search the issue first, then open the tree in Agent Console.',
        'Fill ticket + phone so History stays useful.',
        'Use Back step if you picked the wrong option.'
      ];

  return (
    <div style={{ width: '100%', maxWidth: 1200, margin: '0 auto' }}>
      <style>{`
        @keyframes dashFadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .dash-hero {
          background: linear-gradient(135deg, #1e1b4b 0%, #4c1d95 45%, #7c3aed 100%);
          border-radius: 20px;
          padding: 32px 28px;
          color: #fff;
          margin-bottom: 28px;
          position: relative;
          overflow: hidden;
          border: 1px solid rgba(139, 92, 246, 0.35);
        }
        .dash-hero::before {
          content: '';
          position: absolute;
          width: 280px; height: 280px;
          border-radius: 50%;
          background: rgba(255,255,255,0.06);
          right: -60px; top: -80px;
        }
        .dash-hero::after {
          content: '';
          position: absolute;
          width: 160px; height: 160px;
          border-radius: 50%;
          background: rgba(255,255,255,0.05);
          left: 20%; bottom: -70px;
        }
        .mod-card {
          display: block;
          text-decoration: none;
          border-radius: 16px;
          border: 1px solid rgba(148,163,184,0.14);
          background: #161b2e;
          padding: 22px;
          height: 100%;
          transition: border-color 0.2s ease, background 0.2s ease;
          animation: dashFadeUp 0.4s ease both;
          position: relative;
          overflow: hidden;
          color: #f1f5f9;
        }
        .mod-card:hover {
          border-color: rgba(139, 92, 246, 0.4);
          background: #1a2035;
        }
        .mod-card:hover .mod-arrow {
          transform: translateX(4px);
        }
        .mod-arrow { transition: transform 0.2s ease; }
        .stat-pill {
          background: rgba(255,255,255,0.12);
          border: 1px solid rgba(255,255,255,0.18);
          border-radius: 14px;
          padding: 12px 16px;
          min-width: 110px;
        }
        .kpi-mini {
          border-radius: 16px;
          border: 1px solid rgba(148,163,184,0.14);
          background: #161b2e;
          padding: 16px 18px;
          color: #f1f5f9;
        }
      `}</style>

      <div className="dash-hero">
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'space-between' }}>
          <div style={{ maxWidth: 520 }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: 'rgba(255,255,255,0.12)', borderRadius: 999,
              padding: '6px 12px', fontSize: 12, fontWeight: 600, marginBottom: 14
            }}>
              <Shield size={14} /> Pathora · {user?.role}
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: 30, fontWeight: 800, letterSpacing: '-0.02em', color: '#fff' }}>
              {greeting()}, {user?.name?.split(' ')[0] || 'there'}
            </h1>
            <p style={{ margin: 0, opacity: 0.9, fontSize: 15, lineHeight: 1.55, color: '#e9d5ff' }}>
              {isStaff
                ? 'Oversee knowledge trees, coach agents, and track outcomes across the contact center.'
                : 'Find the right path, guide the customer, and close sessions with a clear outcome.'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
              <Link to="/agent" style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: '#fff', color: '#4f46e5', fontWeight: 700,
                padding: '11px 18px', borderRadius: 12, textDecoration: 'none', fontSize: 14
              }}>
                <Headphones size={16} /> Start a session
              </Link>
              <Link to="/search" style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: 'rgba(255,255,255,0.12)', color: '#fff', fontWeight: 600,
                padding: '11px 18px', borderRadius: 12, textDecoration: 'none', fontSize: 14,
                border: '1px solid rgba(255,255,255,0.25)'
              }}>
                <Sparkles size={16} /> AI Search
              </Link>
              <Link to="/history" style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: 'transparent', color: '#fff', fontWeight: 600,
                padding: '11px 18px', borderRadius: 12, textDecoration: 'none', fontSize: 14,
                border: '1px solid rgba(255,255,255,0.3)'
              }}>
                <History size={16} /> History
              </Link>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignContent: 'flex-start' }}>
            <div className="stat-pill">
              <div style={{ fontSize: 11, opacity: 0.85 }}>Published trees</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{loadingStats ? '…' : treeCount}</div>
            </div>
            <div className="stat-pill">
              <div style={{ fontSize: 11, opacity: 0.85 }}>{isStaff ? 'All sessions' : 'My sessions'}</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{loadingStats ? '…' : stats.total}</div>
            </div>
            <div className="stat-pill">
              <div style={{ fontSize: 11, opacity: 0.85 }}>Resolved</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{loadingStats ? '…' : stats.resolved}</div>
            </div>
            {isStaff && overview && (
              <div className="stat-pill">
                <div style={{ fontSize: 11, opacity: 0.85 }}>7d resolve rate</div>
                <div style={{ fontSize: 22, fontWeight: 800 }}>
                  {(overview.resolutionRatePercent ?? 0).toFixed(0)}%
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
        gap: 12,
        marginBottom: 28
      }}>
        <div className="kpi-mini">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>
            <Users size={14} color="#a5b4fc" /> Sessions
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#f8fafc' }}>{stats.total}</div>
        </div>
        <div className="kpi-mini">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>
            <CheckCircle size={14} color="#34d399" /> Resolved
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#6ee7b7' }}>{stats.resolved}</div>
        </div>
        <div className="kpi-mini">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>
            <AlertTriangle size={14} color="#f87171" /> Escalated
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#fca5a5' }}>{stats.escalated}</div>
        </div>
        <div className="kpi-mini">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>
            <Clock size={14} color="#fbbf24" /> Open
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#f8fafc' }}>{stats.open}</div>
        </div>
        <div className="kpi-mini">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>
            <GitBranch size={14} color="#c084fc" /> Live trees
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#f8fafc' }}>{treeCount}</div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#f1f5f9' }}>Modules</h2>
        <span style={{ fontSize: 13, color: '#64748b' }}>
          <Zap size={12} style={{ verticalAlign: 'middle' }} /> Quick access
        </span>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: 16,
        marginBottom: 28
      }}>
        {modules.map((m, i) => {
          const Icon = m.icon;
          return (
            <Link key={m.to} to={m.to} className="mod-card" style={{ animationDelay: `${i * 0.06}s` }}>
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: 4,
                background: m.gradient
              }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                <div style={{
                  width: 52, height: 52, borderRadius: 14, background: m.soft,
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <Icon size={24} color={m.accent} />
                </div>
                {m.badge && (
                  <span style={{
                    alignSelf: 'flex-start', fontSize: 11, fontWeight: 700,
                    background: m.soft, color: m.accent, padding: '4px 10px', borderRadius: 999,
                    display: 'inline-flex', alignItems: 'center', gap: 4
                  }}>
                    <Sparkles size={12} /> {m.badge}
                  </span>
                )}
              </div>
              <h3 style={{ margin: '0 0 6px', fontSize: 17, color: '#f8fafc' }}>{m.title}</h3>
              <p style={{ margin: '0 0 16px', fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>{m.desc}</p>
              <div className="mod-arrow" style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                color: m.accent, fontWeight: 600, fontSize: 13
              }}>
                Open <ArrowRight size={15} />
              </div>
            </Link>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: 16 }}>
        <div className="card" style={{
          margin: 0, background: '#161b2e',
          border: '1px solid rgba(148,163,184,0.14)', color: '#f1f5f9'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8, color: '#f1f5f9' }}>
              <TrendingUp size={16} color="#a5b4fc" /> Recent sessions
            </h3>
            <Link to="/history" style={{ fontSize: 13, color: '#a5b4fc', fontWeight: 600 }}>
              View all →
            </Link>
          </div>
          {loadingStats ? (
            <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading…</div>
          ) : recentSessions.length === 0 ? (
            <div style={{ color: '#94a3b8', fontSize: 14, padding: '12px 0' }}>
              No sessions yet. Start one from Agent Console.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentSessions.map((s) => (
                <Link
                  key={s.id}
                  to="/history"
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '10px 12px', borderRadius: 12, background: '#1a2035',
                    textDecoration: 'none', color: 'inherit',
                    border: '1px solid rgba(148,163,184,0.12)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#f1f5f9' }}>
                      #{s.id} · {s.treeName || 'Tree'}
                    </div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                      {s.ticketRef || 'No ticket'}
                      {isStaff && s.agentName ? ` · ${s.agentName}` : ''}
                      {s.customerPhone ? ` · ${s.customerPhone}` : ''}
                    </div>
                  </div>
                  <span className={`badge ${
                    (s.outcome || '').toUpperCase() === 'RESOLVED' || s.resolved
                      ? 'badge-green'
                      : (s.outcome || '').toUpperCase() === 'ESCALATED' || s.escalated
                        ? 'badge-yellow'
                        : 'badge-blue'
                  }`} style={{ fontSize: 11 }}>
                    {s.outcome || (s.resolved ? 'RESOLVED' : s.escalated ? 'ESCALATED' : 'OPEN')}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{
          margin: 0,
          background: '#1e1b4b',
          border: '1px solid rgba(129,140,248,0.3)'
        }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, display: 'flex', alignItems: 'center', gap: 8, color: '#e0e7ff' }}>
            <Sparkles size={16} color="#c084fc" /> Tips for {user?.role}
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#c7d2fe', lineHeight: 1.7 }}>
            {tips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
          {isStaff && (
            <Link to="/analytics" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              marginTop: 16, fontSize: 13, fontWeight: 600, color: '#a5b4fc'
            }}>
              Open Analytics <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
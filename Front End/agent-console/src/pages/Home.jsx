import { Link } from 'react-router-dom';
import {
  Shield, Headphones, Search, BarChart3, Settings, ArrowRight,
  CheckCircle, Users, Zap, History, Sparkles,
  LayoutDashboard, Lock, Clock, Target
} from 'lucide-react';

const FEATURES = [
  {
    icon: Headphones,
    title: 'Agent Console',
    desc: 'Live flowchart guidance. Highlighted paths, backtracking, notes, and clear outcomes — resolve, escalate, transfer.',
    soft: '#eef2ff'
  },
  {
    icon: Settings,
    title: 'Admin Builder',
    desc: 'Categories, trees, nodes, and branches. Preview the full flow, then publish when it looks right.',
    soft: '#f0fdfa'
  },
  {
    icon: Search,
    title: 'AI-Assisted Search',
    desc: 'Ranked search across questions and resolutions. Open the matching tree in one click.',
    soft: '#f5f3ff'
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    desc: 'Resolution rates, handle time, channel mix, agent leaderboard, and CSV export for supervisors.',
    soft: '#fffbeb'
  },
  {
    icon: History,
    title: 'Session History',
    desc: 'Every customer interaction saved — ticket, phone, path replay, and outcome for QA and coaching.',
    soft: '#ecfeff'
  },
  {
    icon: Lock,
    title: 'Role-Based Access',
    desc: 'JWT security. Agents see their work; admins and supervisors manage trees and full analytics.',
    soft: '#fdf2f8'
  }
];

const STEPS = [
  { n: '01', title: 'Build the knowledge', text: 'Admins create telecom decision trees — network, SIM, billing, activation — and link every branch.' },
  { n: '02', title: 'Publish when ready', text: 'Preview the full flowchart, confirm structure, then publish so agents can use it live.' },
  { n: '03', title: 'Guide every call', text: 'Agents start a session, walk the tree with the customer, and close with resolve or escalate.' },
  { n: '04', title: 'Measure & improve', text: 'Supervisors review history, analytics, and weak nodes to keep the knowledge base sharp.' }
];

const ROLES = [
  { title: 'Agent', items: ['Start guided sessions', 'Flowchart + compact views', 'Notes & outcomes', 'Personal session history'] },
  { title: 'Supervisor', items: ['All agents history', 'Analytics & leaderboards', 'Quality path replay', 'Escalation insights'] },
  { title: 'Admin', items: ['Full tree builder', 'Publish / unpublish', 'Categories & branches', 'System-wide analytics'] }
];

export default function Home() {
  return (
    <div className="home-root">
      <style>{`
        @keyframes homeShimmer {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes homeFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }
        @keyframes homeFadeUp {
          from { opacity: 0; transform: translateY(28px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes homeLogoPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.5); }
          50% { box-shadow: 0 0 0 12px rgba(99, 102, 241, 0); }
        }
        @keyframes homeGradientText {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .home-root {
          min-height: 100vh;
          background: #0b1020;
          color: #e2e8f0;
          overflow-x: hidden;
        }
        .home-nav {
          position: sticky;
          top: 0;
          z-index: 100;
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          background: rgba(11, 16, 32, 0.75);
          border-bottom: 1px solid rgba(255,255,255,0.06);
          height: 68px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 28px;
        }
        .home-logo-mark {
          width: 40px; height: 40px; border-radius: 12px;
          background: linear-gradient(135deg, #4f46e5, #a855f7);
          display: flex; align-items: center; justify-content: center;
          animation: homeLogoPulse 2.5s ease infinite;
        }
        .home-logo-text {
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -0.03em;
          background: linear-gradient(90deg, #fff, #c4b5fd, #a5b4fc, #fff);
          background-size: 200% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: homeGradientText 4s ease infinite;
        }
        .home-hero {
          position: relative;
          padding: 80px 24px 100px;
          text-align: center;
          overflow: hidden;
        }
        .home-hero-bg {
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse 80% 60% at 50% -10%, rgba(99,102,241,0.45), transparent 55%),
                      radial-gradient(ellipse 50% 40% at 80% 60%, rgba(168,85,247,0.2), transparent),
                      radial-gradient(ellipse 40% 30% at 15% 70%, rgba(45,212,191,0.15), transparent);
        }
        .home-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(50px);
          pointer-events: none;
          animation: homeFloat 8s ease-in-out infinite;
        }
        .home-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          border-radius: 999px;
          background: rgba(99, 102, 241, 0.15);
          border: 1px solid rgba(129, 140, 248, 0.35);
          color: #c7d2fe;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 28px;
          animation: homeFadeUp 0.6s ease both;
        }
        .home-h1 {
          font-size: clamp(36px, 6vw, 64px);
          font-weight: 900;
          line-height: 1.08;
          letter-spacing: -0.03em;
          margin: 0 0 20px;
          animation: homeFadeUp 0.7s ease 0.05s both;
        }
        .home-h1 span {
          background: linear-gradient(90deg, #818cf8, #c084fc, #67e8f9, #818cf8);
          background-size: 200% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: homeGradientText 5s ease infinite;
        }
        .home-sub {
          font-size: clamp(16px, 2vw, 19px);
          color: #94a3b8;
          max-width: 640px;
          margin: 0 auto 36px;
          line-height: 1.65;
          animation: homeFadeUp 0.7s ease 0.1s both;
        }
        .home-cta-row {
          display: flex;
          gap: 14px;
          justify-content: center;
          flex-wrap: wrap;
          animation: homeFadeUp 0.7s ease 0.15s both;
        }
        .home-btn-primary {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 14px 28px;
          border-radius: 14px;
          font-weight: 700;
          font-size: 15px;
          text-decoration: none;
          color: #fff;
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          box-shadow: 0 12px 32px rgba(79, 70, 229, 0.45);
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .home-btn-primary:hover {
          transform: translateY(-3px);
          box-shadow: 0 16px 40px rgba(79, 70, 229, 0.55);
        }
        .home-btn-ghost {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 14px 28px;
          border-radius: 14px;
          font-weight: 600;
          font-size: 15px;
          text-decoration: none;
          color: #e2e8f0;
          border: 1px solid rgba(255,255,255,0.15);
          background: rgba(255,255,255,0.04);
          transition: background 0.2s, transform 0.2s;
        }
        .home-btn-ghost:hover {
          background: rgba(255,255,255,0.08);
          transform: translateY(-2px);
        }
        .home-stats {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 32px;
          margin-top: 56px;
          animation: homeFadeUp 0.7s ease 0.2s both;
        }
        .home-stat strong {
          display: block;
          font-size: 28px;
          font-weight: 800;
          color: #fff;
        }
        .home-stat span {
          font-size: 13px;
          color: #64748b;
        }
        .home-section {
          max-width: 1100px;
          margin: 0 auto;
          padding: 72px 24px;
        }
        .home-section-label {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #818cf8;
          margin-bottom: 10px;
        }
        .home-section-title {
          font-size: clamp(26px, 4vw, 36px);
          font-weight: 800;
          color: #f8fafc;
          margin: 0 0 12px;
          letter-spacing: -0.02em;
        }
        .home-section-sub {
          color: #94a3b8;
          font-size: 16px;
          max-width: 520px;
          line-height: 1.6;
          margin-bottom: 40px;
        }
        .feat-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 18px;
        }
        .feat-card {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 20px;
          padding: 24px;
          transition: transform 0.25s ease, border-color 0.25s, background 0.25s;
        }
        .feat-card:hover {
          transform: translateY(-6px);
          border-color: rgba(129, 140, 248, 0.35);
          background: rgba(255,255,255,0.05);
        }
        .step-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
        }
        .step-card {
          background: linear-gradient(160deg, rgba(79,70,229,0.12), rgba(15,23,42,0.4));
          border: 1px solid rgba(129,140,248,0.2);
          border-radius: 18px;
          padding: 22px;
          transition: transform 0.2s;
        }
        .step-card:hover { transform: translateY(-4px); }
        .step-n {
          font-size: 28px;
          font-weight: 900;
          background: linear-gradient(90deg, #818cf8, #c084fc);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          margin-bottom: 10px;
        }
        .role-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 16px;
        }
        .role-card {
          border-radius: 20px;
          padding: 24px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.08);
        }
        .role-card ul {
          margin: 12px 0 0;
          padding: 0;
          list-style: none;
        }
        .role-card li {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          color: #cbd5e1;
          padding: 6px 0;
        }
        .home-cta-band {
          margin: 40px 24px 80px;
          border-radius: 28px;
          padding: 56px 28px;
          text-align: center;
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #0d9488 100%);
          background-size: 200% 200%;
          animation: homeShimmer 10s ease infinite;
        }
        .home-footer {
          border-top: 1px solid rgba(255,255,255,0.06);
          padding: 28px 24px;
          text-align: center;
          color: #64748b;
          font-size: 13px;
        }
      `}</style>

      <header className="home-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="home-logo-mark">
            <Shield size={20} color="white" />
          </div>
          <span className="home-logo-text">Pathora</span>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Link to="/login" style={{ fontWeight: 600, color: '#94a3b8', fontSize: 14, textDecoration: 'none', padding: '8px 12px' }}>
            Sign in
          </Link>
          <Link to="/register" className="home-btn-primary" style={{ padding: '10px 18px', fontSize: 14 }}>
            Get started
          </Link>
        </div>
      </header>

      <section className="home-hero">
        <div className="home-hero-bg" />
        <div className="home-orb" style={{
          width: 320, height: 320, background: 'rgba(99,102,241,0.35)',
          top: 40, left: '10%'
        }} />
        <div className="home-orb" style={{
          width: 260, height: 260, background: 'rgba(168,85,247,0.3)',
          bottom: 20, right: '8%', animationDelay: '2s'
        }} />

        <div style={{ position: 'relative', zIndex: 2 }}>
          <div className="home-badge">
            <Zap size={14} /> Contact center knowledge · decision trees · analytics
          </div>

          <h1 className="home-h1">
            Guide every support call<br />
            with <span>Pathora</span>
          </h1>

          <p className="home-sub">
            Structured decision trees for telecom and contact centers — so agents never guess,
            supervisors see the truth, and knowledge stays consistent across every session.
          </p>

          <div className="home-cta-row">
            <Link to="/register" className="home-btn-primary">
              Start free <ArrowRight size={18} />
            </Link>
            <Link to="/login" className="home-btn-ghost">
              Sign in to workspace
            </Link>
          </div>

          <div className="home-stats">
            <div className="home-stat">
              <strong>Flowcharts</strong>
              <span>Live path highlighting</span>
            </div>
            <div className="home-stat">
              <strong>JWT + roles</strong>
              <span>Agent · Supervisor · Admin</span>
            </div>
            <div className="home-stat">
              <strong>Full trail</strong>
              <span>Session history & analytics</span>
            </div>
            <div className="home-stat">
              <strong>AI search</strong>
              <span>Ranked node discovery</span>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-label">Platform</div>
        <h2 className="home-section-title">Everything your support team needs</h2>
        <p className="home-section-sub">
          One system for building knowledge, running live sessions, searching answers, and measuring outcomes.
        </p>
        <div className="feat-grid">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="feat-card">
                <div style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: f.soft,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 16
                }}>
                  <Icon size={22} color="#4f46e5" />
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: 17, color: '#f1f5f9' }}>{f.title}</h3>
                <p style={{ margin: 0, fontSize: 14, color: '#94a3b8', lineHeight: 1.55 }}>{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="home-section" style={{ paddingTop: 24 }}>
        <div className="home-section-label">Workflow</div>
        <h2 className="home-section-title">From knowledge to closed session</h2>
        <p className="home-section-sub">
          Built for contact centers handling network, SIM, billing, activation, and more.
        </p>
        <div className="step-row">
          {STEPS.map((s) => (
            <div key={s.n} className="step-card">
              <div className="step-n">{s.n}</div>
              <h3 style={{ margin: '0 0 8px', fontSize: 16, color: '#f8fafc' }}>{s.title}</h3>
              <p style={{ margin: 0, fontSize: 13, color: '#94a3b8', lineHeight: 1.55 }}>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="home-section" style={{ paddingTop: 24 }}>
        <div className="home-section-label">Roles</div>
        <h2 className="home-section-title">Built for every seat in the center</h2>
        <p className="home-section-sub">Clear permissions so agents execute, supervisors coach, and admins own the knowledge.</p>
        <div className="role-grid">
          {ROLES.map((r) => (
            <div key={r.title} className="role-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <Users size={18} color="#a5b4fc" />
                <h3 style={{ margin: 0, fontSize: 17, color: '#f1f5f9' }}>{r.title}</h3>
              </div>
              <ul>
                {r.items.map((item) => (
                  <li key={item}>
                    <CheckCircle size={14} color="#34d399" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="home-section" style={{ paddingTop: 24 }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 16
        }}>
          {[
            { icon: Target, t: 'Consistent answers', d: 'Same tree, same policy — fewer agent mistakes on billing and network issues.' },
            { icon: Clock, t: 'Faster handle time', d: 'Guided paths cut hunting through wikis and tribal knowledge.' },
            { icon: LayoutDashboard, t: 'Visible quality', d: 'Full session trails for coaching, disputes, and continuous improvement.' },
            { icon: Sparkles, t: 'Search that ranks', d: 'Keyword ranking over every question and resolution in the base.' }
          ].map((x) => {
            const Icon = x.icon;
            return (
              <div key={x.t} style={{
                padding: 20, borderRadius: 16,
                border: '1px solid rgba(255,255,255,0.07)',
                background: 'rgba(255,255,255,0.02)'
              }}>
                <Icon size={20} color="#818cf8" style={{ marginBottom: 10 }} />
                <h3 style={{ margin: '0 0 6px', fontSize: 15, color: '#f1f5f9' }}>{x.t}</h3>
                <p style={{ margin: 0, fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>{x.d}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="home-cta-band">
        <h2 style={{ margin: '0 0 12px', fontSize: 'clamp(24px, 4vw, 34px)', fontWeight: 800, color: '#fff' }}>
          Ready to transform support operations?
        </h2>
        <p style={{ margin: '0 0 28px', opacity: 0.9, fontSize: 16 }}>
          Create a free Pathora account and build your first decision tree today.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: '#fff', color: '#4f46e5', fontWeight: 700,
            padding: '14px 28px', borderRadius: 12, textDecoration: 'none', fontSize: 15
          }}>
            Create free account <ArrowRight size={18} />
          </Link>
          <Link to="/login" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(255,255,255,0.15)', color: '#fff', fontWeight: 600,
            padding: '14px 28px', borderRadius: 12, textDecoration: 'none', fontSize: 15,
            border: '1px solid rgba(255,255,255,0.3)'
          }}>
            Sign in
          </Link>
        </div>
      </div>

      <footer className="home-footer">
        © {new Date().getFullYear()} Pathora · Contact center knowledge and decision trees
      </footer>
    </div>
  );
}
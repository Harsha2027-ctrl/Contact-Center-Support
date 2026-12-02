import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getAllTrees } from '../api/trees';
import { getTreeAnalytics, getOverviewAnalytics } from '../api/analytics';
import {
  BarChart3, Activity, Users, CheckCircle, AlertTriangle, Clock,
  ArrowLeft, TrendingUp, Download, Lightbulb, GitBranch
} from 'lucide-react';

function pct(n) {
  if (n == null || Number.isNaN(n)) return '0.0';
  return Number(n).toFixed(1);
}

function formatSec(s) {
  if (s == null || s === 0) return '0s';
  if (s < 60) return `${Number(s).toFixed(0)}s`;
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return `${m}m ${sec}s`;
}

function Kpi({ icon, iconBg, label, value, sub }) {
  return (
    <div className="card" style={{
      margin: 0, padding: 16, display: 'flex', gap: 14, alignItems: 'center',
      background: '#161b2e', border: '1px solid rgba(148,163,184,0.14)', color: '#f1f5f9'
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: 12, background: iconBg,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
      }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 12, color: '#94a3b8' }}>{label}</div>
        <div style={{ fontSize: 22, fontWeight: 700, color: '#f8fafc' }}>{value}</div>
        {sub && <div style={{ fontSize: 11, color: '#64748b' }}>{sub}</div>}
      </div>
    </div>
  );
}

function HBar({ label, value, max, color = '#8b5cf6' }) {
  const w = max > 0 ? Math.max(4, (value / max) * 100) : 0;
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
        <span style={{
          color: '#cbd5e1', overflow: 'hidden', textOverflow: 'ellipsis',
          whiteSpace: 'nowrap', maxWidth: '75%'
        }}>{label}</span>
        <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{value}</span>
      </div>
      <div style={{ height: 10, background: '#0e1322', borderRadius: 999, border: '1px solid rgba(148,163,184,0.1)' }}>
        <div style={{
          width: `${w}%`, height: '100%', background: color,
          borderRadius: 999, transition: 'width 0.4s ease'
        }} />
      </div>
    </div>
  );
}

function VBars({ data }) {
  if (!data?.length) return <div style={{ color: '#94a3b8', fontSize: 13 }}>No daily data</div>;
  const max = Math.max(...data.map((d) => d.count || 0), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 140, paddingTop: 8 }}>
      {data.map((d) => {
        const h = Math.max(4, ((d.count || 0) / max) * 120);
        return (
          <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8' }}>{d.count}</span>
            <div style={{
              width: '100%', maxWidth: 28, height: h,
              background: 'linear-gradient(180deg,#818cf8,#4f46e5)',
              borderRadius: '6px 6px 2px 2px'
            }} />
            <span style={{ fontSize: 9, color: '#64748b' }}>{(d.date || '').slice(5)}</span>
          </div>
        );
      })}
    </div>
  );
}

function OutcomeDonut({ resolved, escalated, transfer, incomplete, open }) {
  const parts = [
    { key: 'Resolved', v: resolved || 0, c: '#34d399' },
    { key: 'Escalated', v: escalated || 0, c: '#f87171' },
    { key: 'Transfer', v: transfer || 0, c: '#60a5fa' },
    { key: 'Incomplete', v: incomplete || 0, c: '#fbbf24' },
    { key: 'Open', v: open || 0, c: '#64748b' }
  ];
  const total = parts.reduce((a, p) => a + p.v, 0) || 1;
  let acc = 0;
  const gradients = parts.map((p) => {
    const start = (acc / total) * 100;
    acc += p.v;
    return `${p.c} ${start}% ${(acc / total) * 100}%`;
  }).join(', ');

  return (
    <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
      <div style={{
        width: 120, height: 120, borderRadius: '50%',
        background: `conic-gradient(${gradients})`,
        boxShadow: 'inset 0 0 0 28px #161b2e'
      }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
        {parts.map((p) => (
          <div key={p.key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: p.c }} />
            <span style={{ color: '#94a3b8' }}>{p.key}</span>
            <strong style={{ color: '#f1f5f9' }}>{p.v}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function buildInsights(data, isOverview) {
  const tips = [];
  if (!data) return tips;
  const total = data.totalSessions || 0;
  if (total === 0) {
    tips.push('No sessions in this range. Complete sessions in Agent Console first.');
    return tips;
  }
  if ((data.escalationRatePercent || 0) >= 25) {
    tips.push(`Escalation rate is high (${pct(data.escalationRatePercent)}%). Review weak branches.`);
  }
  if ((data.resolutionRatePercent || 0) >= 70) {
    tips.push(`Strong resolution rate (${pct(data.resolutionRatePercent)}%).`);
  }
  if ((data.avgResolutionTimeSeconds || 0) > 480) {
    tips.push('Average handle time over 8 minutes — simplify long paths.');
  }
  if (data.mostVisitedNodes?.length) {
    tips.push(`Most visited: “${data.mostVisitedNodes[0].nodeLabel}” (${data.mostVisitedNodes[0].visitCount} visits).`);
  }
  if (isOverview && data.agentLeaderboard?.length) {
    tips.push(`Top volume agent: ${data.agentLeaderboard[0].agentName}.`);
  }
  return tips;
}

function exportCsv(rows, filename) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Analytics() {
  const [trees, setTrees] = useState([]);
  const [mode, setMode] = useState('overview');
  const [selectedTreeId, setSelectedTreeId] = useState('');
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loadedAt, setLoadedAt] = useState(null);

  useEffect(() => {
    getAllTrees().then((res) => setTrees(res.data || [])).catch(() => {});
  }, []);

  const load = async () => {
    setLoading(true);
    setError('');
    setData(null);
    try {
      if (mode === 'overview') {
        const res = await getOverviewAnalytics(days || undefined);
        setData(res.data);
      } else {
        if (!selectedTreeId) {
          setError('Select a tree');
          setLoading(false);
          return;
        }
        const res = await getTreeAnalytics(selectedTreeId, days || undefined);
        setData(res.data);
      }
      setLoadedAt(new Date());
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const insights = useMemo(() => buildInsights(data, mode === 'overview'), [data, mode]);
  const channelMax = data?.byChannel ? Math.max(...Object.values(data.byChannel), 1) : 1;
  const priorityMax = data?.byPriority ? Math.max(...Object.values(data.byPriority), 1) : 1;
  const nodeMax = data?.mostVisitedNodes?.length ? Math.max(...data.mostVisitedNodes.map((n) => n.visitCount), 1) : 1;
  const reasonMax = data?.escalateReasonCounts ? Math.max(...Object.values(data.escalateReasonCounts), 1) : 1;

  const handleExport = () => {
    if (!data) return;
    if (mode === 'overview' && data.agentLeaderboard) {
      exportCsv([
        ['Agent', 'Sessions', 'Resolved', 'Escalated', 'Resolve %'],
        ...data.agentLeaderboard.map((a) => [a.agentName, a.totalSessions, a.resolvedCount, a.escalatedCount, pct(a.resolutionRatePercent)])
      ], 'pathora-agents.csv');
    } else if (data.mostVisitedNodes) {
      exportCsv([
        ['Node ID', 'Label', 'Visits'],
        ...data.mostVisitedNodes.map((n) => [n.nodeId, n.nodeLabel, n.visitCount])
      ], 'pathora-nodes.csv');
    }
  };

  const panel = {
    margin: 0,
    background: '#161b2e',
    border: '1px solid rgba(148,163,184,0.14)',
    color: '#f1f5f9'
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <style>{`
        @keyframes anUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        .an-hero {
          background: linear-gradient(135deg, #1e1b4b 0%, #4c1d95 45%, #7c3aed 100%);
          border-radius: 20px; padding: 28px; color: #fff; margin-bottom: 24px;
          animation: anUp 0.4s ease both; position: relative; overflow: hidden;
          border: 1px solid rgba(139, 92, 246, 0.35);
        }
        .an-hero::after {
          content:''; position:absolute; right:-40px; top:-40px; width:160px; height:160px;
          background:rgba(255,255,255,0.08); border-radius:50%;
        }
      `}</style>

      <div className="an-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}>
            <BarChart3 size={28} /> Analytics
          </h1>
          <p style={{ margin: '8px 0 0', opacity: 0.9, fontSize: 14, color: '#e9d5ff' }}>
            Supervisor dashboard — volume, outcomes, agents, trees
            {loadedAt && <span> · Updated {loadedAt.toLocaleTimeString()}</span>}
          </p>
        </div>
      </div>

      <Link to="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#94a3b8', marginBottom: 16 }}>
        <ArrowLeft size={16} /> Dashboard
      </Link>

      <div className="card" style={{ ...panel, marginBottom: 20, padding: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4, color: '#94a3b8' }}>View</label>
            <select value={mode} onChange={(e) => { setMode(e.target.value); setData(null); }}>
              <option value="overview">All trees (overview)</option>
              <option value="tree">Single tree</option>
            </select>
          </div>
          {mode === 'tree' && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4, color: '#94a3b8' }}>Tree</label>
              <select value={selectedTreeId} onChange={(e) => setSelectedTreeId(e.target.value)} style={{ minWidth: 200 }}>
                <option value="">-- Choose --</option>
                {trees.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4, color: '#94a3b8' }}>Date range</label>
            <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={0}>All time</option>
            </select>
          </div>
          <button type="button" className="btn-primary" onClick={load} disabled={loading}
            style={{ background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', border: 'none' }}>
            <Activity size={16} /> {loading ? 'Loading…' : 'Load analytics'}
          </button>
          {data && (
            <button type="button" className="btn-outline" onClick={handleExport}>
              <Download size={16} /> Export CSV
            </button>
          )}
        </div>
      </div>

      {error && (
        <div style={{
          background: 'rgba(239,68,68,0.15)', color: '#fca5a5', padding: 14, borderRadius: 12,
          marginBottom: 16, border: '1px solid rgba(239,68,68,0.3)'
        }}>{error}</div>
      )}

      {data && (
        <>
          {mode === 'tree' && (
            <h2 style={{ fontSize: 18, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8, color: '#f1f5f9' }}>
              <GitBranch size={18} color="#a5b4fc" /> {data.treeName}
            </h2>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
            <Kpi icon={<Users size={22} color="#a5b4fc" />} iconBg="rgba(99,102,241,0.2)" label="Total sessions" value={data.totalSessions ?? 0} />
            <Kpi icon={<CheckCircle size={22} color="#34d399" />} iconBg="rgba(16,185,129,0.2)" label="Resolved" value={data.resolvedCount ?? 0} sub={`${pct(data.resolutionRatePercent)}%`} />
            <Kpi icon={<AlertTriangle size={22} color="#f87171" />} iconBg="rgba(239,68,68,0.2)" label="Escalated" value={data.escalatedCount ?? 0} sub={`${pct(data.escalationRatePercent)}%`} />
            <Kpi icon={<Clock size={22} color="#fbbf24" />} iconBg="rgba(245,158,11,0.2)" label="Avg handle time" value={formatSec(data.avgResolutionTimeSeconds || 0)} />
            <Kpi icon={<TrendingUp size={22} color="#818cf8" />} iconBg="rgba(99,102,241,0.2)" label="Open / in progress" value={(data.openCount ?? 0) + (data.inProgressCount ?? 0)} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 20 }}>
            <div className="card" style={{ ...panel, padding: 20 }}>
              <h3 style={{ fontSize: 15, marginBottom: 14, color: '#f1f5f9' }}>Outcomes</h3>
              <OutcomeDonut
                resolved={data.resolvedCount}
                escalated={data.escalatedCount}
                transfer={data.transferCount}
                incomplete={data.incompleteCount}
                open={(data.openCount || 0) + (data.inProgressCount || 0)}
              />
            </div>
            <div className="card" style={{ ...panel, padding: 20 }}>
              <h3 style={{ fontSize: 15, marginBottom: 8, color: '#f1f5f9' }}>Sessions by day</h3>
              <VBars data={data.dailyVolume || []} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 20 }}>
            {data.byChannel && Object.keys(data.byChannel).length > 0 && (
              <div className="card" style={{ ...panel, padding: 20 }}>
                <h3 style={{ fontSize: 15, marginBottom: 12, color: '#f1f5f9' }}>By channel</h3>
                {Object.entries(data.byChannel).map(([k, v]) => <HBar key={k} label={k} value={v} max={channelMax} />)}
              </div>
            )}
            {data.byPriority && Object.keys(data.byPriority).length > 0 && (
              <div className="card" style={{ ...panel, padding: 20 }}>
                <h3 style={{ fontSize: 15, marginBottom: 12, color: '#f1f5f9' }}>By priority</h3>
                {Object.entries(data.byPriority).map(([k, v]) => <HBar key={k} label={k} value={v} max={priorityMax} color="#f59e0b" />)}
              </div>
            )}
            {data.escalateReasonCounts && Object.keys(data.escalateReasonCounts).length > 0 && (
              <div className="card" style={{ ...panel, padding: 20 }}>
                <h3 style={{ fontSize: 15, marginBottom: 12, color: '#f1f5f9' }}>Escalate reasons</h3>
                {Object.entries(data.escalateReasonCounts).map(([k, v]) => <HBar key={k} label={k} value={v} max={reasonMax} color="#f87171" />)}
              </div>
            )}
          </div>

          {data.mostVisitedNodes?.length > 0 && (
            <div className="card" style={{ ...panel, marginBottom: 20, padding: 20 }}>
              <h3 style={{ fontSize: 15, marginBottom: 12, color: '#f1f5f9' }}>Most visited nodes</h3>
              {data.mostVisitedNodes.map((n) => (
                <HBar key={n.nodeId} label={`#${n.nodeId} · ${n.nodeLabel}`} value={n.visitCount} max={nodeMax} />
              ))}
            </div>
          )}

          {mode === 'overview' && data.agentLeaderboard?.length > 0 && (
            <div className="card" style={{ ...panel, marginBottom: 20, overflowX: 'auto', padding: 0 }}>
              <h3 style={{ fontSize: 15, margin: 16, color: '#f1f5f9' }}>Agent leaderboard</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, color: '#e2e8f0' }}>
                <thead>
                  <tr style={{ background: '#1a2035', textAlign: 'left' }}>
                    <th style={{ padding: '10px 14px', color: '#94a3b8' }}>Agent</th>
                    <th style={{ padding: '10px 14px', color: '#94a3b8' }}>Sessions</th>
                    <th style={{ padding: '10px 14px', color: '#94a3b8' }}>Resolved</th>
                    <th style={{ padding: '10px 14px', color: '#94a3b8' }}>Escalated</th>
                    <th style={{ padding: '10px 14px', color: '#94a3b8' }}>Resolve %</th>
                  </tr>
                </thead>
                <tbody>
                  {data.agentLeaderboard.map((a) => (
                    <tr key={a.agentId} style={{ borderTop: '1px solid rgba(148,163,184,0.12)' }}>
                      <td style={{ padding: '10px 14px', fontWeight: 600, color: '#f1f5f9' }}>{a.agentName}</td>
                      <td style={{ padding: '10px 14px' }}>{a.totalSessions}</td>
                      <td style={{ padding: '10px 14px' }}>{a.resolvedCount}</td>
                      <td style={{ padding: '10px 14px' }}>{a.escalatedCount}</td>
                      <td style={{ padding: '10px 14px' }}>{pct(a.resolutionRatePercent)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {mode === 'overview' && data.treeSummaries?.length > 0 && (
            <div className="card" style={{ ...panel, marginBottom: 20, overflowX: 'auto', padding: 0 }}>
              <h3 style={{ fontSize: 15, margin: 16, color: '#f1f5f9' }}>Trees performance</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, color: '#e2e8f0' }}>
                <thead>
                  <tr style={{ background: '#1a2035', textAlign: 'left' }}>
                    <th style={{ padding: '10px 14px', color: '#94a3b8' }}>Tree</th>
                    <th style={{ padding: '10px 14px', color: '#94a3b8' }}>Sessions</th>
                    <th style={{ padding: '10px 14px', color: '#94a3b8' }}>Resolved</th>
                    <th style={{ padding: '10px 14px', color: '#94a3b8' }}>Resolve %</th>
                  </tr>
                </thead>
                <tbody>
                  {data.treeSummaries.map((t) => (
                    <tr key={t.treeId} style={{ borderTop: '1px solid rgba(148,163,184,0.12)' }}>
                      <td style={{ padding: '10px 14px', fontWeight: 600, color: '#f1f5f9' }}>{t.treeName}</td>
                      <td style={{ padding: '10px 14px' }}>{t.totalSessions}</td>
                      <td style={{ padding: '10px 14px' }}>{t.resolvedCount}</td>
                      <td style={{ padding: '10px 14px' }}>{pct(t.resolutionRatePercent)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {insights.length > 0 && (
            <div className="card" style={{
              background: '#1e1b4b',
              border: '1px solid rgba(129,140,248,0.3)',
              padding: 20
            }}>
              <h3 style={{ fontSize: 15, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8, color: '#e0e7ff' }}>
                <Lightbulb size={18} color="#a5b4fc" /> Insights
              </h3>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.6, color: '#c7d2fe' }}>
                {insights.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
          )}

          <div style={{ marginTop: 16 }}>
            <Link to="/history" style={{ color: '#a5b4fc', fontWeight: 600, fontSize: 14 }}>Open session history →</Link>
          </div>
        </>
      )}
    </div>
  );
}
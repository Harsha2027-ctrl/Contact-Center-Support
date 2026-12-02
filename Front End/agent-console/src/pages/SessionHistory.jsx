import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMySessions, getAllSessions, getSessionById } from '../api/sessions';
import { getPathBySession } from '../api/sessionPaths';
import { getNodesByTree } from '../api/treeNodes';
import { getOptionsByNode } from '../api/nodeOptions';
import {
  History, ArrowLeft, Phone, Ticket, User, GitBranch,
  Search as SearchIcon
} from 'lucide-react';

function outcomeBadge(outcome) {
  const o = (outcome || '').toUpperCase();
  if (o === 'RESOLVED') return { bg: 'rgba(16,185,129,0.2)', color: '#6ee7b7', label: 'Resolved' };
  if (o === 'ESCALATED') return { bg: 'rgba(239,68,68,0.2)', color: '#fca5a5', label: 'Escalated' };
  if (o === 'TRANSFER') return { bg: 'rgba(59,130,246,0.2)', color: '#93c5fd', label: 'Transfer' };
  if (o === 'INCOMPLETE') return { bg: 'rgba(245,158,11,0.2)', color: '#fbbf24', label: 'Incomplete' };
  if (o === 'OPEN') return { bg: 'rgba(148,163,184,0.2)', color: '#94a3b8', label: 'Open' };
  return { bg: 'rgba(148,163,184,0.15)', color: '#94a3b8', label: o || '—' };
}

function formatDt(v) {
  if (!v) return '—';
  try { return new Date(v).toLocaleString(); } catch { return String(v); }
}

export default function SessionHistory() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPERVISOR';

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [pathSteps, setPathSteps] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [optionsByNode, setOptionsByNode] = useState({});
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    const req = isAdmin ? getAllSessions() : getMySessions();
    req
      .then((res) => setSessions(res.data || []))
      .catch(() => setError('Failed to load session history.'))
      .finally(() => setLoading(false));
  }, [isAdmin]);

  const filtered = useMemo(() => {
    let list = sessions;
    if (outcomeFilter !== 'ALL') {
      list = list.filter((s) => (s.outcome || '').toUpperCase() === outcomeFilter);
    }
    const q = filter.trim().toLowerCase();
    if (q) {
      list = list.filter((s) =>
        [s.treeName, s.ticketRef, s.customerPhone, s.customerAccount, s.agentName, String(s.id)]
          .filter(Boolean)
          .some((x) => String(x).toLowerCase().includes(q))
      );
    }
    return list;
  }, [sessions, filter, outcomeFilter]);

  const stats = useMemo(() => ({
    total: sessions.length,
    resolved: sessions.filter((s) => (s.outcome || '').toUpperCase() === 'RESOLVED' || s.resolved).length,
    escalated: sessions.filter((s) => (s.outcome || '').toUpperCase() === 'ESCALATED' || s.escalated).length
  }), [sessions]);

  const openDetail = async (id) => {
    setSelectedId(id);
    setDetailLoading(true);
    setDetail(null);
    setPathSteps([]);
    setNodes([]);
    setOptionsByNode({});
    try {
      const [sessRes, pathRes] = await Promise.all([getSessionById(id), getPathBySession(id)]);
      const s = sessRes.data;
      setDetail(s);
      setPathSteps(pathRes.data || []);
      if (s.treeId) {
        const nodesRes = await getNodesByTree(s.treeId);
        const list = nodesRes.data || [];
        setNodes(list);
        const map = {};
        for (const n of list) {
          if (n.nodeType === 'QUESTION') {
            try {
              map[n.id] = (await getOptionsByNode(n.id)).data || [];
            } catch { map[n.id] = []; }
          } else map[n.id] = [];
        }
        setOptionsByNode(map);
      }
    } catch {
      setError('Failed to load session detail');
    } finally {
      setDetailLoading(false);
    }
  };

  const nodeMap = useMemo(() => {
    const m = {};
    nodes.forEach((n) => { m[n.id] = n; });
    return m;
  }, [nodes]);

  const walkedNodeIds = useMemo(() => {
    const ids = [];
    pathSteps.forEach((step) => {
      if (step.nodeId && !ids.includes(step.nodeId)) ids.push(step.nodeId);
    });
    return ids;
  }, [pathSteps]);

  const previewLevels = useMemo(() => {
    if (!nodes.length) return [];
    const root = nodes.find((n) => n.nodeType === 'QUESTION') || nodes[0];
    if (!root) return [];
    const levels = [];
    const seen = new Set();
    let queue = [root.id];
    seen.add(root.id);
    while (queue.length) {
      levels.push([...queue]);
      const next = [];
      for (const id of queue) {
        for (const o of optionsByNode[id] || []) {
          if (o.nextNodeId && !seen.has(o.nextNodeId) && nodeMap[o.nextNodeId]) {
            seen.add(o.nextNodeId);
            next.push(o.nextNodeId);
          }
        }
      }
      queue = next;
    }
    return levels;
  }, [nodes, optionsByNode, nodeMap]);

  const chosenEdges = useMemo(() => {
    const edges = [];
    for (const step of pathSteps) {
      if (!step.optionSelected) continue;
      const match = (optionsByNode[step.nodeId] || []).find((o) => o.optionLabel === step.optionSelected);
      if (match) edges.push({ fromId: step.nodeId, toId: match.nextNodeId, label: step.optionSelected });
    }
    return edges;
  }, [pathSteps, optionsByNode]);

  const styles = `
    @keyframes histUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
    .hist-hero {
      background: linear-gradient(135deg, #0f172a 0%, #134e4a 40%, #0d9488 100%);
      border-radius: 20px; padding: 28px; color: #fff; margin-bottom: 24px;
      animation: histUp 0.4s ease both; position: relative; overflow: hidden;
      border: 1px solid rgba(45, 212, 191, 0.25);
    }
    .hist-hero::after {
      content:''; position:absolute; right:-50px; top:-50px; width:180px; height:180px;
      background:rgba(255,255,255,0.06); border-radius:50%;
    }
    .hist-row:hover { background: #1a2035 !important; }
  `;

  const panel = {
    background: '#161b2e',
    border: '1px solid rgba(148,163,184,0.14)',
    color: '#f1f5f9'
  };

  if (selectedId) {
    const badge = outcomeBadge(detail?.outcome);
    return (
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <style>{styles}</style>
        <button type="button" onClick={() => { setSelectedId(null); setDetail(null); }} style={{
          display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 16,
          fontSize: 14, fontWeight: 500, color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer'
        }}>
          <ArrowLeft size={16} /> Back to list
        </button>
        {detailLoading && <div className="card" style={{ ...panel, padding: 20 }}>Loading detail…</div>}
        {!detailLoading && detail && (
          <>
            <div className="hist-hero">
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 6, color: '#99f6e4' }}>Session detail</div>
                <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#fff' }}>#{detail.id} · {detail.treeName}</h1>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                  <span style={{ background: 'rgba(255,255,255,0.15)', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 600 }}>
                    {badge.label}
                  </span>
                  {detail.agentName && (
                    <span style={{ background: 'rgba(255,255,255,0.12)', padding: '4px 12px', borderRadius: 999, fontSize: 12 }}>
                      {detail.agentName}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="card" style={{ ...panel, marginBottom: 16, padding: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14, fontSize: 14 }}>
                {[
                  ['Tree', detail.treeName, <GitBranch size={14} key="g" />],
                  ['Agent', detail.agentName || '—', <User size={14} key="u" />],
                  ['Ticket', detail.ticketRef || '—', <Ticket size={14} key="t" />],
                  ['Phone', detail.customerPhone || '—', <Phone size={14} key="p" />],
                  ['Account', detail.customerAccount || '—', null],
                  ['Channel', detail.channel || '—', null],
                  ['Priority', detail.priority || '—', null],
                  ['Started', formatDt(detail.startedAt), null],
                  ['Ended', formatDt(detail.endedAt), null]
                ].map(([label, val, icon]) => (
                  <div key={label}>
                    <div style={{ color: '#94a3b8', fontSize: 11, fontWeight: 600 }}>{label}</div>
                    <div style={{ fontWeight: 600, marginTop: 2, color: '#e2e8f0' }}>{icon} {val}</div>
                  </div>
                ))}
              </div>
              {detail.escalateReason && (
                <div style={{ marginTop: 14, fontSize: 14, color: '#fca5a5' }}>
                  <strong>Escalate reason:</strong> {detail.escalateReason}
                </div>
              )}
              {detail.notes && (
                <div style={{
                  marginTop: 12, padding: 12, background: '#1a2035', borderRadius: 12,
                  fontSize: 14, border: '1px solid rgba(148,163,184,0.12)', color: '#e2e8f0'
                }}>
                  <strong style={{ color: '#f1f5f9' }}>Notes:</strong>
                  <p style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{detail.notes}</p>
                </div>
              )}
            </div>

            <div className="card" style={{ ...panel, marginBottom: 16, padding: 20 }}>
              <h3 style={{ marginTop: 0, fontSize: 15, color: '#f1f5f9' }}>Steps taken</h3>
              {pathSteps.length === 0 ? (
                <div style={{ color: '#94a3b8', fontSize: 14 }}>No path steps logged.</div>
              ) : (
                <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, lineHeight: 1.7, color: '#e2e8f0' }}>
                  {pathSteps.map((step, i) => {
                    const n = nodeMap[step.nodeId];
                    const text = n
                      ? (n.nodeType === 'QUESTION' ? n.questionText : n.resolutionText)
                      : `Node #${step.nodeId}`;
                    return (
                      <li key={step.id || i} style={{ marginBottom: 6 }}>
                        <span style={{ color: '#94a3b8' }}>#{step.nodeId}</span> {text}
                        {step.optionSelected && (
                          <span style={{ color: '#5eead4', fontWeight: 700 }}> → {step.optionSelected}</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <div className="card" style={{ ...panel, padding: 20 }}>
              <h3 style={{ marginTop: 0, fontSize: 15, color: '#f1f5f9' }}>Tree path preview</h3>
              <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 14 }}>Teal = visited · red options = chosen</p>
              <div style={{
                overflow: 'auto', maxHeight: '55vh', padding: 8,
                background: '#0e1322', borderRadius: 12,
                border: '1px solid rgba(148,163,184,0.12)'
              }}>
                {previewLevels.map((levelIds, levelIndex) => (
                  <div key={levelIndex} style={{ marginBottom: 20 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
                      {levelIds.map((id) => {
                        const n = nodeMap[id];
                        if (!n) return null;
                        const walked = walkedNodeIds.includes(id);
                        const isQ = n.nodeType === 'QUESTION';
                        const opts = optionsByNode[id] || [];
                        return (
                          <div key={id} style={{
                            width: 240, borderRadius: 14, padding: 12,
                            border: walked
                              ? (isQ ? '2px solid #2dd4bf' : '2px solid #34d399')
                              : '1px solid rgba(148,163,184,0.2)',
                            background: walked
                              ? (isQ ? '#134e4a' : '#14261f')
                              : '#161b2e',
                            color: '#e2e8f0'
                          }}>
                            <span className={`badge ${isQ ? 'badge-blue' : 'badge-green'}`}>{n.nodeType}</span>
                            <p style={{ fontSize: 13, fontWeight: 600, margin: '8px 0', color: '#f1f5f9' }}>
                              {isQ ? n.questionText : n.resolutionText}
                            </p>
                            {isQ && opts.map((opt) => {
                              const chosen = chosenEdges.some((e) => e.fromId === id && e.toId === opt.nextNodeId);
                              return (
                                <div key={opt.id} style={{
                                  fontSize: 12, padding: '5px 8px', marginBottom: 4, borderRadius: 8,
                                  border: chosen ? '2px solid #f87171' : '1px solid rgba(148,163,184,0.2)',
                                  background: chosen ? 'rgba(239,68,68,0.15)' : '#0e1322',
                                  color: chosen ? '#fecaca' : '#cbd5e1',
                                  fontWeight: chosen ? 700 : 400
                                }}>
                                  {opt.optionLabel}{chosen ? ' ✓' : ''}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                    {levelIndex < previewLevels.length - 1 && (
                      <div style={{ textAlign: 'center', color: '#475569' }}>↓</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <style>{styles}</style>
      <div className="hist-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <History size={28} />
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#fff' }}>Session history</h1>
          </div>
          <p style={{ margin: 0, opacity: 0.9, fontSize: 14, color: '#ccfbf1' }}>
            {isAdmin
              ? 'All agents · customers · outcomes · path replay'
              : 'Your sessions · customers · outcomes · path replay'}
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: '10px 14px' }}>
              <div style={{ fontSize: 11, opacity: 0.85 }}>Total</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{stats.total}</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: '10px 14px' }}>
              <div style={{ fontSize: 11, opacity: 0.85 }}>Resolved</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{stats.resolved}</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: '10px 14px' }}>
              <div style={{ fontSize: 11, opacity: 0.85 }}>Escalated</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{stats.escalated}</div>
            </div>
          </div>
        </div>
      </div>

      <Link to="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#94a3b8', marginBottom: 16 }}>
        <ArrowLeft size={16} /> Dashboard
      </Link>

      <div className="card" style={{
        ...panel, marginBottom: 16, padding: 16,
        display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center'
      }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <SearchIcon size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#94a3b8' }} />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter ticket, phone, tree, agent…"
            style={{ width: '100%', paddingLeft: 36 }}
          />
        </div>
        <select value={outcomeFilter} onChange={(e) => setOutcomeFilter(e.target.value)}>
          <option value="ALL">All outcomes</option>
          <option value="RESOLVED">Resolved</option>
          <option value="ESCALATED">Escalated</option>
          <option value="TRANSFER">Transfer</option>
          <option value="INCOMPLETE">Incomplete</option>
          <option value="OPEN">Open</option>
        </select>
      </div>

      {error && (
        <div style={{
          background: 'rgba(239,68,68,0.15)', color: '#fca5a5', padding: 12,
          borderRadius: 12, marginBottom: 12, border: '1px solid rgba(239,68,68,0.3)'
        }}>{error}</div>
      )}

      {loading ? (
        <div className="card" style={{ ...panel, padding: 20 }}>Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ ...panel, padding: 20, color: '#94a3b8' }}>No sessions match.</div>
      ) : (
        <div className="card" style={{ ...panel, overflowX: 'auto', padding: 0 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, color: '#e2e8f0' }}>
            <thead>
              <tr style={{ background: '#1a2035', textAlign: 'left' }}>
                <th style={{ padding: '12px 14px', color: '#94a3b8' }}>ID</th>
                {isAdmin && <th style={{ padding: '12px 14px', color: '#94a3b8' }}>Agent</th>}
                <th style={{ padding: '12px 14px', color: '#94a3b8' }}>Tree</th>
                <th style={{ padding: '12px 14px', color: '#94a3b8' }}>Ticket</th>
                <th style={{ padding: '12px 14px', color: '#94a3b8' }}>Phone</th>
                <th style={{ padding: '12px 14px', color: '#94a3b8' }}>Priority</th>
                <th style={{ padding: '12px 14px', color: '#94a3b8' }}>Outcome</th>
                <th style={{ padding: '12px 14px', color: '#94a3b8' }}>Started</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const b = outcomeBadge(s.outcome);
                return (
                  <tr
                    key={s.id}
                    className="hist-row"
                    onClick={() => openDetail(s.id)}
                    style={{ borderTop: '1px solid rgba(148,163,184,0.12)', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#f1f5f9' }}>#{s.id}</td>
                    {isAdmin && <td style={{ padding: '12px 14px' }}>{s.agentName || '—'}</td>}
                    <td style={{ padding: '12px 14px' }}>{s.treeName || '—'}</td>
                    <td style={{ padding: '12px 14px' }}>{s.ticketRef || '—'}</td>
                    <td style={{ padding: '12px 14px' }}>{s.customerPhone || '—'}</td>
                    <td style={{ padding: '12px 14px' }}>{s.priority || '—'}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{
                        padding: '3px 10px', borderRadius: 999, fontSize: 11,
                        fontWeight: 700, background: b.bg, color: b.color
                      }}>{b.label}</span>
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>{formatDt(s.startedAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
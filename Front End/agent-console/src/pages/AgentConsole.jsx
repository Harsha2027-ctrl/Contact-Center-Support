import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { getPublishedTrees } from '../api/trees';
import { getNodesByTree } from '../api/treeNodes';
import { getOptionsByNode } from '../api/nodeOptions';
import { startSession, completeSession } from '../api/sessions';
import { logStep } from '../api/sessionPaths';
import {
  Headphones, Play, CheckCircle, AlertTriangle, RotateCcw, GitBranch,
  Clock, Star, Copy, ChevronLeft, Phone, Ticket, MessageSquare,
  List, LayoutGrid, History, Zap, Shield
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const BOX_W = 280;
const BOX_H = 150;
const GAP_X = 100;
const GAP_Y = 150;

const FAV_KEY = 'pathora_favorite_trees';
const RECENT_KEY = 'pathora_recent_sessions';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* ignore */ }
}

export default function AgentConsole() {
  const [trees, setTrees] = useState([]);
  const [selectedTreeId, setSelectedTreeId] = useState('');
  const [ticketRef, setTicketRef] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAccount, setCustomerAccount] = useState('');
  const [channel, setChannel] = useState('CALL');
  const [priority, setPriority] = useState('NORMAL');

  const [session, setSession] = useState(null);
  const [allNodes, setAllNodes] = useState([]);
  const [optionsByNode, setOptionsByNode] = useState({});
  const [currentNodeId, setCurrentNodeId] = useState(null);
  const [visitedNodeIds, setVisitedNodeIds] = useState([]);
  const [selectedEdges, setSelectedEdges] = useState([]);
  const [notes, setNotes] = useState('');
  const [escalateReason, setEscalateReason] = useState('');
  const [outcomeMode, setOutcomeMode] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [structureLoading, setStructureLoading] = useState(false);
  const [viewMode, setViewMode] = useState('flowchart');
  const [seconds, setSeconds] = useState(0);
  const [favorites, setFavorites] = useState(() => loadJson(FAV_KEY, []));
  const [recent, setRecent] = useState(() => loadJson(RECENT_KEY, []));

  const location = useLocation();
  const navigate = useNavigate();
  const cameFromSearch = location.state?.treeId != null;
  const timerRef = useRef(null);

  useEffect(() => {
    getPublishedTrees()
      .then((res) => {
        setTrees(res.data || []);
        if (location.state?.treeId) setSelectedTreeId(String(location.state.treeId));
      })
      .catch(() => setError('Failed to load trees'));
  }, [location.state]);

  useEffect(() => {
    if (!selectedTreeId) {
      setAllNodes([]);
      setOptionsByNode({});
      return;
    }
    let cancelled = false;
    (async () => {
      setStructureLoading(true);
      setError('');
      try {
        const nodesRes = await getNodesByTree(selectedTreeId);
        const nodes = nodesRes.data || [];
        if (cancelled) return;
        setAllNodes(nodes);
        const optMap = {};
        for (const n of nodes) {
          if (n.nodeType === 'QUESTION') {
            try {
              const optRes = await getOptionsByNode(n.id);
              optMap[n.id] = optRes.data || [];
            } catch {
              optMap[n.id] = [];
            }
          } else optMap[n.id] = [];
        }
        if (!cancelled) setOptionsByNode(optMap);
      } catch {
        if (!cancelled) setError('Failed to load tree structure');
      } finally {
        if (!cancelled) setStructureLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedTreeId]);

  useEffect(() => {
    if (!session) {
      setSeconds(0);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [session]);

  const rootNode = useMemo(() => {
    if (!allNodes.length) return null;
    return allNodes.find((n) => n.nodeType === 'QUESTION') || allNodes[0];
  }, [allNodes]);

  const nodeMap = useMemo(() => {
    const m = {};
    allNodes.forEach((n) => { m[n.id] = n; });
    return m;
  }, [allNodes]);

  const levels = useMemo(() => {
    if (!rootNode) return [];
    const levelList = [];
    const seen = new Set();
    let queue = [rootNode.id];
    seen.add(rootNode.id);
    while (queue.length) {
      levelList.push([...queue]);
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
    return levelList;
  }, [rootNode, optionsByNode, nodeMap]);

  const positions = useMemo(() => {
    const pos = {};
    let maxRowWidth = 0;
    levels.forEach((ids) => {
      const totalW = ids.length * BOX_W + (ids.length - 1) * GAP_X;
      maxRowWidth = Math.max(maxRowWidth, totalW);
    });
    const canvasW = Math.max(1100, maxRowWidth + 80);
    levels.forEach((ids, row) => {
      const totalW = ids.length * BOX_W + (ids.length - 1) * GAP_X;
      const startX = Math.max(40, (canvasW - totalW) / 2);
      ids.forEach((id, col) => {
        pos[id] = { x: startX + col * (BOX_W + GAP_X), y: 40 + row * (BOX_H + GAP_Y) };
      });
    });
    return pos;
  }, [levels]);

  const canvasSize = useMemo(() => {
    let maxX = 1100, maxY = 500;
    Object.values(positions).forEach((p) => {
      maxX = Math.max(maxX, p.x + BOX_W + 80);
      maxY = Math.max(maxY, p.y + BOX_H + 80);
    });
    return { w: maxX, h: maxY };
  }, [positions]);

  const fitScale = useMemo(() => {
    if (typeof window === 'undefined') return 1;
    const availW = Math.min(window.innerWidth - 80, 1200);
    return Math.min(1, availW / canvasSize.w);
  }, [canvasSize.w]);

  const allEdges = useMemo(() => {
    const edges = [];
    const byFrom = {};
    Object.entries(optionsByNode).forEach(([fromId, opts]) => {
      byFrom[fromId] = opts.filter((o) => o.nextNodeId && positions[fromId] && positions[o.nextNodeId]);
    });
    Object.entries(byFrom).forEach(([fromId, opts]) => {
      opts.forEach((o, i) => {
        const count = opts.length;
        const labelOffsetX = count === 1 ? 0 : (i - (count - 1) / 2) * 70;
        edges.push({
          fromId: Number(fromId),
          toId: o.nextNodeId,
          label: o.optionLabel,
          optionId: o.id,
          labelOffsetX
        });
      });
    });
    return edges;
  }, [optionsByNode, positions]);

  const isEdgeOnPath = (fromId, toId) =>
    selectedEdges.some((e) => e.fromId === fromId && e.toId === toId);

  const getPathOrder = useCallback(() => {
    if (!rootNode) return [];
    const order = [rootNode.id];
    let cur = rootNode.id;
    const used = new Set();
    while (true) {
      const edge = selectedEdges.find((e) => e.fromId === cur && !used.has(`${e.fromId}-${e.toId}`));
      if (!edge) break;
      used.add(`${edge.fromId}-${edge.toId}`);
      order.push(edge.toId);
      cur = edge.toId;
    }
    return order;
  }, [rootNode, selectedEdges]);

  const breadcrumb = useMemo(() => {
    const order = getPathOrder();
    return order.map((id, i) => {
      const n = nodeMap[id];
      const edge = i > 0 ? selectedEdges.find((e) => e.toId === id && e.fromId === order[i - 1]) : null;
      return {
        id,
        label: n
          ? n.nodeType === 'QUESTION'
            ? (n.questionText || 'Question').slice(0, 40)
            : (n.resolutionText || 'Leaf').slice(0, 40)
          : `#${id}`,
        via: edge?.label
      };
    });
  }, [getPathOrder, nodeMap, selectedEdges]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const toggleFavorite = (treeId) => {
    const id = String(treeId);
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveJson(FAV_KEY, next);
      return next;
    });
  };

  const pushRecent = (entry) => {
    setRecent((prev) => {
      const next = [entry, ...prev.filter((r) => r.sessionId !== entry.sessionId)].slice(0, 8);
      saveJson(RECENT_KEY, next);
      return next;
    });
  };

  const handleStartSession = async () => {
    if (!selectedTreeId || !rootNode) {
      setError(!selectedTreeId ? 'Please select a decision tree' : 'This tree has no nodes yet');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const sessionRes = await startSession({
        treeId: Number(selectedTreeId),
        ticketRef: ticketRef || null,
        customerPhone: customerPhone || null,
        customerAccount: customerAccount || null,
        channel,
        priority
      });
      setSession(sessionRes.data);
      setCurrentNodeId(rootNode.id);
      setVisitedNodeIds([rootNode.id]);
      setSelectedEdges([]);
      setNotes('');
      setEscalateReason('');
      setOutcomeMode(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start session');
    } finally {
      setLoading(false);
    }
  };

  const handleOptionClick = async (fromNodeId, option) => {
    if (!session) return;
    const pathOrder = getPathOrder();
    const onPath = pathOrder.includes(fromNodeId) || fromNodeId === currentNodeId;
    if (!onPath) return;
    const node = nodeMap[fromNodeId];
    if (!node || node.nodeType !== 'QUESTION') return;

    setLoading(true);
    setError('');
    try {
      await logStep(session.id, fromNodeId, option.optionLabel);
      const idx = pathOrder.indexOf(fromNodeId);
      const keptEdges =
        idx <= 0
          ? []
          : selectedEdges.filter((e) => {
              const fromIdx = pathOrder.indexOf(e.fromId);
              return fromIdx !== -1 && fromIdx < idx;
            });
      const nextId = option.nextNodeId;
      const newEdges = [...keptEdges, { fromId: fromNodeId, toId: nextId, label: option.optionLabel }];
      const keptVisited = idx <= 0 ? [fromNodeId] : pathOrder.slice(0, idx + 1);
      const newVisited = keptVisited.includes(nextId) ? keptVisited : [...keptVisited, nextId];
      setSelectedEdges(newEdges);
      setVisitedNodeIds(newVisited);
      setCurrentNodeId(nextId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to move to next node');
    } finally {
      setLoading(false);
    }
  };

  const handleBackStep = () => {
    if (!session || selectedEdges.length === 0) return;
    const pathOrder = getPathOrder();
    if (pathOrder.length < 2) return;
    const newEdges = selectedEdges.slice(0, -1);
    const newOrder = pathOrder.slice(0, -1);
    setSelectedEdges(newEdges);
    setVisitedNodeIds(newOrder);
    setCurrentNodeId(newOrder[newOrder.length - 1]);
  };

  const endLocal = (status) => {
    pushRecent({
      sessionId: session?.id,
      treeName: session?.treeName || selectedTree?.name,
      ticketRef: ticketRef || session?.ticketRef,
      status,
      seconds,
      at: new Date().toISOString()
    });
    setSession(null);
    setCurrentNodeId(null);
    setVisitedNodeIds([]);
    setSelectedEdges([]);
    setNotes('');
    setEscalateReason('');
    setOutcomeMode(null);
    setTicketRef('');
    setCustomerPhone('');
    setCustomerAccount('');
  };

  const finishSession = async (outcome, extra = {}) => {
    try {
      await completeSession(session.id, {
        outcome,
        notes: notes || null,
        escalateReason: extra.escalateReason || null
      });
      endLocal(outcome);
      alert(`Session saved as ${outcome}`);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to save session as ${outcome}`);
    }
  };

  const handleResolve = () => finishSession('RESOLVED');
  const handleEscalate = async () => {
    if (!escalateReason.trim()) {
      setError('Select an escalate reason');
      return;
    }
    await finishSession('ESCALATED', { escalateReason });
  };
  const handleTransfer = () => finishSession('TRANSFER');
  const handleIncomplete = () => {
    if (!window.confirm('Mark session incomplete (customer dropped)?')) return;
    finishSession('INCOMPLETE');
  };

  const copyResolution = () => {
    const text = currentNode?.resolutionText || '';
    const block = [
      text,
      '',
      ticketRef && `Ticket: ${ticketRef}`,
      customerPhone && `Phone: ${customerPhone}`,
      customerAccount && `Account: ${customerAccount}`,
      notes && `Agent notes: ${notes}`,
      `Path: ${breadcrumb.map((b) => (b.via ? `${b.via} → ${b.label}` : b.label)).join(' → ')}`
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard?.writeText(block).then(
      () => alert('Resolution copied to clipboard'),
      () => alert('Could not copy')
    );
  };

  const reset = () => {
    if (session && !window.confirm('End current session without saving outcome?')) return;
    endLocal('ABANDONED');
  };

  const currentNode = currentNodeId ? nodeMap[currentNodeId] : null;
  const isLeaf = currentNode?.nodeType === 'LEAF';
  const selectedTree = trees.find((t) => String(t.id) === String(selectedTreeId));
  const currentOptions = currentNodeId ? optionsByNode[currentNodeId] || [] : [];

  useEffect(() => {
    if (!session || isLeaf) return;
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= currentOptions.length) {
        e.preventDefault();
        handleOptionClick(currentNodeId, currentOptions[num - 1]);
      }
      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        handleBackStep();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (!session || !isLeaf) return;
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleResolve();
      }
      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        setOutcomeMode('escalate');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const getNodeStyle = (id) => {
    const n = nodeMap[id];
    const isCurrent = session && currentNodeId === id;
    const isVisited = visitedNodeIds.includes(id);
    const isFinalLeaf = isCurrent && n?.nodeType === 'LEAF';
    if (isFinalLeaf) {
      return {
        border: '3px solid #34d399',
        background: '#14261f',
        boxShadow: '0 0 0 4px rgba(52,211,153,0.2)',
        color: '#e2e8f0'
      };
    }
    if (isCurrent) {
      return {
        border: '3px solid #818cf8',
        background: '#1e1b4b',
        boxShadow: '0 0 0 4px rgba(129,140,248,0.25)',
        animation: 'pulseGlow 1.8s ease-in-out infinite',
        color: '#e2e8f0'
      };
    }
    if (isVisited) {
      return {
        border: '2px solid #6366f1',
        background: '#1a2035',
        color: '#e2e8f0'
      };
    }
    return {
      border: '1px solid rgba(148,163,184,0.2)',
      background: '#161b2e',
      color: '#e2e8f0'
    };
  };

  const sortedTrees = useMemo(() => {
    const fav = trees.filter((t) => favorites.includes(String(t.id)));
    const rest = trees.filter((t) => !favorites.includes(String(t.id)));
    return [...fav, ...rest];
  }, [trees, favorites]);

  return (
    <div style={{ width: '100%', maxWidth: 1200, margin: '0 auto' }}>
      <style>{`
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 0 4px rgba(129,140,248,0.25); }
          50% { box-shadow: 0 0 0 8px rgba(129,140,248,0.08); }
        }
        @keyframes dashFlow { to { stroke-dashoffset: -28; } }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .ac-fade { animation: fadeUp 0.4s ease both; }
        .tree-card {
          transition: border-color 0.15s ease, background 0.15s ease;
          cursor: pointer;
        }
        .tree-card:hover {
          border-color: rgba(139, 92, 246, 0.5) !important;
          background: #1e2540 !important;
        }
        .tree-card.selected {
          border-color: #8b5cf6 !important;
          background: #1e1b4b !important;
          box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.3);
        }
        .option-btn-live { transition: background 0.15s ease, border-color 0.15s ease; }
        .option-btn-live:not(:disabled):hover {
          border-color: #818cf8 !important;
          background: #1e1b4b !important;
        }
        .start-hero {
          background: linear-gradient(135deg, #1e1b4b 0%, #4c1d95 50%, #7c3aed 100%);
          border-radius: 20px;
          padding: 28px 28px 24px;
          color: white;
          margin-bottom: 24px;
          position: relative;
          overflow: hidden;
          border: 1px solid rgba(139, 92, 246, 0.35);
        }
        .start-hero::after {
          content: '';
          position: absolute;
          right: -40px; top: -40px;
          width: 180px; height: 180px;
          background: rgba(255,255,255,0.08);
          border-radius: 50%;
        }
        .ac-panel {
          background: #161b2e !important;
          border: 1px solid rgba(148,163,184,0.14) !important;
          color: #f1f5f9 !important;
        }
      `}</style>

      {!session && (
        <div className="ac-fade">
          <div className="start-hero">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, position: 'relative', zIndex: 1 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 12, background: 'rgba(255,255,255,0.15)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Headphones size={24} />
                  </div>
                  <div>
                    <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, color: '#fff' }}>Agent Console</h1>
                    <p style={{ margin: 0, opacity: 0.9, fontSize: 14, color: '#e9d5ff' }}>Guided decision trees for live support</p>
                  </div>
                </div>
                <p style={{ margin: '12px 0 0', opacity: 0.85, fontSize: 14, maxWidth: 520, lineHeight: 1.5, color: '#ddd6fe' }}>
                  Pick a published tree, capture customer context, then walk the flowchart with the caller.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: '10px 14px', fontSize: 13, color: '#fff' }}>
                  <Zap size={14} style={{ verticalAlign: 'middle' }} /> {trees.length} trees live
                </div>
                <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: '10px 14px', fontSize: 13, color: '#fff' }}>
                  <Shield size={14} style={{ verticalAlign: 'middle' }} /> Session tracked
                </div>
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            {cameFromSearch ? (
              <button type="button" onClick={() => navigate(-1)} style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 500,
                color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer', padding: 0
              }}>
                <ArrowLeft size={16} /> Back to Search
              </button>
            ) : (
              <Link to="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 500, color: '#94a3b8' }}>
                <ArrowLeft size={16} /> Back to Dashboard
              </Link>
            )}
          </div>

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.15)', color: '#fca5a5', padding: 14, borderRadius: 12,
              marginBottom: 16, border: '1px solid rgba(239,68,68,0.3)'
            }}>
              {error}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: 20 }}>
            <div className="card ac-panel" style={{ margin: 0, padding: 20 }}>
              <h3 style={{ margin: '0 0 6px', display: 'flex', alignItems: 'center', gap: 8, color: '#f1f5f9' }}>
                <GitBranch size={18} color="#a5b4fc" /> Choose decision tree
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: 13, color: '#94a3b8' }}>
                Click a card or use the list. Star favorites for faster access.
              </p>

              {trees.length === 0 ? (
                <div style={{
                  padding: 24, textAlign: 'center', color: '#94a3b8',
                  background: '#0e1322', borderRadius: 12, border: '1px solid rgba(148,163,184,0.12)'
                }}>
                  No published trees yet. Publish one in Admin.
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                  gap: 12,
                  maxHeight: 340,
                  overflowY: 'auto',
                  paddingRight: 4
                }}>
                  {sortedTrees.map((tree) => {
                    const selected = String(tree.id) === String(selectedTreeId);
                    const fav = favorites.includes(String(tree.id));
                    return (
                      <div
                        key={tree.id}
                        className={`tree-card ${selected ? 'selected' : ''}`}
                        onClick={() => setSelectedTreeId(String(tree.id))}
                        style={{
                          border: '1px solid rgba(148,163,184,0.18)',
                          borderRadius: 14,
                          padding: 14,
                          background: '#1a2035'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span className="badge badge-blue" style={{ fontSize: 11 }}>
                            {tree.categoryName || 'Tree'}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); toggleFavorite(tree.id); }}
                            style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0 }}
                            title="Favorite"
                          >
                            <Star size={16} fill={fav ? '#f59e0b' : 'none'} color="#f59e0b" />
                          </button>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: '#f8fafc', lineHeight: 1.35 }}>
                          {tree.name}
                        </div>
                        {selected && (
                          <div style={{ marginTop: 8, fontSize: 12, color: '#a5b4fc', fontWeight: 600 }}>
                            Selected ✓
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card ac-panel" style={{ margin: 0, padding: 20 }}>
              <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8, color: '#f1f5f9' }}>
                <Play size={18} color="#a5b4fc" /> Customer context
              </h3>

              <div style={{ display: 'grid', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                    <Ticket size={12} style={{ verticalAlign: 'middle' }} /> Ticket ID
                  </label>
                  <input value={ticketRef} onChange={(e) => setTicketRef(e.target.value)} placeholder="TKT-12345" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                    <Phone size={12} style={{ verticalAlign: 'middle' }} /> Customer phone
                  </label>
                  <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="10-digit mobile" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Account number</label>
                  <input value={customerAccount} onChange={(e) => setCustomerAccount(e.target.value)} placeholder="Optional" style={{ width: '100%' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Channel</label>
                    <select value={channel} onChange={(e) => setChannel(e.target.value)} style={{ width: '100%' }}>
                      <option value="CALL">Call</option>
                      <option value="CHAT">Chat</option>
                      <option value="EMAIL">Email</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Priority</label>
                    <select value={priority} onChange={(e) => setPriority(e.target.value)} style={{ width: '100%' }}>
                      <option value="NORMAL">Normal</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStartSession}
                  disabled={loading || structureLoading || !selectedTreeId}
                  className="btn-primary"
                  style={{
                    width: '100%', marginTop: 8, padding: '14px 20px', fontSize: 15,
                    background: selectedTreeId ? 'linear-gradient(135deg, #4f46e5, #7c3aed)' : undefined,
                    border: 'none'
                  }}
                >
                  <Play size={18} />
                  {loading ? 'Starting…' : structureLoading ? 'Loading tree…' : 'Start session'}
                </button>
                {selectedTree && (
                  <p style={{ margin: 0, fontSize: 12, color: '#94a3b8', textAlign: 'center' }}>
                    Ready: <strong style={{ color: '#e2e8f0' }}>{selectedTree.name}</strong>
                    {structureLoading ? ' · loading nodes…' : allNodes.length ? ` · ${allNodes.length} nodes` : ''}
                  </p>
                )}
              </div>
            </div>
          </div>

          {recent.length > 0 && (
            <div className="card ac-panel" style={{ marginTop: 20 }}>
              <h4 style={{ margin: '0 0 12px', fontSize: 14, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
                <History size={14} /> Recent sessions (this browser)
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {recent.map((r, i) => (
                  <div key={i} style={{
                    fontSize: 12, color: '#cbd5e1', padding: '10px 12px',
                    background: '#1a2035', borderRadius: 10,
                    border: '1px solid rgba(148,163,184,0.14)'
                  }}>
                    <strong style={{ color: '#f1f5f9' }}>#{r.sessionId}</strong> · {r.treeName}
                    <div style={{ marginTop: 4, color: '#94a3b8' }}>
                      {r.status} · {r.ticketRef || 'no ticket'} · {Math.floor((r.seconds || 0) / 60)}m
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {session && (
        <div className="ac-fade">
          <h1 className="page-title" style={{ marginBottom: 8, color: '#f1f5f9' }}>
            <Headphones size={28} color="#a5b4fc" /> Live session
          </h1>
          <div style={{ marginBottom: 12 }}>
            <Link to="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 500, color: '#94a3b8' }}>
              <ArrowLeft size={16} /> Dashboard
            </Link>
          </div>

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.15)', color: '#fca5a5', padding: 12, borderRadius: 10,
              marginBottom: 12, border: '1px solid rgba(239,68,68,0.3)'
            }}>{error}</div>
          )}

          <div style={{
            display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center',
            marginBottom: 12, padding: 14, borderRadius: 14,
            background: '#1e1b4b',
            border: '1px solid rgba(129,140,248,0.3)'
          }}>
            <span className="badge badge-blue">Session #{session.id}</span>
            <span className="badge badge-green">{session.treeName || selectedTree?.name}</span>
            {ticketRef && <span className="badge badge-yellow">Ticket: {ticketRef}</span>}
            <span className="badge badge-blue">{channel}</span>
            {priority === 'HIGH' && <span className="badge" style={{ background: 'rgba(239,68,68,0.2)', color: '#fca5a5' }}>HIGH</span>}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, color: '#a5b4fc', marginLeft: 4 }}>
              <Clock size={16} /> {formatTime(seconds)}
            </span>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
              <button type="button" className="btn-outline" onClick={() => setViewMode(viewMode === 'flowchart' ? 'compact' : 'flowchart')}>
                {viewMode === 'flowchart' ? <List size={16} /> : <LayoutGrid size={16} />}
                {viewMode === 'flowchart' ? 'Compact' : 'Flowchart'}
              </button>
              <button type="button" className="btn-outline" onClick={handleBackStep} disabled={selectedEdges.length === 0}>
                <ChevronLeft size={16} /> Back
              </button>
            </div>
          </div>

          <div style={{
            marginBottom: 14, padding: '12px 14px', background: '#161b2e', borderRadius: 12,
            fontSize: 13, lineHeight: 1.5, color: '#c7d2fe',
            border: '1px solid rgba(129,140,248,0.2)'
          }}>
            <strong style={{ color: '#e0e7ff' }}>Path: </strong>
            {breadcrumb.map((b, i) => (
              <span key={b.id}>
                {i > 0 && <span style={{ color: '#818cf8' }}> →{b.via ? ` (${b.via}) → ` : ' → '}</span>}
                <span style={{ fontWeight: currentNodeId === b.id ? 700 : 500, color: currentNodeId === b.id ? '#f1f5f9' : '#cbd5e1' }}>{b.label}</span>
              </span>
            ))}
          </div>

          <p style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>
            Shortcuts: <strong style={{ color: '#94a3b8' }}>1–9</strong> options · <strong style={{ color: '#94a3b8' }}>B</strong> back · leaf <strong style={{ color: '#94a3b8' }}>R</strong> resolve · <strong style={{ color: '#94a3b8' }}>E</strong> escalate
          </p>

          {viewMode === 'compact' && currentNode && (
            <div className="card ac-panel" style={{ marginBottom: 16 }}>
              <span className={`badge ${isLeaf ? 'badge-green' : 'badge-blue'}`}>{currentNode.nodeType}</span>
              <h3 style={{ margin: '12px 0', fontSize: 18, color: '#f1f5f9' }}>
                {isLeaf ? currentNode.resolutionText : currentNode.questionText}
              </h3>
              {!isLeaf && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {currentOptions.map((opt, idx) => (
                    <button
                      key={opt.id}
                      className="option-btn-live"
                      disabled={loading}
                      onClick={() => handleOptionClick(currentNodeId, opt)}
                      style={{
                        textAlign: 'left', padding: '12px 14px', borderRadius: 10,
                        border: '1px solid rgba(148,163,184,0.2)', background: '#1a2035',
                        cursor: 'pointer', fontWeight: 600, color: '#e2e8f0'
                      }}
                    >
                      {idx + 1}. {opt.optionLabel}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {selectedTreeId && allNodes.length > 0 && viewMode === 'flowchart' && (
            <div className="card ac-panel" style={{ marginBottom: 16, overflow: 'hidden' }}>
              <h3 style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#f1f5f9' }}>
                <GitBranch size={18} color="#a5b4fc" /> Decision tree
              </h3>
              <div style={{
                width: '100%', height: 'min(55vh, 560px)',
                overflow: 'auto', borderRadius: 12,
                border: '1px solid rgba(148,163,184,0.14)', background: '#0e1322'
              }}>
                <div style={{
                  width: canvasSize.w, height: canvasSize.h,
                  transformOrigin: 'top center', transform: `scale(${fitScale})`, margin: '0 auto'
                }}>
                  <div style={{ position: 'relative', width: canvasSize.w, height: canvasSize.h }}>
                    <svg width={canvasSize.w} height={canvasSize.h} style={{ position: 'absolute', pointerEvents: 'none' }}>
                      <defs>
                        <marker id="arrowGray" markerWidth="10" markerHeight="10" refX="8" refY="4" orient="auto">
                          <path d="M0,0 L8,4 L0,8 Z" fill="#64748b" />
                        </marker>
                        <marker id="arrowRed" markerWidth="10" markerHeight="10" refX="8" refY="4" orient="auto">
                          <path d="M0,0 L8,4 L0,8 Z" fill="#f87171" />
                        </marker>
                      </defs>
                      {allEdges.map((edge) => {
                        const from = positions[edge.fromId];
                        const to = positions[edge.toId];
                        if (!from || !to) return null;
                        const x1 = from.x + BOX_W / 2, y1 = from.y + BOX_H;
                        const x2 = to.x + BOX_W / 2, y2 = to.y;
                        const midY = y1 + (y2 - y1) * 0.45;
                        const onPath = isEdgeOnPath(edge.fromId, edge.toId);
                        const path = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
                        const labelX = (x1 + x2) / 2 + (edge.labelOffsetX || 0);
                        return (
                          <g key={`${edge.fromId}-${edge.toId}-${edge.optionId}`}>
                            <path
                              d={path} fill="none"
                              stroke={onPath ? '#f87171' : '#475569'}
                              strokeWidth={onPath ? 3.5 : 2}
                              strokeDasharray={onPath ? '10 8' : '6 5'}
                              markerEnd={onPath ? 'url(#arrowRed)' : 'url(#arrowGray)'}
                              style={onPath ? { animation: 'dashFlow 0.8s linear infinite' } : undefined}
                            />
                            <text x={labelX} y={midY - 4} textAnchor="middle" fontSize="12"
                              fill={onPath ? '#fca5a5' : '#94a3b8'} fontWeight={onPath ? 700 : 600}>
                              {edge.label.length > 20 ? edge.label.slice(0, 18) + '…' : edge.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                    {allNodes.map((n) => {
                      const p = positions[n.id];
                      if (!p) return null;
                      const style = getNodeStyle(n.id);
                      const opts = optionsByNode[n.id] || [];
                      const isQ = n.nodeType === 'QUESTION';
                      const onPath = session && (visitedNodeIds.includes(n.id) || currentNodeId === n.id);
                      const canClick = onPath && isQ && !loading;
                      return (
                        <div key={n.id} style={{
                          position: 'absolute', left: p.x, top: p.y, width: BOX_W,
                          minHeight: BOX_H - 24, borderRadius: 14, padding: 12, zIndex: 2, ...style
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                            <span className={`badge ${isQ ? 'badge-blue' : 'badge-green'}`}>{n.nodeType}</span>
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>#{n.id}</span>
                          </div>
                          <p style={{ fontSize: 13, fontWeight: 600, margin: '0 0 8px', lineHeight: 1.35, color: '#f1f5f9' }}>
                            {isQ ? n.questionText : n.resolutionText}
                          </p>
                          {isQ && opts.map((opt) => {
                            const chosen = isEdgeOnPath(n.id, opt.nextNodeId);
                            return (
                              <button
                                key={opt.id}
                                className="option-btn-live"
                                disabled={!canClick}
                                onClick={() => handleOptionClick(n.id, opt)}
                                style={{
                                  display: 'block', width: '100%', textAlign: 'left', fontSize: 12,
                                  padding: '6px 8px', marginBottom: 4, borderRadius: 8,
                                  border: chosen ? '2px solid #f87171' : '1px solid rgba(148,163,184,0.2)',
                                  background: chosen ? 'rgba(239,68,68,0.15)' : canClick ? '#0e1322' : '#12182b',
                                  color: chosen ? '#fecaca' : '#cbd5e1',
                                  cursor: canClick ? 'pointer' : 'default', fontWeight: chosen ? 700 : 500
                                }}
                              >
                                {opt.optionLabel}{chosen ? ' ✓' : ''}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="card ac-panel" style={{ marginBottom: 16 }}>
            <h4 style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6, color: '#f1f5f9' }}>
              <MessageSquare size={16} /> Agent notes
            </h4>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Notes for QA / CRM…"
              style={{ width: '100%', marginBottom: 10 }}
            />
            {currentNode && !isLeaf && (
              <div style={{
                fontSize: 13, padding: 10, background: '#1c1830', borderRadius: 8,
                border: '1px solid rgba(251,191,36,0.25)', color: '#fde68a'
              }}>
                <strong>Talk track:</strong> Ask clearly — “{currentNode.questionText}”
              </div>
            )}
          </div>

          {isLeaf && (
            <div className="card ac-panel" style={{ marginBottom: 16, border: '2px solid #34d399' }}>
              <h3 style={{ color: '#6ee7b7', marginBottom: 10 }}>Final resolution</h3>
              <p style={{ whiteSpace: 'pre-wrap', fontSize: 16, marginBottom: 14, color: '#e2e8f0' }}>{currentNode?.resolutionText}</p>
              <button type="button" className="btn-outline" onClick={copyResolution} style={{ marginBottom: 14 }}>
                <Copy size={16} /> Copy resolution + path
              </button>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <button onClick={handleResolve} className="btn-success"><CheckCircle size={16} /> Resolve (R)</button>
                <button onClick={() => setOutcomeMode(outcomeMode === 'escalate' ? null : 'escalate')} className="btn-danger">
                  <AlertTriangle size={16} /> Escalate (E)
                </button>
                <button type="button" className="btn-outline" onClick={handleTransfer}>Transfer</button>
                <button type="button" className="btn-outline" onClick={handleIncomplete}>Incomplete</button>
              </div>
              {outcomeMode === 'escalate' && (
                <div style={{
                  padding: 12, background: 'rgba(239,68,68,0.12)', borderRadius: 10,
                  border: '1px solid rgba(239,68,68,0.25)'
                }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: '#fca5a5' }}>Escalate reason *</label>
                  <select value={escalateReason} onChange={(e) => setEscalateReason(e.target.value)} style={{ width: '100%', marginTop: 6, marginBottom: 10 }}>
                    <option value="">Select reason…</option>
                    <option value="Billing dispute">Billing dispute</option>
                    <option value="Network / technical">Network / technical</option>
                    <option value="Policy exception">Policy exception</option>
                    <option value="Fraud suspected">Fraud suspected</option>
                    <option value="Customer request supervisor">Customer request supervisor</option>
                    <option value="Other">Other</option>
                  </select>
                  <button type="button" className="btn-danger" onClick={handleEscalate}>Confirm escalate</button>
                </div>
              )}
            </div>
          )}

          <button onClick={reset} className="btn-outline">
            <RotateCcw size={16} /> End session / start new
          </button>
        </div>
      )}
    </div>
  );
}
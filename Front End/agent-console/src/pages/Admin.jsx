import { useState, useEffect, useCallback, useMemo } from 'react';
import { getAllCategories, createCategory, deleteCategory } from '../api/categories';
import { getAllTrees, createTree, publishTree, unpublishTree, deleteTree } from '../api/trees';
import { getNodesByTree, createNode, updateNode, deleteNode } from '../api/treeNodes';
import { getOptionsByNode, createOption, deleteOption } from '../api/nodeOptions';
import {
  Settings, FolderPlus, GitBranch, Box, Link2,
  CheckCircle, XCircle, Pencil, Trash2, Plus, Eye,
  ArrowLeft, Sparkles, Layers, Zap
} from 'lucide-react';
import { Link } from 'react-router-dom';

function nodeLabel(n) {
  if (!n) return '';
  const text =
    n.nodeType === 'QUESTION'
      ? (n.questionText || 'Question')
      : (n.resolutionText || 'Resolution');
  const short = text.length > 50 ? text.slice(0, 50) + '…' : text;
  return `#${n.id} · ${n.nodeType} · ${short}`;
}

export default function Admin() {
  const [categories, setCategories] = useState([]);
  const [trees, setTrees] = useState([]);
  const [selectedTreeId, setSelectedTreeId] = useState('');
  const [nodes, setNodes] = useState([]);
  const [optionsByNodeId, setOptionsByNodeId] = useState({});
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('ok');

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [treeName, setTreeName] = useState('');
  const [treeCategoryId, setTreeCategoryId] = useState('');
  const [nodeType, setNodeType] = useState('QUESTION');
  const [questionText, setQuestionText] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [editingNodeId, setEditingNodeId] = useState(null);
  const [editType, setEditType] = useState('QUESTION');
  const [editText, setEditText] = useState('');
  const [optionDrafts, setOptionDrafts] = useState({});

  const showMsg = (msg, type = 'ok') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => setMessage(''), 3500);
  };

  const loadCategories = () => getAllCategories().then((res) => setCategories(res.data || []));
  const loadTrees = () => getAllTrees().then((res) => setTrees(res.data || []));

  const loadNodes = useCallback(async (treeId) => {
    if (!treeId) {
      setNodes([]);
      setOptionsByNodeId({});
      return;
    }
    const res = await getNodesByTree(treeId);
    const list = res.data || [];
    setNodes(list);
    const map = {};
    for (const n of list) {
      if (n.nodeType === 'QUESTION') {
        try {
          map[n.id] = (await getOptionsByNode(n.id)).data || [];
        } catch {
          map[n.id] = [];
        }
      } else map[n.id] = [];
    }
    setOptionsByNodeId(map);
  }, []);

  useEffect(() => {
    loadCategories();
    loadTrees();
  }, []);

  useEffect(() => {
    loadNodes(selectedTreeId);
  }, [selectedTreeId, loadNodes]);

  const selectedTree = trees.find((t) => String(t.id) === String(selectedTreeId));

  const setDraft = (nodeId, field, value) => {
    setOptionDrafts((prev) => ({
      ...prev,
      [nodeId]: { label: '', nextNodeId: '', ...(prev[nodeId] || {}), [field]: value }
    }));
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await createCategory(catName, catDesc);
      setCatName('');
      setCatDesc('');
      loadCategories();
      showMsg('Category created');
    } catch {
      showMsg('Failed to create category', 'err');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category? Delete its trees first if delete fails.')) return;
    try {
      await deleteCategory(id);
      loadCategories();
      showMsg('Category deleted');
    } catch {
      showMsg('Could not delete category (trees may still use it)', 'err');
    }
  };

  const handleCreateTree = async (e) => {
    e.preventDefault();
    try {
      await createTree(Number(treeCategoryId), treeName);
      setTreeName('');
      setTreeCategoryId('');
      loadTrees();
      showMsg('Tree created (draft)');
    } catch {
      showMsg('Failed to create tree', 'err');
    }
  };

  const handlePublish = async (id, isPublished) => {
    try {
      if (isPublished) await unpublishTree(id);
      else await publishTree(id);
      loadTrees();
      showMsg(isPublished ? 'Tree unpublished' : 'Tree published');
    } catch {
      showMsg('Publish/unpublish failed', 'err');
    }
  };

  const handleDeleteTree = async (id) => {
    if (!window.confirm('Delete this tree and its nodes/options?')) return;
    try {
      await deleteTree(id);
      if (String(selectedTreeId) === String(id)) setSelectedTreeId('');
      loadTrees();
      showMsg('Tree deleted');
    } catch {
      showMsg('Failed to delete tree', 'err');
    }
  };

  const handleCreateNode = async (e) => {
    e.preventDefault();
    if (!selectedTreeId) return showMsg('Select a tree first', 'err');
    try {
      await createNode({
        treeId: Number(selectedTreeId),
        nodeType,
        questionText: nodeType === 'QUESTION' ? questionText : null,
        resolutionText: nodeType === 'LEAF' ? resolutionText : null,
        parentNodeId: null
      });
      setQuestionText('');
      setResolutionText('');
      await loadNodes(selectedTreeId);
      showMsg('Node created');
    } catch {
      showMsg('Failed to create node', 'err');
    }
  };

  const startEdit = (n) => {
    setEditingNodeId(n.id);
    setEditType(n.nodeType);
    setEditText(n.nodeType === 'QUESTION' ? (n.questionText || '') : (n.resolutionText || ''));
  };

  const saveEdit = async () => {
    try {
      await updateNode(editingNodeId, {
        nodeType: editType,
        questionText: editType === 'QUESTION' ? editText : null,
        resolutionText: editType === 'LEAF' ? editText : null
      });
      setEditingNodeId(null);
      await loadNodes(selectedTreeId);
      showMsg('Node updated');
    } catch {
      showMsg('Failed to update node', 'err');
    }
  };

  const handleDeleteNode = async (id) => {
    if (!window.confirm('Delete this node and related options?')) return;
    try {
      await deleteNode(id);
      await loadNodes(selectedTreeId);
      showMsg('Node deleted');
    } catch {
      showMsg('Failed to delete node', 'err');
    }
  };

  const handleAddOption = async (fromNodeId) => {
    const d = optionDrafts[fromNodeId] || {};
    if (!d.label?.trim() || !d.nextNodeId) {
      return showMsg('Option label and next node required', 'err');
    }
    try {
      await createOption(fromNodeId, d.label.trim(), Number(d.nextNodeId));
      setOptionDrafts((prev) => ({ ...prev, [fromNodeId]: { label: '', nextNodeId: '' } }));
      await loadNodes(selectedTreeId);
      showMsg('Branch added');
    } catch {
      showMsg('Failed to add branch', 'err');
    }
  };

  const handleDeleteOption = async (optId) => {
    try {
      await deleteOption(optId);
      await loadNodes(selectedTreeId);
      showMsg('Branch removed');
    } catch {
      showMsg('Failed to remove branch', 'err');
    }
  };

  const previewLevels = useMemo(() => {
    if (!nodes.length) return [];
    const nodeMapLocal = {};
    nodes.forEach((n) => { nodeMapLocal[n.id] = n; });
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
        for (const o of optionsByNodeId[id] || []) {
          if (o.nextNodeId && !seen.has(o.nextNodeId) && nodeMapLocal[o.nextNodeId]) {
            seen.add(o.nextNodeId);
            next.push(o.nextNodeId);
          }
        }
      }
      queue = next;
    }
    return levels;
  }, [nodes, optionsByNodeId]);

  const questionNodes = nodes.filter((n) => n.nodeType === 'QUESTION');

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <style>{`
        @keyframes adminFadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .admin-hero {
          background: linear-gradient(135deg, #1e1b4b 0%, #4c1d95 45%, #7c3aed 100%);
          border-radius: 20px;
          padding: 28px 26px;
          color: #fff;
          margin-bottom: 20px;
          position: relative;
          overflow: hidden;
          animation: adminFadeUp 0.4s ease both;
          border: 1px solid rgba(139, 92, 246, 0.35);
        }
        .admin-hero::before {
          content: '';
          position: absolute;
          width: 200px; height: 200px;
          border-radius: 50%;
          background: rgba(255,255,255,0.06);
          right: -40px; top: -60px;
        }
        .admin-section {
          animation: adminFadeUp 0.4s ease both;
          border-radius: 16px !important;
          border: 1px solid rgba(148, 163, 184, 0.14) !important;
          background: #161b2e !important;
          box-shadow: 0 4px 24px rgba(0, 0, 0, 0.25) !important;
          margin-bottom: 18px !important;
          color: #f1f5f9 !important;
        }
        .admin-section-head {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(148, 163, 184, 0.12);
        }
        .admin-section-head h3 {
          color: #f1f5f9 !important;
        }
        .admin-section-num {
          width: 32px; height: 32px;
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          font-size: 13px; font-weight: 800; color: #fff;
          flex-shrink: 0;
        }
        .tree-pill {
          transition: border-color 0.15s ease, background 0.15s ease;
          border-radius: 14px;
          border: 1px solid rgba(148, 163, 184, 0.18);
          padding: 12px 14px;
          background: #1a2035;
          color: #f1f5f9;
        }
        .tree-pill:hover {
          border-color: rgba(139, 92, 246, 0.45);
          background: #1e2540;
        }
        .tree-pill.active {
          border-color: #8b5cf6;
          background: #1e1b4b;
          box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.25);
        }
        .node-row {
          border-radius: 12px;
          padding: 10px 12px;
          border: 1px solid rgba(148, 163, 184, 0.12);
          margin-bottom: 8px;
          background: #1a2035;
          color: #e2e8f0;
        }
        .node-row:hover {
          background: #1e2540;
        }
        .preview-node {
          transition: border-color 0.15s ease;
        }
      `}</style>

      <div className="admin-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(255,255,255,0.12)', borderRadius: 999,
            padding: '6px 12px', fontSize: 12, fontWeight: 600, marginBottom: 12
          }}>
            <Layers size={14} /> Knowledge builder
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: 26, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 12, color: '#fff' }}>
            <Settings size={28} /> Admin panel
          </h1>
          <p style={{ margin: 0, opacity: 0.9, fontSize: 14, maxWidth: 560, lineHeight: 1.5, color: '#e9d5ff' }}>
            Create categories, trees, questions & resolutions, link branches, preview the flow, then publish for agents.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
            <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: '8px 12px', fontSize: 13, color: '#fff' }}>
              <FolderPlus size={14} style={{ verticalAlign: 'middle' }} /> {categories.length} categories
            </div>
            <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: '8px 12px', fontSize: 13, color: '#fff' }}>
              <GitBranch size={14} style={{ verticalAlign: 'middle' }} /> {trees.length} trees
            </div>
            <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: '8px 12px', fontSize: 13, color: '#fff' }}>
              <Zap size={14} style={{ verticalAlign: 'middle' }} /> {trees.filter((t) => t.isPublished).length} published
            </div>
          </div>
        </div>
      </div>

      <Link to="/dashboard" style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        fontSize: 14, fontWeight: 500, color: '#94a3b8', marginBottom: 16
      }}>
        <ArrowLeft size={16} /> Back to Dashboard
      </Link>

      {message && (
        <div style={{
          padding: 14, borderRadius: 12, marginBottom: 16, fontWeight: 500,
          background: messageType === 'err' ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)',
          color: messageType === 'err' ? '#fca5a5' : '#6ee7b7',
          border: `1px solid ${messageType === 'err' ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.3)'}`,
          animation: 'adminFadeUp 0.3s ease'
        }}>
          {message}
        </div>
      )}

      {/* 1. Categories */}
      <div className="card admin-section" style={{ animationDelay: '0.05s' }}>
        <div className="admin-section-head">
          <div className="admin-section-num" style={{ background: 'linear-gradient(135deg,#0d9488,#14b8a6)' }}>1</div>
          <h3 style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FolderPlus size={18} color="#2dd4bf" /> Categories
          </h3>
        </div>
        <form onSubmit={handleCreateCategory} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          <input placeholder="Name (e.g. Network)" value={catName} onChange={(e) => setCatName(e.target.value)} required style={{ flex: '1 1 160px' }} />
          <input placeholder="Description" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} style={{ flex: '2 1 220px' }} />
          <button type="submit" className="btn-primary" style={{ background: 'linear-gradient(135deg,#0d9488,#14b8a6)', border: 'none' }}>
            <Plus size={16} /> Add category
          </button>
        </form>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {categories.map((c) => (
            <div key={c.id} style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: '#132a28', border: '1px solid rgba(45,212,191,0.35)', borderRadius: 999,
              padding: '8px 12px', fontSize: 13, color: '#ccfbf1'
            }}>
              <strong style={{ color: '#f0fdfa' }}>{c.name}</strong>
              <span style={{ color: '#5eead4', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {c.description}
              </span>
              <button type="button" onClick={() => handleDeleteCategory(c.id)} style={{
                border: 'none', background: 'transparent', cursor: 'pointer', color: '#f87171', padding: 2
              }} title="Delete">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Trees */}
      <div className="card admin-section" style={{ animationDelay: '0.1s' }}>
        <div className="admin-section-head">
          <div className="admin-section-num" style={{ background: 'linear-gradient(135deg,#4f46e5,#6366f1)' }}>2</div>
          <h3 style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <GitBranch size={18} color="#a5b4fc" /> Trees
          </h3>
        </div>
        <form onSubmit={handleCreateTree} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          <select value={treeCategoryId} onChange={(e) => setTreeCategoryId(e.target.value)} required style={{ minWidth: 160 }}>
            <option value="">Category…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input placeholder="Tree name" value={treeName} onChange={(e) => setTreeName(e.target.value)} required style={{ flex: 1, minWidth: 180 }} />
          <button type="submit" className="btn-primary">
            <Plus size={16} /> Create tree
          </button>
        </form>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
          {trees.map((t) => (
            <div
              key={t.id}
              className={`tree-pill ${String(selectedTreeId) === String(t.id) ? 'active' : ''}`}
              onClick={() => setSelectedTreeId(String(t.id))}
              style={{ cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                <span className={`badge ${t.isPublished ? 'badge-green' : 'badge-yellow'}`}>
                  {t.isPublished ? 'Published' : 'Draft'}
                </span>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>#{t.id}</span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4, color: '#f8fafc' }}>{t.name}</div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 10 }}>{t.categoryName || '—'}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                <button type="button" className="btn-outline" style={{ fontSize: 12, padding: '6px 10px' }}
                  onClick={() => handlePublish(t.id, t.isPublished)}>
                  {t.isPublished ? <><XCircle size={12} /> Unpublish</> : <><CheckCircle size={12} /> Publish</>}
                </button>
                <button type="button" className="btn-outline" style={{ fontSize: 12, padding: '6px 10px', color: '#f87171' }}
                  onClick={() => handleDeleteTree(t.id)}>
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Nodes */}
      <div className="card admin-section" style={{ animationDelay: '0.15s' }}>
        <div className="admin-section-head">
          <div className="admin-section-num" style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)' }}>3</div>
          <h3 style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Box size={18} color="#c084fc" /> Nodes
            {selectedTree && (
              <span style={{ fontSize: 13, fontWeight: 500, color: '#94a3b8' }}>· {selectedTree.name}</span>
            )}
          </h3>
        </div>

        {!selectedTreeId ? (
          <p style={{ color: '#94a3b8', fontSize: 14 }}>Select a tree above to manage nodes.</p>
        ) : (
          <>
            <form onSubmit={handleCreateNode} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
              <select value={nodeType} onChange={(e) => setNodeType(e.target.value)}>
                <option value="QUESTION">QUESTION</option>
                <option value="LEAF">LEAF</option>
              </select>
              {nodeType === 'QUESTION' ? (
                <input placeholder="Question text" value={questionText} onChange={(e) => setQuestionText(e.target.value)} required style={{ flex: 1, minWidth: 200 }} />
              ) : (
                <input placeholder="Resolution text" value={resolutionText} onChange={(e) => setResolutionText(e.target.value)} required style={{ flex: 1, minWidth: 200 }} />
              )}
              <button type="submit" className="btn-primary" style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', border: 'none' }}>
                <Plus size={16} /> Add node
              </button>
            </form>

            <div>
              {nodes.map((n) => (
                <div key={n.id} className="node-row">
                  {editingNodeId === n.id ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      <select value={editType} onChange={(e) => setEditType(e.target.value)}>
                        <option value="QUESTION">QUESTION</option>
                        <option value="LEAF">LEAF</option>
                      </select>
                      <input value={editText} onChange={(e) => setEditText(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
                      <button type="button" className="btn-primary" onClick={saveEdit}>Save</button>
                      <button type="button" className="btn-outline" onClick={() => setEditingNodeId(null)}>Cancel</button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                      <div>
                        <span className={`badge ${n.nodeType === 'QUESTION' ? 'badge-blue' : 'badge-green'}`}>{n.nodeType}</span>
                        <span style={{ fontSize: 12, color: '#94a3b8', marginLeft: 8 }}>#{n.id}</span>
                        <p style={{ margin: '6px 0 0', fontSize: 14, fontWeight: 500, color: '#e2e8f0' }}>
                          {n.nodeType === 'QUESTION' ? n.questionText : n.resolutionText}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn-outline" style={{ fontSize: 12, padding: '6px 10px' }} onClick={() => startEdit(n)}>
                          <Pencil size={12} /> Edit
                        </button>
                        <button type="button" className="btn-outline" style={{ fontSize: 12, padding: '6px 10px', color: '#f87171' }} onClick={() => handleDeleteNode(n.id)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* 4. Branches */}
      <div className="card admin-section" style={{ animationDelay: '0.2s' }}>
        <div className="admin-section-head">
          <div className="admin-section-num" style={{ background: 'linear-gradient(135deg,#d97706,#f59e0b)' }}>4</div>
          <h3 style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link2 size={18} color="#fbbf24" /> Decision branches
          </h3>
        </div>
        {!selectedTreeId || questionNodes.length === 0 ? (
          <p style={{ color: '#94a3b8', fontSize: 14 }}>Create QUESTION nodes first, then link them to next nodes.</p>
        ) : (
          questionNodes.map((q) => {
            const opts = optionsByNodeId[q.id] || [];
            const draft = optionDrafts[q.id] || { label: '', nextNodeId: '' };
            return (
              <div key={q.id} style={{
                marginBottom: 16, padding: 14, borderRadius: 14,
                background: '#1c1830',
                border: '1px solid rgba(251, 191, 36, 0.25)'
              }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10, color: '#fde68a' }}>
                  From #{q.id}: {q.questionText}
                </div>
                {opts.map((o) => (
                  <div key={o.id} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '8px 10px', background: '#0e1322', borderRadius: 10, marginBottom: 6,
                    border: '1px solid rgba(148,163,184,0.15)', fontSize: 13, color: '#e2e8f0'
                  }}>
                    <span>
                      <strong style={{ color: '#f8fafc' }}>{o.optionLabel}</strong>
                      <span style={{ color: '#94a3b8' }}> → {nodeLabel(nodes.find((n) => n.id === o.nextNodeId))}</span>
                    </span>
                    <button type="button" onClick={() => handleDeleteOption(o.id)} style={{
                      border: 'none', background: 'none', color: '#f87171', cursor: 'pointer'
                    }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  <input
                    placeholder="Option label (e.g. Yes)"
                    value={draft.label}
                    onChange={(e) => setDraft(q.id, 'label', e.target.value)}
                    style={{ flex: '1 1 140px' }}
                  />
                  <select
                    value={draft.nextNodeId}
                    onChange={(e) => setDraft(q.id, 'nextNodeId', e.target.value)}
                    style={{ flex: '2 1 200px' }}
                  >
                    <option value="">Goes to…</option>
                    {nodes.filter((n) => n.id !== q.id).map((n) => (
                      <option key={n.id} value={n.id}>{nodeLabel(n)}</option>
                    ))}
                  </select>
                  <button type="button" className="btn-primary" onClick={() => handleAddOption(q.id)}
                    style={{ background: 'linear-gradient(135deg,#d97706,#f59e0b)', border: 'none' }}>
                    <Plus size={16} /> Add branch
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 5. Preview & publish */}
      <div className="card admin-section" style={{ animationDelay: '0.25s' }}>
        <div className="admin-section-head">
          <div className="admin-section-num" style={{ background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' }}>5</div>
          <h3 style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Eye size={18} color="#a5b4fc" /> Preview & publish
          </h3>
        </div>
        {!selectedTreeId ? (
          <p style={{ color: '#94a3b8', fontSize: 14 }}>Select a tree to preview structure.</p>
        ) : (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16, alignItems: 'center' }}>
              <span className={`badge ${selectedTree?.isPublished ? 'badge-green' : 'badge-yellow'}`}>
                {selectedTree?.isPublished ? 'Live for agents' : 'Draft — not visible to agents'}
              </span>
              {selectedTree && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handlePublish(selectedTree.id, selectedTree.isPublished)}
                  style={{
                    background: selectedTree.isPublished
                      ? undefined
                      : 'linear-gradient(135deg,#4f46e5,#7c3aed)',
                    border: selectedTree.isPublished ? undefined : 'none'
                  }}
                >
                  {selectedTree.isPublished ? (
                    <><XCircle size={16} /> Unpublish</>
                  ) : (
                    <><CheckCircle size={16} /> Confirm & publish</>
                  )}
                </button>
              )}
            </div>

            {previewLevels.length === 0 ? (
              <p style={{ color: '#94a3b8' }}>No nodes to preview yet.</p>
            ) : (
              <div style={{ overflowX: 'auto', padding: 8, background: '#0e1322', borderRadius: 14, border: '1px solid rgba(148,163,184,0.12)' }}>
                {previewLevels.map((levelIds, li) => (
                  <div key={li} style={{ marginBottom: 20 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
                      {levelIds.map((id) => {
                        const n = nodes.find((x) => x.id === id);
                        if (!n) return null;
                        const isQ = n.nodeType === 'QUESTION';
                        const opts = optionsByNodeId[id] || [];
                        return (
                          <div key={id} className="preview-node" style={{
                            width: 230, borderRadius: 14, padding: 12,
                            border: `2px solid ${isQ ? '#818cf8' : '#34d399'}`,
                            background: isQ ? '#1e1b4b' : '#14261f',
                            color: '#e2e8f0'
                          }}>
                            <span className={`badge ${isQ ? 'badge-blue' : 'badge-green'}`}>{n.nodeType}</span>
                            <p style={{ fontSize: 13, fontWeight: 600, margin: '8px 0', color: '#f1f5f9' }}>
                              {isQ ? n.questionText : n.resolutionText}
                            </p>
                            {isQ && opts.map((o) => (
                              <div key={o.id} style={{
                                fontSize: 11, padding: '4px 8px', marginBottom: 4, borderRadius: 8,
                                background: '#0e1322', border: '1px solid rgba(148,163,184,0.2)',
                                color: '#cbd5e1'
                              }}>
                                {o.optionLabel} → #{o.nextNodeId}
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                    {li < previewLevels.length - 1 && (
                      <div style={{ textAlign: 'center', color: '#818cf8', fontSize: 20, marginTop: 8 }}>↓</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <p style={{ fontSize: 12, color: '#64748b', textAlign: 'center', marginTop: 8 }}>
        <Sparkles size={12} style={{ verticalAlign: 'middle' }} /> Build → link → preview → publish. Agents only see published trees.
      </p>
    </div>
  );
}
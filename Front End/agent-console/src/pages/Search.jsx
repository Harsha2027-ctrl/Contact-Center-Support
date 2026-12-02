import { useState, useMemo } from 'react';
import { search } from '../api/search';
import { useAuth } from '../context/AuthContext';
import {
  Search as SearchIcon, Sparkles, FileText, HelpCircle, ArrowRight,
  ArrowLeft, Copy, Filter, Clock, Star, ExternalLink, Zap
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const RECENT_KEY = 'pathora_recent_searches';
const SUGGESTIONS = [
  'internet not working',
  'sim activation failed',
  'refund billing dispute',
  'call drop network',
  'recharge not reflected',
  'porting request',
  'data pack expired',
  'OTP not received'
];

function loadRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveRecent(q) {
  const prev = loadRecent().filter((x) => x.toLowerCase() !== q.toLowerCase());
  const next = [q, ...prev].slice(0, 8);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  return next;
}

function highlightText(text, keywords = []) {
  if (!text) return text;
  if (!keywords.length) return text;
  const escaped = keywords
    .filter(Boolean)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .filter((k) => k.length > 1);
  if (!escaped.length) return text;
  const re = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(re);
  return parts.map((part, i) =>
    re.test(part) ? (
      <mark key={i} style={{ background: '#854d0e', color: '#fef08a', padding: '0 2px', borderRadius: 3 }}>{part}</mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function scoreColor(score) {
  const p = (score || 0) * 100;
  if (p >= 70) return { bg: 'rgba(16,185,129,0.2)', color: '#6ee7b7' };
  if (p >= 40) return { bg: 'rgba(245,158,11,0.2)', color: '#fbbf24' };
  return { bg: 'rgba(148,163,184,0.2)', color: '#94a3b8' };
}

export default function SearchPage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'ADMIN' || user?.role === 'SUPERVISOR';
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [recent, setRecent] = useState(() => loadRecent());
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [publishedOnly, setPublishedOnly] = useState(true);
  const [groupByTree, setGroupByTree] = useState(true);

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setSearched(false);
    setError('');
  };

  const runSearch = async (q) => {
    const text = (q ?? query).trim();
    if (!text) return;
    setQuery(text);
    setLoading(true);
    setError('');
    setResults([]);
    setSearched(true);
    try {
      const res = await search(text, {
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        publishedOnly: publishedOnly ? true : undefined,
        limit: 25
      });
      setResults(res.data || []);
      setRecent(saveRecent(text));
    } catch (err) {
      setError(err.response?.data?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    runSearch(query);
  };

  const grouped = useMemo(() => {
    if (!groupByTree) return null;
    const map = {};
    results.forEach((r) => {
      const key = r.treeName || `Tree ${r.treeId}`;
      if (!map[key]) map[key] = [];
      map[key].push(r);
    });
    return map;
  }, [results, groupByTree]);

  const openAgent = (r) => {
    if (!r.treeId) return;
    navigate('/agent', { state: { treeId: r.treeId, treeName: r.treeName, focusNodeId: r.nodeId } });
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      alert('Copied');
    } catch {
      alert('Could not copy');
    }
  };

  const roleHint = isStaff
    ? 'Find nodes across the knowledge base, open Agent Console, or refine trees in Admin.'
    : 'Search the customer issue, open the matching tree, and start guiding the call.';

  const panel = {
    background: '#161b2e',
    border: '1px solid rgba(148,163,184,0.14)',
    color: '#f1f5f9',
    borderRadius: 16
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <style>{`
        @keyframes searchFadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .search-hero {
          background: linear-gradient(135deg, #1e1b4b 0%, #4c1d95 45%, #7c3aed 100%);
          border-radius: 20px;
          padding: 32px 28px;
          color: #fff;
          margin-bottom: 24px;
          position: relative;
          overflow: hidden;
          border: 1px solid rgba(139, 92, 246, 0.35);
          animation: searchFadeUp 0.4s ease both;
        }
        .search-hero::before {
          content: '';
          position: absolute;
          width: 200px; height: 200px;
          border-radius: 50%;
          background: rgba(255,255,255,0.06);
          right: -40px; top: -60px;
        }
        .search-box {
          transition: border-color 0.2s ease;
        }
        .search-box:focus-within {
          border-color: rgba(168, 85, 247, 0.5) !important;
        }
        .result-card {
          animation: searchFadeUp 0.35s ease both;
          transition: border-color 0.15s ease, background 0.15s ease;
        }
        .result-card:hover {
          border-color: rgba(168, 85, 247, 0.4) !important;
          background: #1a2035 !important;
        }
        .chip-btn:hover {
          background: #1e1b4b !important;
          border-color: rgba(168, 85, 247, 0.4) !important;
        }
      `}</style>

      <div className="search-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(255,255,255,0.12)', borderRadius: 999,
            padding: '6px 12px', fontSize: 12, fontWeight: 600, marginBottom: 12
          }}>
            <Zap size={14} /> Intelligent ranking
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 12, color: '#fff' }}>
            <Sparkles size={30} /> AI-Assisted Search
          </h1>
          <p style={{ margin: 0, opacity: 0.9, fontSize: 15, maxWidth: 560, lineHeight: 1.5, color: '#e9d5ff' }}>
            {roleHint}
          </p>
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <Link to="/dashboard" style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          fontSize: 14, fontWeight: 500, color: '#94a3b8'
        }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
      </div>

      <form onSubmit={handleSearch} style={{ marginBottom: 16 }}>
        <div className="search-box" style={{
          display: 'flex', gap: 12, background: '#161b2e',
          padding: 10, borderRadius: 16,
          border: '1px solid rgba(148,163,184,0.2)',
          alignItems: 'center'
        }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <SearchIcon size={18} style={{ position: 'absolute', left: 14, top: 13, color: '#a78bfa' }} />
            <input
              value={query}
              onChange={(e) => {
                const v = e.target.value;
                setQuery(v);
                if (!v.trim()) {
                  setResults([]);
                  setSearched(false);
                  setError('');
                }
              }}
              placeholder="Describe the issue: internet down, SIM not activating, refund…"
              style={{
                paddingLeft: 44, border: 'none', boxShadow: 'none',
                fontSize: 16, width: '100%', outline: 'none',
                background: 'transparent', color: '#f1f5f9'
              }}
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="btn-primary"
            style={{
              padding: '12px 22px',
              background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
              border: 'none'
            }}
          >
            {loading ? 'Searching…' : 'Search'}
          </button>
          {(query.trim() || searched) && (
            <button type="button" className="btn-outline" onClick={clearSearch} style={{ padding: '12px 16px' }}>
              Clear
            </button>
          )}
        </div>
      </form>

      <div className="card" style={{ ...panel, marginBottom: 20, padding: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontSize: 13, fontWeight: 700, color: '#c084fc'
          }}>
            <Filter size={14} /> Filters
          </span>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ fontSize: 13 }}>
            <option value="ALL">All types</option>
            <option value="QUESTION">Questions only</option>
            <option value="LEAF">Resolutions only</option>
          </select>
          <label style={{
            fontSize: 13, display: 'inline-flex', alignItems: 'center',
            gap: 8, color: '#cbd5e1', whiteSpace: 'nowrap'
          }}>
            <input type="checkbox" checked={publishedOnly} onChange={(e) => setPublishedOnly(e.target.checked)} />
            Published trees only
          </label>
          <label style={{
            fontSize: 13, display: 'inline-flex', alignItems: 'center',
            gap: 8, color: '#cbd5e1', whiteSpace: 'nowrap'
          }}>
            <input type="checkbox" checked={groupByTree} onChange={(e) => setGroupByTree(e.target.checked)} />
            Group by tree
          </label>
          {searched && (
            <button
              type="button"
              className="btn-outline"
              style={{ marginLeft: 'auto', fontSize: 13 }}
              onClick={() => runSearch(query)}
            >
              Re-run with filters
            </button>
          )}
        </div>
      </div>

      {!searched && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 16,
          marginBottom: 24
        }}>
          <div className="card" style={{ ...panel, margin: 0, padding: 20 }}>
            <h3 style={{ fontSize: 14, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6, color: '#f1f5f9' }}>
              <Star size={14} color="#fbbf24" /> Suggested queries
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="chip-btn"
                  onClick={() => runSearch(s)}
                  style={{
                    border: '1px solid rgba(168,85,247,0.3)', background: '#1e1b4b', color: '#e9d5ff',
                    borderRadius: 999, padding: '7px 13px', fontSize: 12, cursor: 'pointer', fontWeight: 500
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {recent.length > 0 && (
            <div className="card" style={{ ...panel, margin: 0, padding: 20 }}>
              <h3 style={{ fontSize: 14, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6, color: '#f1f5f9' }}>
                <Clock size={14} /> Recent searches
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {recent.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => runSearch(r)}
                    style={{
                      textAlign: 'left', border: '1px solid rgba(148,163,184,0.12)', background: '#1a2035',
                      padding: '10px 12px', borderRadius: 10, fontSize: 13, cursor: 'pointer', color: '#e2e8f0'
                    }}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="card" style={{
            margin: 0, padding: 20, borderRadius: 16,
            background: '#1e1b4b',
            border: '1px solid rgba(129,140,248,0.3)'
          }}>
            <h3 style={{ fontSize: 14, marginBottom: 8, color: '#e0e7ff' }}>How ranking works</h3>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#c7d2fe', lineHeight: 1.6 }}>
              <li>Phrase match when the full query appears</li>
              <li>Keyword overlap after stop-words</li>
              <li>Soft matches for similar words</li>
              <li>Published trees ranked slightly higher</li>
            </ul>
          </div>
        </div>
      )}

      {error && (
        <div style={{
          background: 'rgba(239,68,68,0.15)', color: '#fca5a5', padding: 14,
          borderRadius: 12, marginBottom: 16, border: '1px solid rgba(239,68,68,0.3)'
        }}>
          {error}
        </div>
      )}

      {searched && !loading && (
        <div style={{ marginBottom: 14, fontSize: 14, color: '#94a3b8' }}>
          <strong style={{ color: '#e9d5ff' }}>{results.length}</strong>
          {' '}result{results.length !== 1 ? 's' : ''} for “{query}”
          {publishedOnly ? ' · published trees' : ' · all trees'}
        </div>
      )}

      {searched && !loading && results.length === 0 && (
        <div className="card" style={{ ...panel, padding: 20, color: '#94a3b8' }}>
          No matches. Try fewer words, a suggested query, or turn off “Published trees only”
          {isStaff ? ' (draft trees may hold the content).' : '.'}
        </div>
      )}

      {searched && !groupByTree && results.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {results.map((r, i) => (
            <ResultCard
              key={`${r.nodeId}-${r.treeId}`}
              r={r}
              isStaff={isStaff}
              delay={i * 0.04}
              onOpenAgent={() => openAgent(r)}
              onCopy={() => copyText(r.matchedText)}
            />
          ))}
        </div>
      )}

      {searched && groupByTree && grouped && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {Object.entries(grouped).map(([treeName, items]) => (
            <div key={treeName}>
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                marginBottom: 12, flexWrap: 'wrap', gap: 8
              }}>
                <h3 style={{ margin: 0, fontSize: 17, color: '#f1f5f9' }}>
                  {treeName}
                  <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>
                    {' '}· {items[0]?.categoryName || '—'} · {items.length} hit{items.length !== 1 ? 's' : ''}
                  </span>
                </h3>
                {items[0]?.treeId && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{
                      fontSize: 13,
                      background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
                      border: 'none'
                    }}
                    onClick={() => openAgent(items[0])}
                  >
                    <ExternalLink size={14} /> Open tree in Agent Console
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {items.map((r, i) => (
                  <ResultCard
                    key={`${r.nodeId}-${r.treeId}`}
                    r={r}
                    isStaff={isStaff}
                    delay={i * 0.04}
                    onOpenAgent={() => openAgent(r)}
                    onCopy={() => copyText(r.matchedText)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ResultCard({ r, isStaff, onOpenAgent, onCopy, delay = 0 }) {
  const sc = scoreColor(r.relevanceScore);
  return (
    <div
      className="card result-card"
      style={{
        margin: 0,
        background: '#161b2e',
        border: '1px solid rgba(148,163,184,0.14)',
        borderRadius: 16,
        color: '#f1f5f9',
        animationDelay: `${delay}s`
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {r.nodeType === 'QUESTION'
            ? <HelpCircle size={16} color="#c084fc" />
            : <FileText size={16} color="#34d399" />}
          <span className={`badge ${r.nodeType === 'QUESTION' ? 'badge-blue' : 'badge-green'}`}>
            {r.nodeType}
          </span>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>Node #{r.nodeId}</span>
          {r.treePublished === false && <span className="badge badge-yellow">Draft tree</span>}
          {r.categoryName && <span style={{ fontSize: 12, color: '#94a3b8' }}>{r.categoryName}</span>}
        </div>
        <span style={{
          fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 999,
          background: sc.bg, color: sc.color
        }}>
          {((r.relevanceScore || 0) * 100).toFixed(0)}% match
        </span>
      </div>

      <p style={{ fontSize: 15, lineHeight: 1.55, margin: '0 0 10px', color: '#e2e8f0' }}>
        {highlightText(r.snippet || r.matchedText, r.matchedKeywords || [])}
      </p>

      {r.matchedKeywords?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {r.matchedKeywords.map((k) => (
            <span key={k} style={{
              fontSize: 11, background: '#1e1b4b', color: '#e9d5ff',
              padding: '3px 10px', borderRadius: 999, border: '1px solid rgba(168,85,247,0.3)'
            }}>
              {k}
            </span>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          className="btn-primary"
          onClick={onOpenAgent}
          style={{
            fontSize: 13,
            background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
            border: 'none'
          }}
        >
          <ArrowRight size={14} /> Open in Agent Console
        </button>
        <button type="button" className="btn-outline" onClick={onCopy} style={{ fontSize: 13 }}>
          <Copy size={14} /> Copy text
        </button>
        {isStaff && (
          <Link
            to="/admin"
            className="btn-outline"
            style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            Manage trees (Admin)
          </Link>
        )}
      </div>
    </div>
  );
}
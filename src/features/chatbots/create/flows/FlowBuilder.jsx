// src/features/chatbots/create/flows/FlowBuilder.jsx
// ==========================================================
// File: flows/FlowBuilder.jsx
// Canvas-based visual flow editor — main component
// ==========================================================
import React, {
  useState, useEffect, useCallback, useRef,
} from "react";
import { useParams } from "react-router-dom";
import {
  Plus, Save, Zap, ZapOff, GitBranch, Users, CheckCircle, AlertCircle,
  Loader2, X, Check, ZoomIn, ZoomOut, Maximize2, LayoutTemplate,
} from "lucide-react";
import { useNavigationGuard } from "@/context/NavigationGuardContext";
import flowAPI from "@/services/flowService";
import { toast } from "@/lib/toast";
import {
  NODE_W, NODE_H, NODE_META, ADDABLE, TEMPLATES,
  geid, makeNode, outHandles, inHandle,
} from "./flowConstants";
import {
  SvgEdge, DraftEdge, FlowNode, MiniMap, ConfigPanel, LeadsPanel,
} from "./FlowComponents";

export default function FlowBuilder() {
  const { chatbotId } = useParams();
  const { setDirty: setGlobalDirty, saveRef } = useNavigationGuard() || {};

  const [nodes,    setNodes]    = useState([]);
  const [edges,    setEdges]    = useState([]);
  const [mode,     setMode]     = useState("static");
  const [isActive, setIsActive] = useState(false);
  const [flowId,   setFlowId]   = useState(null);
  const [webhooks, setWebhooks] = useState([]);

  const [tr,       setTr]       = useState({ x: 100, y: 80, scale: 1 });
  const [selNode,  setSelNode]  = useState(null);
  const [selEdge,  setSelEdge]  = useState(null);
  const [panel,    setPanel]    = useState(null); // "config" | "leads"
  const [addMenu,      setAddMenu]      = useState(false);
  const [templateMenu, setTemplateMenu] = useState(false);

  const [draft,    setDraft]    = useState(null); // { from, to }

  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [saveOk,   setSaveOk]   = useState(false);
  const [error,    setError]    = useState(null);
  const [dirty,    setDirty]    = useState(false);

  // Refs to avoid stale-closure issues in pointer handlers
  const dragRef      = useRef(null); // { nodeId, sx, sy, ox, oy }
  const panRef       = useRef(null); // { sx, sy, ox, oy }
  const connectRef   = useRef(null); // { nodeId, handleIdx }
  const trRef        = useRef(tr);
  const nodesRef     = useRef(nodes);
  const containerRef = useRef(null);
  // cleanRef stores the serialized snapshot of nodes+edges right after load.
  // Dirty is true only when current state diverges from that snapshot.
  const cleanRef = useRef(null);

  useEffect(() => { trRef.current = tr; },       [tr]);
  useEffect(() => { nodesRef.current = nodes; }, [nodes]);

  // Mark dirty whenever canvas content differs from the loaded snapshot
  useEffect(() => {
    if (!cleanRef.current) return; // not yet loaded
    const isDirty =
      JSON.stringify(nodes) !== cleanRef.current.nodes ||
      JSON.stringify(edges) !== cleanRef.current.edges;
    setDirty(isDirty);
  }, [nodes, edges]);

  // Propagate dirty state to global guard
  useEffect(() => { setGlobalDirty?.(dirty); }, [dirty, setGlobalDirty]);

  // Clear guard on unmount
  useEffect(() => () => {
    setGlobalDirty?.(false);
    if (saveRef) saveRef.current = null;
  }, [setGlobalDirty, saveRef]);

  // Warn on browser close / refresh
  useEffect(() => {
    const handler = e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  // ── Load ───────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!chatbotId) return;
    cleanRef.current = null; // disable dirty tracking during load
    setLoading(true);
    setDirty(false);
    try {
      const [fr, wr] = await Promise.all([
        flowAPI.getFlow(chatbotId),
        flowAPI.getWebhooks(chatbotId).catch(() => ({ data: [] })),
      ]);
      const fd = fr.data;
      setFlowId(fd.id ?? null);
      // "rag_only" is the old default — upgrade to "static" so the flow actually runs
      const savedMode = fd.mode ?? "static";
      setMode(savedMode === "rag_only" ? "static" : savedMode);
      setIsActive(!!fd.is_active);

      let finalNodes, finalEdges;
      if (!fd.nodes || !fd.nodes.length) {
        const s   = makeNode("start",   80,  160);
        const msg = makeNode("message", 380, 160);
        msg.data.text = "Hello! How can I help you today?";
        msg.data.quick_replies = ["I need help", "Tell me more"];
        const e = makeNode("end", 680, 160);
        finalNodes = [s, msg, e];
        finalEdges = [
          { id: geid(), source: s.id,   target: msg.id, sourceHandleIdx: 0 },
          { id: geid(), source: msg.id, target: e.id,   sourceHandleIdx: 0 },
        ];
      } else {
        finalNodes = fd.nodes;
        finalEdges = fd.edges ?? [];
      }

      // Store clean snapshot BEFORE setting state so the dirty effect
      // sees matching values when it first runs after commit.
      cleanRef.current = {
        nodes: JSON.stringify(finalNodes),
        edges: JSON.stringify(finalEdges),
      };
      setNodes(finalNodes);
      setEdges(finalEdges);
      setWebhooks(Array.isArray(wr.data) ? wr.data : []);
    } catch {
      setError("Could not load flow. Check backend is running and migration has been applied.");
    } finally {
      setLoading(false);
    }
  }, [chatbotId]);

  useEffect(() => { load(); }, [load]);

  // ── Save / Toggle ──────────────────────────────────────────────────────────
  const save = useCallback(async () => {
    setSaving(true); setError(null);
    try {
      // Sync condition branch `next` from drawn edges so the flow engine can resolve branches
      const syncedNodes = nodes.map(node => {
        if (node.type !== "condition") return node;
        const branches = (node.data?.branches ?? []).map((branch, i) => {
          const edge = edges.find(e => e.source === node.id && (e.sourceHandleIdx ?? 0) === i);
          return edge ? { ...branch, next: edge.target } : branch;
        });
        return { ...node, data: { ...node.data, branches } };
      });
      const res = await flowAPI.saveFlow(chatbotId, { name: "Default Flow", mode, is_active: isActive, nodes: syncedNodes, edges });
      setFlowId(res.data.id);
      // Update clean snapshot so dirty tracking resets to false
      cleanRef.current = { nodes: JSON.stringify(syncedNodes), edges: JSON.stringify(edges) };
      setDirty(false);
      setSaveOk(true);
      setTimeout(() => setSaveOk(false), 2500);
      toast.success("Flow saved.");
    } catch (e) {
      const msg = e?.response?.data?.detail ?? "Save failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }, [chatbotId, mode, isActive, nodes, edges]);

  // Keep global save ref current so the guard modal can invoke save
  if (saveRef) saveRef.current = save;

  const toggle = useCallback(async () => {
    try {
      if (!flowId) { await save(); return; }
      const res = await flowAPI.toggleFlow(chatbotId);
      setIsActive(res.data.is_active);
      toast.success(res.data.is_active ? "Flow activated." : "Flow paused.");
    } catch {
      setError("Toggle failed.");
      toast.error("Could not toggle flow state.");
    }
  }, [chatbotId, flowId, save]);

  // ── Wheel zoom (non-passive — must attach directly to DOM) ─────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = e => {
      e.preventDefault();
      const rect   = el.getBoundingClientRect();
      const mx     = e.clientX - rect.left;
      const my     = e.clientY - rect.top;
      const factor = e.deltaY > 0 ? 0.9 : 1.1;
      setTr(t => {
        const ns = Math.min(Math.max(t.scale * factor, 0.15), 4);
        const r  = ns / t.scale;
        return { scale: ns, x: mx - (mx - t.x) * r, y: my - (my - t.y) * r };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // ── Keyboard delete ────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = e => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      if (selNode) {
        setNodes(ns => ns.filter(n => n.id !== selNode));
        setEdges(es => es.filter(e => e.source !== selNode && e.target !== selNode));
        setSelNode(null); setPanel(null);
      }
      if (selEdge) {
        setEdges(es => es.filter(e => e.id !== selEdge));
        setSelEdge(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selNode, selEdge]);

  // ── Screen → canvas coords ─────────────────────────────────────────────────
  const toCanvas = useCallback((sx, sy) => {
    const rect = containerRef.current?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return {
      x: (sx - rect.left - trRef.current.x) / trRef.current.scale,
      y: (sy - rect.top  - trRef.current.y) / trRef.current.scale,
    };
  }, []);

  // ── Pointer handlers ───────────────────────────────────────────────────────
  const onNodeDown = useCallback((nodeId, e) => {
    if (e.target.closest("button") || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
    e.stopPropagation();
    const n = nodesRef.current.find(n => n.id === nodeId);
    if (!n) return;
    dragRef.current = { nodeId, sx: e.clientX, sy: e.clientY, ox: n.position.x, oy: n.position.y };
    setSelNode(nodeId); setSelEdge(null); setPanel("config");
  }, []);

  const onConnectStart = useCallback((e, nodeId, hi) => {
    e.stopPropagation();
    const n = nodesRef.current.find(n => n.id === nodeId);
    if (!n) return;
    const h = outHandles(n)[hi] ?? outHandles(n)[0];
    connectRef.current = { nodeId, handleIdx: hi };
    setDraft({ from: { x: h.x, y: h.y }, to: { x: h.x, y: h.y } });
  }, []);

  const onBgDown = useCallback(e => {
    if (e.button !== 0) return;
    panRef.current = { sx: e.clientX, sy: e.clientY, ox: trRef.current.x, oy: trRef.current.y };
    setSelNode(null); setSelEdge(null); setPanel(null);
    setAddMenu(false); setTemplateMenu(false);
  }, []);

  const onMouseMove = useCallback(e => {
    if (dragRef.current) {
      const { sx, sy, ox, oy, nodeId } = dragRef.current;
      const sc = trRef.current.scale;
      const dx = (e.clientX - sx) / sc;
      const dy = (e.clientY - sy) / sc;
      setNodes(ns => ns.map(n => n.id === nodeId ? { ...n, position: { x: ox + dx, y: oy + dy } } : n));
    } else if (panRef.current) {
      const { sx, sy, ox, oy } = panRef.current;
      setTr(t => ({ ...t, x: ox + (e.clientX - sx), y: oy + (e.clientY - sy) }));
    } else if (connectRef.current) {
      const pos = toCanvas(e.clientX, e.clientY);
      setDraft(d => d ? { ...d, to: pos } : null);
    }
  }, [toCanvas]);

  const onMouseUp = useCallback(e => {
    dragRef.current = null;
    panRef.current  = null;
    if (connectRef.current) {
      const { nodeId, handleIdx } = connectRef.current;
      const pos    = toCanvas(e.clientX, e.clientY);
      const target = nodesRef.current.find(n => {
        if (n.id === nodeId) return false;
        const ih = inHandle(n);
        return Math.abs(pos.x - ih.x) < 28 && Math.abs(pos.y - ih.y) < 28;
      });
      if (target) {
        const ne = { id: geid(), source: nodeId, target: target.id, sourceHandleIdx: handleIdx };
        setEdges(es => [...es.filter(x => !(x.source === ne.source && x.sourceHandleIdx === ne.sourceHandleIdx)), ne]);
      }
      connectRef.current = null;
      setDraft(null);
    }
  }, [toCanvas]);

  // ── Fit / Zoom ─────────────────────────────────────────────────────────────
  const fitView = useCallback(() => {
    if (!nodes.length || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const xs   = nodes.map(n => n.position.x), ys = nodes.map(n => n.position.y);
    const x0   = Math.min(...xs), x1 = Math.max(...xs) + NODE_W;
    const y0   = Math.min(...ys), y1 = Math.max(...ys) + NODE_H;
    const pad  = 60;
    const sc   = Math.min((rect.width - pad * 2) / (x1 - x0 || 1), (rect.height - pad * 2) / (y1 - y0 || 1), 1.5);
    setTr({ scale: sc, x: pad - x0 * sc, y: pad - y0 * sc });
  }, [nodes]);

  const zoom = dir => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx   = rect.width / 2, cy = rect.height / 2;
    setTr(t => {
      const ns = Math.min(Math.max(t.scale * (dir > 0 ? 1.2 : 0.85), 0.15), 4);
      const r  = ns / t.scale;
      return { scale: ns, x: cx - (cx - t.x) * r, y: cy - (cy - t.y) * r };
    });
  };

  // ── Node CRUD ──────────────────────────────────────────────────────────────
  const addNode = type => {
    const cx = (-tr.x + 340) / tr.scale;
    const cy = (-tr.y + 200) / tr.scale;
    const n  = makeNode(type, cx + Math.random() * 50 - 25, cy + Math.random() * 50 - 25);
    setNodes(ns => [...ns, n]);
    setSelNode(n.id); setPanel("config"); setAddMenu(false);
  };
  const applyTemplate = tpl => {
    const { nodes: tplNodes, edges: tplEdges } = tpl.build();
    setNodes(tplNodes);
    setEdges(tplEdges);
    setTr({ x: 40, y: 60, scale: 0.85 });
    setSelNode(null); setPanel(null);
    setTemplateMenu(false);
  };

  const deleteNode = id => {
    setNodes(ns => ns.filter(n => n.id !== id));
    setEdges(es => es.filter(e => e.source !== id && e.target !== id));
    if (selNode === id) { setSelNode(null); setPanel(null); }
  };
  const updNode = (id, patch) => setNodes(ns => ns.map(n => n.id === id ? { ...n, ...patch } : n));

  // ── Webhooks ───────────────────────────────────────────────────────────────
  const addWebhook  = async p   => { const r = await flowAPI.createWebhook(chatbotId, p); setWebhooks(ws => [...ws, r.data]); };
  const delWebhook  = async id  => { await flowAPI.deleteWebhook(id); setWebhooks(ws => ws.filter(w => w.id !== id)); };
  const testWebhook = async (id, d) => { const r = await flowAPI.testWebhook(id, d); return { ...r.data, wid: id }; };

  const selNodeObj = nodes.find(n => n.id === selNode) ?? null;

  // ── Render ─────────────────────────────────────────────────────────────────
  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", gap: 10, color: "#94a3b8", fontSize: 14 }}>
      <Loader2 size={20} style={{ animation: "spin 1s linear infinite" }} /> Loading flow…
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <div style={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", overflow: "hidden", background: "#F8FAFC", fontFamily: "inherit", position: "relative" }}>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>

      {/* ── Toolbar ──────────────────────────────────────────────────────── */}
      <div style={{ padding: "9px 16px", background: "#fff", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", gap: 10, flexShrink: 0, zIndex: 30 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: "#1e293b" }}>Flow Builder</span>
        <div style={{ width: 1, height: 18, background: "#E2E8F0" }} />

        {/* Templates */}
        <div style={{ position: "relative" }}>
          <button onClick={() => setTemplateMenu(v => !v)} style={{ padding: "5px 12px", borderRadius: 8, border: "1.5px solid #E2E8F0", background: templateMenu ? "#EEF2FF" : "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600, color: templateMenu ? "#4F46E5" : "#475569", display: "flex", alignItems: "center", gap: 5 }}>
            <LayoutTemplate size={13} /> Templates
          </button>
          {templateMenu && (
            <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, background: "#fff", borderRadius: 12, border: "1.5px solid #E2E8F0", boxShadow: "0 8px 24px rgba(0,0,0,0.12)", zIndex: 100, minWidth: 260, overflow: "hidden" }}>
              <div style={{ padding: "10px 14px 6px", fontSize: 10, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.08em", textTransform: "uppercase" }}>Start from a template</div>
              {TEMPLATES.map(tpl => (
                <button key={tpl.id} onClick={() => applyTemplate(tpl)}
                  style={{ width: "100%", padding: "10px 14px", background: "none", border: "none", cursor: "pointer", textAlign: "left", display: "flex", alignItems: "flex-start", gap: 10 }}
                  onMouseEnter={e => e.currentTarget.style.background = "#F8FAFC"}
                  onMouseLeave={e => e.currentTarget.style.background = "none"}
                >
                  <span style={{ fontSize: 20, lineHeight: 1, flexShrink: 0, marginTop: 1 }}>{tpl.emoji}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A" }}>{tpl.name}</div>
                    <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 1 }}>{tpl.description}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Add Node */}
        <div style={{ position: "relative" }}>
          <button onClick={() => setAddMenu(v => !v)} style={{ padding: "5px 12px", borderRadius: 8, border: "1.5px solid #E2E8F0", background: addMenu ? "#F1F5F9" : "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#475569", display: "flex", alignItems: "center", gap: 5 }}>
            <Plus size={13} /> Add Node
          </button>
          {addMenu && (
            <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, background: "#fff", borderRadius: 10, border: "1.5px solid #E2E8F0", boxShadow: "0 8px 24px rgba(0,0,0,0.1)", zIndex: 100, minWidth: 200, overflow: "hidden" }}>
              {ADDABLE.map(type => {
                const meta = NODE_META[type]; const { Icon } = meta;
                return (
                  <button key={type} onClick={() => addNode(type)}
                    style={{ width: "100%", padding: "9px 14px", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, textAlign: "left" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#F8FAFC"}
                    onMouseLeave={e => e.currentTarget.style.background = "none"}>
                    <div style={{ width: 26, height: 26, borderRadius: 7, background: meta.bg, border: `1px solid ${meta.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Icon size={13} color={meta.color} />
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#1e293b" }}>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Leads */}
        <button onClick={() => setPanel(p => p === "leads" ? null : "leads")}
          style={{ padding: "5px 12px", borderRadius: 8, border: "1.5px solid #E2E8F0", background: panel === "leads" ? "#ECFEFF" : "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600, color: panel === "leads" ? "#06B6D4" : "#475569", display: "flex", alignItems: "center", gap: 5 }}>
          <Users size={13} /> Leads
        </button>

        <div style={{ flex: 1 }} />

        {/* Active toggle */}
        <button onClick={toggle} style={{ padding: "5px 13px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 6, background: isActive ? "#DCFCE7" : "#F1F5F9", color: isActive ? "#15803D" : "#64748b" }}>
          {isActive ? <Zap size={13} /> : <ZapOff size={13} />} {isActive ? "Active" : "Inactive"}
        </button>

        {/* Save */}
        <button onClick={save} disabled={saving} style={{ padding: "6px 16px", borderRadius: 8, border: "none", cursor: saving ? "not-allowed" : "pointer", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6, background: saveOk ? "#DCFCE7" : "#1e293b", color: saveOk ? "#15803D" : "#fff", opacity: saving ? 0.7 : 1 }}>
          {saving ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> : saveOk ? <CheckCircle size={13} /> : <Save size={13} />}
          {saving ? "Saving…" : saveOk ? "Saved!" : "Save"}
        </button>
      </div>

      {/* Error bar */}
      {error && (
        <div style={{ padding: "8px 16px", background: "#FEF2F2", borderBottom: "1px solid #FECACA", fontSize: 12, color: "#DC2626", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <AlertCircle size={13} /> {error}
          <button onClick={() => setError(null)} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer" }}><X size={13} color="#DC2626" /></button>
        </div>
      )}

      {/* ── Canvas ───────────────────────────────────────────────────────── */}
      <div
        ref={containerRef}
        onMouseDown={onBgDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        style={{ flex: 1, minHeight: 0, position: "relative", overflow: "hidden", cursor: "default" }}
      >
        {/* Dot grid */}
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          <defs>
            <pattern id="kdots"
              x={tr.x % (20 * tr.scale)} y={tr.y % (20 * tr.scale)}
              width={20 * tr.scale} height={20 * tr.scale}
              patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1.2" fill="#CBD5E1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#kdots)" />
        </svg>

        {/* Transformed canvas layer */}
        <div style={{
          position: "absolute", top: 0, left: 0,
          width: 0, height: 0,
          transform: `translate(${tr.x}px,${tr.y}px) scale(${tr.scale})`,
          transformOrigin: "0 0",
        }}>
          {/* Edges */}
          <svg style={{ position: "absolute", top: 0, left: 0, overflow: "visible", pointerEvents: "none" }}>
            <g style={{ pointerEvents: "all" }}>
              {edges.map(e => (
                <SvgEdge key={e.id} edge={e} nodes={nodes}
                  selected={selEdge === e.id}
                  onSelect={setSelEdge}
                  onDelete={id => { setEdges(es => es.filter(e => e.id !== id)); setSelEdge(null); }} />
              ))}
              {draft && <DraftEdge from={draft.from} to={draft.to} />}
            </g>
          </svg>

          {/* Nodes */}
          {nodes.map(node => (
            <FlowNode key={node.id} node={node} selected={selNode === node.id}
              onMouseDown={onNodeDown}
              onConnectStart={onConnectStart}
              onDelete={deleteNode} />
          ))}
        </div>

        {/* Zoom controls */}
        <div style={{ position: "absolute", bottom: 16, left: 16, display: "flex", flexDirection: "column", gap: 4, zIndex: 20 }}>
          {[
            { onClick: () => zoom(1),  Icon: ZoomIn,    title: "Zoom in"  },
            { onClick: () => zoom(-1), Icon: ZoomOut,   title: "Zoom out" },
            { onClick: fitView,        Icon: Maximize2, title: "Fit view" },
          ].map(({ onClick, Icon: Ic, title }) => (
            <button key={title} onClick={onClick} title={title}
              style={{ width: 32, height: 32, borderRadius: 8, border: "1.5px solid #E2E8F0", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
              <Ic size={14} color="#475569" />
            </button>
          ))}
          <div style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "#94a3b8", paddingTop: 2 }}>
            {Math.round(tr.scale * 100)}%
          </div>
        </div>

        {/* Mini-map */}
        <MiniMap nodes={nodes} edges={edges} transform={tr}
          viewW={containerRef.current?.clientWidth  ?? 800}
          viewH={containerRef.current?.clientHeight ?? 500} />

        {/* Empty-canvas onboarding card.
            First-time users land here without context — Flows are visually
            similar to drag-and-drop tools they may have seen but the model
            they enforce (deterministic scripted paths) is unusual. The card
            explains what Flows are, what they're FOR (and what they aren't),
            and gives the two easiest next actions: use a template, or open
            the Skills tab if AI-driven tools are actually a better fit. */}
        {!nodes.length && (
          <div style={{
            position: "absolute", inset: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 24, pointerEvents: "none",
          }}>
            <div style={{
              maxWidth: 480, width: "100%",
              padding: "26px 28px 22px",
              borderRadius: 16,
              background: "#fff",
              border: "1px solid #E2E8F0",
              boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
              pointerEvents: "auto",
              textAlign: "center",
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: 14,
                background: "#EFF6FF", color: "#3B82F6",
                display: "grid", placeItems: "center",
                margin: "0 auto 14px",
              }}>
                <GitBranch size={22} />
              </div>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0F172A", letterSpacing: "-0.01em" }}>
                Flows are for scripted paths
              </h2>
              <p style={{ margin: "8px 0 0", fontSize: 13, color: "#475569", lineHeight: 1.6 }}>
                Use Flows when your bot <strong>must</strong> follow a fixed sequence —
                compliance scripts, qualifying questions in a set order
                ("name → phone → budget"), or regulated handoffs where the
                AI can't improvise.
              </p>
              <p style={{ margin: "10px 0 0", fontSize: 12, color: "#94A3B8", lineHeight: 1.55 }}>
                Most agents <strong>don't need this</strong>. If you just want the agent to use
                tools or answer questions, configure Skills and Knowledge instead.
              </p>

              <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16, flexWrap: "wrap" }}>
                <button
                  onClick={() => setTemplateMenu(true)}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    padding: "9px 16px", borderRadius: 8,
                    background: "#3B82F6", color: "#fff",
                    border: "none", cursor: "pointer",
                    fontSize: 13, fontWeight: 700,
                  }}
                >
                  <LayoutTemplate size={14} /> Start from a template
                </button>
                <button
                  onClick={() => setAddMenu(true)}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    padding: "9px 16px", borderRadius: 8,
                    background: "#fff", color: "#334155",
                    border: "1px solid #CBD5E1", cursor: "pointer",
                    fontSize: 13, fontWeight: 700,
                  }}
                >
                  <Plus size={14} /> Add a node manually
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Interaction hint */}
        {nodes.length > 0 && !selNode && (
          <div style={{ position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)", background: "rgba(15,23,42,0.7)", color: "#fff", fontSize: 11, padding: "5px 14px", borderRadius: 20, pointerEvents: "none", backdropFilter: "blur(6px)", whiteSpace: "nowrap" }}>
            Drag to pan · Scroll to zoom · Drag ● handles to connect · Click node to configure
          </div>
        )}
      </div>

      {/* Config panel */}
      {panel === "config" && selNodeObj && (
        <ConfigPanel
          node={selNodeObj}
          webhooks={webhooks}
          onUpdateNode={updNode}
          onAddWebhook={addWebhook}
          onDeleteWebhook={delWebhook}
          onTestWebhook={testWebhook}
          onClose={() => { setPanel(null); setSelNode(null); }}
        />
      )}

      {/* Leads panel */}
      {panel === "leads" && (
        <LeadsPanel chatbotId={chatbotId} onClose={() => setPanel(null)} />
      )}

    </div>
  );
}

// src/features/chatbots/create/flows/FlowComponents.jsx
// ==========================================================
// File: flows/FlowComponents.jsx
// Presentational + panel components for the Flow Builder
// ==========================================================
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Plus, Trash2, Globe, Users, Check, Copy, RefreshCw,
  X, TestTube, Loader2,
} from "lucide-react";
import flowAPI from "@/services/flowService";
import { NODE_META, NODE_W, NODE_H, outHandles, inHandle, bezier } from "./flowConstants";

// ─── SVG Edge ────────────────────────────────────────────────────────────────
export function SvgEdge({ edge, nodes, selected, onSelect, onDelete }) {
  const src = nodes.find(n => n.id === edge.source);
  const tgt = nodes.find(n => n.id === edge.target);
  if (!src || !tgt) return null;
  const handles = outHandles(src);
  const sh  = handles[edge.sourceHandleIdx ?? 0] ?? handles[0];
  const th  = inHandle(tgt);
  const d   = bezier(sh.x, sh.y, th.x, th.y);
  const mx  = (sh.x + th.x) / 2;
  const my  = (sh.y + th.y) / 2;
  const col = selected ? "#6366F1" : "#94A3B8";
  return (
    <g>
      <path d={d} stroke="transparent" strokeWidth={16} fill="none" style={{ cursor: "pointer" }}
        onClick={e => { e.stopPropagation(); onSelect(edge.id); }} />
      <path d={d} stroke={col} strokeWidth={selected ? 2.5 : 1.8} fill="none"
        strokeDasharray={selected ? "7 3" : "none"} style={{ pointerEvents: "none" }} />
      <path d={`M${th.x - 9},${th.y - 5} L${th.x},${th.y} L${th.x - 9},${th.y + 5}`}
        stroke={col} strokeWidth={selected ? 2.5 : 1.8} fill="none" style={{ pointerEvents: "none" }} />
      {selected && (
        <g transform={`translate(${mx},${my})`}
          onClick={e => { e.stopPropagation(); onDelete(edge.id); }} style={{ cursor: "pointer" }}>
          <circle r={9} fill="#fff" stroke="#E2E8F0" strokeWidth={1.5} />
          <line x1={-3.5} y1={-3.5} x2={3.5} y2={3.5} stroke="#EF4444" strokeWidth={2} strokeLinecap="round" />
          <line x1={3.5} y1={-3.5} x2={-3.5} y2={3.5} stroke="#EF4444" strokeWidth={2} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

// ─── Draft Edge ──────────────────────────────────────────────────────────────
export function DraftEdge({ from, to }) {
  return (
    <path d={bezier(from.x, from.y, to.x, to.y)}
      stroke="#6366F1" strokeWidth={2} fill="none" strokeDasharray="6 3"
      style={{ pointerEvents: "none" }} />
  );
}

// ─── Flow Node ───────────────────────────────────────────────────────────────
export function FlowNode({ node, selected, onMouseDown, onConnectStart, onDelete }) {
  const m = NODE_META[node.type] ?? NODE_META.message;
  const { Icon } = m;
  const d = node.data || {};
  const preview = d.text    ? d.text.slice(0, 40) + (d.text.length > 40 ? "…" : "")
    : d.variable ? `→ ${d.variable}`
    : d.branches ? `${d.branches.length} branches`
    : "";
  const handles = outHandles(node);

  return (
    <div style={{ position: "absolute", left: node.position.x, top: node.position.y, width: NODE_W, userSelect: "none", zIndex: selected ? 20 : 10 }}>
      {/* Input handle */}
      {node.type !== "start" && (
        <div title="Connect here" style={{
          position: "absolute", left: -8, top: NODE_H / 2 - 8,
          width: 16, height: 16, borderRadius: "50%",
          background: "#fff", border: `2.5px solid ${m.color}`,
          boxShadow: `0 0 0 3px ${m.color}22`, zIndex: 30, cursor: "crosshair",
        }} />
      )}

      {/* Card */}
      <div data-nodeid={node.id} onMouseDown={e => onMouseDown(node.id, e)} style={{
        borderRadius: 12,
        border: `2px solid ${selected ? m.color : m.border}`,
        background: "#fff",
        boxShadow: selected
          ? `0 0 0 3px ${m.color}30, 0 4px 20px rgba(0,0,0,0.1)`
          : "0 1px 6px rgba(0,0,0,0.07)",
        overflow: "hidden", cursor: "grab",
        transition: "box-shadow 0.15s, border-color 0.15s",
      }}>
        {/* Header */}
        <div style={{ background: m.color, padding: "7px 10px", display: "flex", alignItems: "center", gap: 7 }}>
          <div style={{ width: 22, height: 22, borderRadius: 6, background: "rgba(255,255,255,0.22)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon size={13} color="#fff" />
          </div>
          <span style={{ flex: 1, fontSize: 11, fontWeight: 700, color: "#fff", letterSpacing: "0.03em" }}>{m.label}</span>
          <button
            onMouseDown={e => e.stopPropagation()}
            onClick={e => { e.stopPropagation(); onDelete(node.id); }}
            style={{ width: 18, height: 18, borderRadius: 4, background: "rgba(255,255,255,0.2)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <X size={10} color="#fff" />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "8px 10px", minHeight: 34 }}>
          {preview
            ? <div style={{ fontSize: 11.5, color: "#475569", lineHeight: 1.4 }}>{preview}</div>
            : <div style={{ fontSize: 11, color: "#CBD5E1", fontStyle: "italic" }}>Click to configure…</div>}
        </div>
      </div>

      {/* Output handles */}
      {handles.map(h => {
        const localY = h.y - node.position.y;
        const branchLabel = node.type === "condition"
          ? (node.data?.branches?.[h.i]?.label || `Branch ${h.i + 1}`)
          : null;
        return (
          <div key={h.id} style={{ position: "absolute", right: -8, top: localY - 8, zIndex: 30 }}>
            {branchLabel && (
              <div style={{
                position: "absolute", right: 22, top: "50%", transform: "translateY(-50%)",
                whiteSpace: "nowrap", fontSize: 9, fontWeight: 700, color: m.color,
                background: m.bg, padding: "1px 5px", borderRadius: 4,
                border: `1px solid ${m.border}`, pointerEvents: "none",
              }}>{branchLabel}</div>
            )}
            <div title="Drag to connect"
              onMouseDown={e => { e.stopPropagation(); onConnectStart(e, node.id, h.i); }}
              style={{ width: 16, height: 16, borderRadius: "50%", background: m.color, border: "2.5px solid #fff", boxShadow: `0 0 0 2px ${m.color}55`, cursor: "crosshair" }} />
          </div>
        );
      })}
    </div>
  );
}

// ─── Mini-map ────────────────────────────────────────────────────────────────
export function MiniMap({ nodes, edges, transform, viewW, viewH }) {
  if (!nodes.length) return null;
  const W = 150, H = 100;
  const xs = nodes.map(n => n.position.x), ys = nodes.map(n => n.position.y);
  const x0 = Math.min(...xs) - 20, y0 = Math.min(...ys) - 20;
  const x1 = Math.max(...xs) + NODE_W + 20, y1 = Math.max(...ys) + NODE_H + 20;
  const sc = Math.min(W / (x1 - x0 || 1), H / (y1 - y0 || 1));
  const mp = (x, y) => ({ x: (x - x0) * sc, y: (y - y0) * sc });
  const vp = mp(-transform.x / transform.scale, -transform.y / transform.scale);
  return (
    <div style={{ position: "absolute", bottom: 16, right: 16, width: W + 2, height: H + 2, background: "#fff", border: "1.5px solid #E2E8F0", borderRadius: 10, overflow: "hidden", boxShadow: "0 4px 16px rgba(0,0,0,0.08)", zIndex: 20 }}>
      <svg width={W} height={H}>
        {edges.map(e => {
          const s = nodes.find(n => n.id === e.source), t = nodes.find(n => n.id === e.target);
          if (!s || !t) return null;
          const a = mp(s.position.x + NODE_W, s.position.y + NODE_H / 2);
          const b = mp(t.position.x, t.position.y + NODE_H / 2);
          return <line key={e.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#CBD5E1" strokeWidth={1} />;
        })}
        {nodes.map(n => {
          const meta = NODE_META[n.type];
          const p = mp(n.position.x, n.position.y);
          return <rect key={n.id} x={p.x} y={p.y} width={NODE_W * sc} height={NODE_H * sc} rx={3} fill={meta?.bg ?? "#f1f5f9"} stroke={meta?.color ?? "#CBD5E1"} strokeWidth={1} />;
        })}
        <rect x={vp.x} y={vp.y} width={(viewW / transform.scale) * sc} height={(viewH / transform.scale) * sc}
          fill="rgba(99,102,241,0.08)" stroke="#6366F1" strokeWidth={1.5} rx={2} />
      </svg>
    </div>
  );
}

// ─── Config Panel ─────────────────────────────────────────────────────────────
export function ConfigPanel({ node, webhooks, onUpdateNode, onAddWebhook, onDeleteWebhook, onTestWebhook, onClose }) {
  const m = NODE_META[node.type] ?? NODE_META.message;
  const { Icon } = m;
  const [wf, setWf]       = useState({ name: "", url: "", method: "POST", headers: "{}", body: "{}", trigger: "node_enter" });
  const [wfe, setWfe]     = useState({});
  const [showWF, setShowWF] = useState(false);
  const [testR, setTestR] = useState(null);
  const [testing, setTesting] = useState(false);
  const nwh = webhooks.filter(w => w.node_id === node.id);

  const upd  = (f, v) => onUpdateNode(node.id, { data: { ...node.data, [f]: v } });
  const addQR = () => onUpdateNode(node.id, { data: { ...node.data, quick_replies: [...(node.data.quick_replies ?? []), ""] } });
  const setQR = (i, v) => { const q = [...(node.data.quick_replies ?? [])]; q[i] = v; onUpdateNode(node.id, { data: { ...node.data, quick_replies: q } }); };
  const delQR = i => onUpdateNode(node.id, { data: { ...node.data, quick_replies: (node.data.quick_replies ?? []).filter((_, j) => j !== i) } });
  const updB  = (bi, field, val) => {
    const branches = [...(node.data.branches ?? [])];
    if (field.startsWith("c.")) {
      branches[bi] = { ...branches[bi], condition: { ...(branches[bi].condition ?? {}), [field.slice(2)]: val } };
    } else {
      branches[bi] = { ...branches[bi], [field]: val };
    }
    onUpdateNode(node.id, { data: { ...node.data, branches } });
  };
  const saveWH = async () => {
    const e = {};
    if (!wf.name.trim()) e.name = "Required";
    if (!wf.url.trim())  e.url  = "Required";
    try { JSON.parse(wf.headers); } catch { e.headers = "Invalid JSON"; }
    try { JSON.parse(wf.body); }    catch { e.body    = "Invalid JSON"; }
    if (Object.keys(e).length) { setWfe(e); return; }
    setWfe({});
    await onAddWebhook({ node_id: node.id, name: wf.name, url: wf.url, method: wf.method, trigger: wf.trigger, headers: JSON.parse(wf.headers), body: JSON.parse(wf.body) });
    setShowWF(false);
    setWf({ name: "", url: "", method: "POST", headers: "{}", body: "{}", trigger: "node_enter" });
  };
  const test = async wid => {
    setTesting(true); setTestR(null);
    try { const r = await onTestWebhook(wid, {}); setTestR({ ...r, wid }); }
    finally { setTesting(false); }
  };

  const iS = { width: "100%", padding: "7px 10px", borderRadius: 8, border: "1.5px solid #E2E8F0", fontSize: 12, outline: "none", background: "#fff", color: "#1e293b" };
  const lS = { fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 4 };

  return (
    <div style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: 310, background: "#fff", borderLeft: "1px solid #F1F5F9", boxShadow: "-4px 0 20px rgba(0,0,0,0.06)", display: "flex", flexDirection: "column", zIndex: 40 }}>
      {/* Header */}
      <div style={{ padding: "14px 16px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", gap: 9, flexShrink: 0 }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: m.bg, border: `1.5px solid ${m.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={14} color={m.color} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#1e293b" }}>{m.label}</div>
          <div style={{ fontSize: 10, color: "#94a3b8" }}>Node configuration</div>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: 4, borderRadius: 6 }}>
          <X size={15} color="#94a3b8" />
        </button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px" }}>
        {node.type === "start" && (
          <div style={{ padding: 12, background: "#f0fdf4", borderRadius: 9, border: "1px solid #bbf7d0", color: "#166534", fontSize: 12, lineHeight: 1.6 }}>
            Entry point of your flow. Drag from the right handle to connect to the first message.
          </div>
        )}

        {/* AI Response node */}
        {node.type === "ai_response" && (
          <>
            <div style={{ padding: "10px 12px", background: "#f5f3ff", borderRadius: 9, border: "1px solid #c4b5fd", marginBottom: 14, fontSize: 12, color: "#5b21b6", lineHeight: 1.6 }}>
              ✨ The AI answers the user's message using your knowledge base. Optionally add context or store the reply in a variable.
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={lS}>Extra context / instructions (optional)</label>
              <textarea value={node.data.system_prompt ?? ""} onChange={e => upd("system_prompt", e.target.value)} rows={3}
                placeholder="e.g. Keep the reply under 2 sentences and focus on pricing."
                style={{ ...iS, resize: "vertical", fontFamily: "inherit", lineHeight: 1.5 }} />
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={lS}>Save AI reply as variable (optional)</label>
              <input value={node.data.variable ?? ""} onChange={e => upd("variable", e.target.value.toLowerCase().replace(/\s+/g, "_"))}
                placeholder="ai_reply" style={iS} />
              <div style={{ fontSize: 10, color: "#CBD5E1", marginTop: 3 }}>Reference as {"{{ai_reply}}"} in later nodes</div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={lS}>Quick Reply Buttons after AI reply</label>
              {(node.data.quick_replies ?? []).map((qr, i) => (
                <div key={i} style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                  <input value={qr} onChange={e => setQR(i, e.target.value)} placeholder={`Option ${i + 1}`} style={{ ...iS, flex: 1 }} />
                  <button onClick={() => delQR(i)} style={{ padding: "6px 8px", borderRadius: 7, border: "1px solid #fee2e2", background: "#fff", cursor: "pointer" }}>
                    <X size={12} color="#ef4444" />
                  </button>
                </div>
              ))}
              <button onClick={addQR} style={{ padding: "5px 12px", borderRadius: 7, border: "1.5px dashed #e2e8f0", background: "#f8fafc", cursor: "pointer", fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 5 }}>
                <Plus size={12} /> Add button
              </button>
            </div>
          </>
        )}

        {/* Text */}
        {["message", "lead", "end", "api_call", "input_collect"].includes(node.type) && (
          <div style={{ marginBottom: 14 }}>
            <label style={lS}>{node.type === "input_collect" ? "Agent Question" : "Agent Message"}</label>
            <textarea value={node.data.text ?? ""} onChange={e => upd("text", e.target.value)} rows={3}
              placeholder="What the agent will say…"
              style={{ ...iS, resize: "vertical", fontFamily: "inherit", lineHeight: 1.5 }} />
            <div style={{ fontSize: 10, color: "#CBD5E1", marginTop: 3 }}>Use {"{{variable}}"} to insert slot values</div>
          </div>
        )}

        {/* Variable */}
        {node.type === "input_collect" && (
          <div style={{ marginBottom: 14 }}>
            <label style={lS}>Save response as</label>
            <input value={node.data.variable ?? ""} onChange={e => upd("variable", e.target.value.toLowerCase().replace(/\s+/g, "_"))}
              placeholder="user_name, user_email…" style={iS} />
            <div style={{ fontSize: 10, color: "#CBD5E1", marginTop: 3 }}>Reference as {"{{user_name}}"} in later nodes</div>
          </div>
        )}

        {/* inject_response */}
        {node.type === "api_call" && (
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 12, color: "#475569" }}>
              <input type="checkbox" checked={!!node.data.inject_response} onChange={e => upd("inject_response", e.target.checked)} />
              Inject API response as {"{{api_response}}"}
            </label>
          </div>
        )}

        {/* Quick replies */}
        {["message", "lead", "end", "input_collect"].includes(node.type) && (
          <div style={{ marginBottom: 14 }}>
            <label style={lS}>Quick Reply Buttons</label>
            {(node.data.quick_replies ?? []).map((qr, i) => (
              <div key={i} style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                <input value={qr} onChange={e => setQR(i, e.target.value)} placeholder={`Option ${i + 1}`} style={{ ...iS, flex: 1 }} />
                <button onClick={() => delQR(i)} style={{ padding: "6px 8px", borderRadius: 7, border: "1px solid #fee2e2", background: "#fff", cursor: "pointer" }}>
                  <X size={12} color="#ef4444" />
                </button>
              </div>
            ))}
            <button onClick={addQR} style={{ padding: "5px 12px", borderRadius: 7, border: "1.5px dashed #e2e8f0", background: "#f8fafc", cursor: "pointer", fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 5 }}>
              <Plus size={12} /> Add button
            </button>
          </div>
        )}

        {/* Condition branches */}
        {node.type === "condition" && (
          <div style={{ marginBottom: 14 }}>
            <label style={lS}>Branches</label>
            {(node.data.branches ?? []).map((b, i) => (
              <div key={i} style={{ marginBottom: 10, padding: "10px 12px", background: "#f8fafc", borderRadius: 9, border: "1.5px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 8 }}>{b.default ? "Default" : `Branch ${i + 1}`}</div>
                {!b.default && (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 6 }}>
                      <div>
                        <label style={{ ...lS, fontSize: 9 }}>Variable</label>
                        <input value={b.condition?.variable ?? ""} onChange={e => updB(i, "c.variable", e.target.value)} placeholder="var" style={{ ...iS, fontSize: 11 }} />
                      </div>
                      <div>
                        <label style={{ ...lS, fontSize: 9 }}>Operator</label>
                        <select value={b.condition?.operator ?? "is_set"} onChange={e => updB(i, "c.operator", e.target.value)} style={{ ...iS, fontSize: 11 }}>
                          <option value="is_set">is set</option>
                          <option value="equals">equals</option>
                          <option value="contains">contains</option>
                          <option value="starts_with">starts with</option>
                          <option value="message_contains">message contains</option>
                        </select>
                      </div>
                    </div>
                    {b.condition?.operator !== "is_set" && (
                      <div style={{ marginBottom: 6 }}>
                        <label style={{ ...lS, fontSize: 9 }}>Value</label>
                        <input value={b.condition?.value ?? ""} onChange={e => updB(i, "c.value", e.target.value)} placeholder="compare value" style={{ ...iS, fontSize: 11 }} />
                      </div>
                    )}
                    <div>
                      <label style={{ ...lS, fontSize: 9 }}>Label</label>
                      <input value={b.label ?? ""} onChange={e => updB(i, "label", e.target.value)} placeholder="Yes / No" style={{ ...iS, fontSize: 11 }} />
                    </div>
                  </>
                )}
              </div>
            ))}
            <button onClick={() => {
              const branches = [...(node.data.branches ?? [])];
              const di = branches.findIndex(b => b.default);
              branches.splice(di < 0 ? branches.length : di, 0, { label: "", condition: { variable: "", operator: "is_set", value: "" }, next: "" });
              onUpdateNode(node.id, { data: { ...node.data, branches } });
            }} style={{ padding: "5px 12px", borderRadius: 7, border: "1.5px dashed #e2e8f0", background: "#f8fafc", cursor: "pointer", fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 5 }}>
              <Plus size={12} /> Add branch
            </button>
          </div>
        )}

        {/* Webhooks — only on nodes that produce/capture data worth pushing */}
        {["input_collect", "lead", "end"].includes(node.type) && (
        <div style={{ paddingTop: 14, borderTop: "1px solid #f1f5f9" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "flex", alignItems: "center", gap: 5 }}>
              <Globe size={12} /> Webhooks
            </span>
            <button onClick={() => setShowWF(f => !f)} style={{ padding: "3px 9px", borderRadius: 6, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer", fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
              <Plus size={11} /> Add
            </button>
          </div>
          {nwh.map(wh => (
            <div key={wh.id} style={{ marginBottom: 8, padding: "9px 10px", background: "#f8fafc", borderRadius: 8, border: "1.5px solid #e2e8f0" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#1e293b" }}>{wh.name}</div>
                  <div style={{ fontSize: 10, color: "#94a3b8" }}>{wh.method} {wh.url.slice(0, 38)}{wh.url.length > 38 ? "…" : ""}</div>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  <button onClick={() => test(wh.id)} disabled={testing} style={{ padding: "3px 7px", borderRadius: 6, border: "1.5px solid #dbeafe", background: "#eff6ff", cursor: "pointer", fontSize: 10, color: "#3b82f6", display: "flex", alignItems: "center", gap: 3 }}>
                    {testing ? <Loader2 size={10} style={{ animation: "spin 1s linear infinite" }} /> : <TestTube size={10} />} Test
                  </button>
                  <button onClick={() => onDeleteWebhook(wh.id)} style={{ padding: "3px 6px", borderRadius: 6, border: "1px solid #fee2e2", background: "#fff", cursor: "pointer" }}>
                    <Trash2 size={11} color="#ef4444" />
                  </button>
                </div>
              </div>
              {testR?.wid === wh.id && (
                <div style={{ marginTop: 6, padding: "6px 8px", borderRadius: 6, background: testR.success ? "#f0fdf4" : "#fef2f2", border: `1px solid ${testR.success ? "#bbf7d0" : "#fecaca"}`, fontSize: 10, color: testR.success ? "#166534" : "#991b1b" }}>
                  HTTP {testR.http_status} — {testR.duration_ms}ms
                </div>
              )}
            </div>
          ))}
          {showWF && (
            <div style={{ padding: 12, background: "#f8fafc", borderRadius: 9, border: "1.5px solid #e2e8f0", marginTop: 6 }}>
              {[
                ["name", "Name",  "text", "e.g. Send to CRM"],
                ["url",  "URL",   "text", "https://api.example.com/leads"],
              ].map(([key, label, type, ph]) => (
                <div key={key} style={{ marginBottom: 8 }}>
                  <label style={lS}>{label}</label>
                  <input type={type} value={wf[key]} onChange={e => setWf(f => ({ ...f, [key]: e.target.value }))}
                    placeholder={ph} style={{ ...iS, borderColor: wfe[key] ? "#ef4444" : "#E2E8F0" }} />
                  {wfe[key] && <div style={{ fontSize: 10, color: "#ef4444" }}>{wfe[key]}</div>}
                </div>
              ))}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
                <div>
                  <label style={lS}>Method</label>
                  <select value={wf.method} onChange={e => setWf(f => ({ ...f, method: e.target.value }))} style={iS}>
                    <option>POST</option><option>GET</option><option>PUT</option><option>PATCH</option>
                  </select>
                </div>
                <div>
                  <label style={lS}>Trigger</label>
                  <select value={wf.trigger} onChange={e => setWf(f => ({ ...f, trigger: e.target.value }))} style={iS}>
                    <option value="node_enter">On enter</option>
                    <option value="node_exit">On exit</option>
                  </select>
                </div>
              </div>
              {[
                ["headers", "Headers (JSON)", wfe.headers],
                ["body",    "Body (JSON)",    wfe.body],
              ].map(([key, label, err]) => (
                <div key={key} style={{ marginBottom: 8 }}>
                  <label style={lS}>{label}</label>
                  <textarea value={wf[key]} onChange={e => setWf(f => ({ ...f, [key]: e.target.value }))}
                    rows={key === "body" ? 3 : 2}
                    style={{ ...iS, resize: "vertical", fontFamily: "monospace", borderColor: err ? "#ef4444" : "#E2E8F0" }} />
                  {err && <div style={{ fontSize: 10, color: "#ef4444" }}>{err}</div>}
                </div>
              ))}
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={saveWH} style={{ flex: 1, padding: "7px", borderRadius: 8, background: "#1e293b", color: "#fff", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>Save</button>
                <button onClick={() => setShowWF(false)} style={{ padding: "7px 12px", borderRadius: 8, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer", fontSize: 12, color: "#64748b" }}>Cancel</button>
              </div>
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}

// ─── Leads Panel ─────────────────────────────────────────────────────────────
export function LeadsPanel({ chatbotId, onClose }) {
  const [leads, setLeads]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied]   = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await flowAPI.getLeads(chatbotId);
      setLeads(data.results ?? []);
    } finally {
      setLoading(false);
    }
  }, [chatbotId]);

  useEffect(() => { load(); }, [load]);

  const del  = async id => { await flowAPI.deleteLead(id); setLeads(ls => ls.filter(l => l.id !== id)); };
  const keys = useMemo(() => [...new Set(leads.flatMap(l => Object.keys(l.data ?? {})))], [leads]);
  const csv  = () => {
    if (!leads.length) return;
    const rows = leads.map(l => [
      new Date(l.created_at).toLocaleDateString(),
      ...keys.map(k => `"${(l.data[k] ?? "").toString().replace(/"/g, '""')}"`),
    ].join(","));
    navigator.clipboard.writeText([["Date", ...keys].join(","), ...rows].join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: 460, background: "#fff", borderLeft: "1px solid #F1F5F9", boxShadow: "-4px 0 20px rgba(0,0,0,0.06)", display: "flex", flexDirection: "column", zIndex: 40 }}>
      <div style={{ padding: "14px 16px", borderBottom: "1px solid #f1f5f9", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        <Users size={16} color="#06B6D4" />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#1e293b" }}>Captured Leads</div>
          <div style={{ fontSize: 10, color: "#94a3b8" }}>{leads.length} total</div>
        </div>
        <button onClick={csv} style={{ padding: "4px 9px", borderRadius: 7, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer", fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
          {copied ? <Check size={11} color="#10b981" /> : <Copy size={11} />} {copied ? "Copied!" : "CSV"}
        </button>
        <button onClick={load} style={{ padding: "4px 6px", borderRadius: 7, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer" }}>
          <RefreshCw size={12} color="#64748b" />
        </button>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
          <X size={15} color="#94a3b8" />
        </button>
      </div>
      <div style={{ flex: 1, overflowY: "auto" }}>
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 200, gap: 8, color: "#94a3b8", fontSize: 13 }}>
            <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> Loading…
          </div>
        ) : !leads.length ? (
          <div style={{ textAlign: "center", padding: "50px 20px", color: "#94a3b8" }}>
            <Users size={28} style={{ margin: "0 auto 10px", opacity: 0.3 }} />
            <div style={{ fontSize: 13 }}>No leads yet.</div>
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ background: "#f8fafc", position: "sticky", top: 0 }}>
                <th style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, color: "#475569", borderBottom: "1px solid #e2e8f0", fontSize: 11 }}>Date</th>
                {keys.map(k => (
                  <th key={k} style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, color: "#475569", borderBottom: "1px solid #e2e8f0", fontSize: 11, textTransform: "capitalize" }}>
                    {k.replace(/_/g, " ")}
                  </th>
                ))}
                <th style={{ borderBottom: "1px solid #e2e8f0" }} />
              </tr>
            </thead>
            <tbody>
              {leads.map(l => (
                <tr key={l.id} style={{ borderBottom: "1px solid #f8fafc" }}>
                  <td style={{ padding: "8px 12px", color: "#64748b" }}>{new Date(l.created_at).toLocaleDateString()}</td>
                  {keys.map(k => (
                    <td key={k} style={{ padding: "8px 12px", color: "#1e293b" }}>
                      {l.data[k] ?? <span style={{ color: "#CBD5E1" }}>—</span>}
                    </td>
                  ))}
                  <td style={{ padding: "8px 12px" }}>
                    <button onClick={() => del(l.id)} style={{ padding: "3px 6px", borderRadius: 5, border: "1px solid #fee2e2", background: "#fff", cursor: "pointer" }}>
                      <Trash2 size={11} color="#ef4444" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

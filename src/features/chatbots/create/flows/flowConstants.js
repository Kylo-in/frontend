// src/features/chatbots/create/flows/flowConstants.js
// ==========================================================
// File: flows/flowConstants.js
// Shared constants, node metadata, and pure helpers
// ==========================================================
import {
  Play, MessageSquare, MousePointer, GitBranch, Globe, Flag, Users, Sparkles,
} from "lucide-react";

export const NODE_W = 220;
export const NODE_H = 72;

export const NODE_META = {
  start:         { label: "Start",         Icon: Play,          color: "#10B981", bg: "#ECFDF5", border: "#6EE7B7" },
  message:       { label: "Message",       Icon: MessageSquare, color: "#3B82F6", bg: "#EFF6FF", border: "#93C5FD" },
  input_collect: { label: "Collect Input", Icon: MousePointer,  color: "#8B5CF6", bg: "#F5F3FF", border: "#C4B5FD" },
  condition:     { label: "Condition",     Icon: GitBranch,     color: "#F59E0B", bg: "#FFFBEB", border: "#FCD34D" },
  api_call:      { label: "API Call",      Icon: Globe,         color: "#EC4899", bg: "#FDF2F8", border: "#F9A8D4" },
  lead:          { label: "Save Lead",     Icon: Users,         color: "#06B6D4", bg: "#ECFEFF", border: "#67E8F9" },
  end:           { label: "End",           Icon: Flag,          color: "#6B7280", bg: "#F9FAFB", border: "#D1D5DB" },
  ai_response:   { label: "AI Response",   Icon: Sparkles,      color: "#7C3AED", bg: "#F5F3FF", border: "#A78BFA" },
};

export const ADDABLE = ["message", "input_collect", "condition", "ai_response", "api_call", "lead", "end"];

// ─── ID generators ───────────────────────────────────────────────────────────
let _nid = 0;
export const gid  = () => `n_${Date.now()}_${++_nid}`;
export const geid = () => `e_${Date.now()}_${++_nid}`;

// ─── Template builder ────────────────────────────────────────────────────────
// Each template is a function so fresh IDs are generated every time it's applied.
export const TEMPLATES = [
  {
    id: "lead_capture",
    name: "Lead Capture",
    description: "Greet visitor → collect name + email → save lead",
    emoji: "📋",
    build: () => {
      const s    = { id: gid(), type: "start",         position: { x: 60,   y: 200 }, data: { label: "Start" } };
      const greet= { id: gid(), type: "message",       position: { x: 320,  y: 200 }, data: { text: "Hi there! 👋 What brings you here today?", quick_replies: ["Get a demo", "Have a question", "Just browsing"] } };
      const name = { id: gid(), type: "input_collect", position: { x: 600,  y: 200 }, data: { text: "Great! What's your name?", variable: "user_name", quick_replies: [] } };
      const email= { id: gid(), type: "input_collect", position: { x: 880,  y: 200 }, data: { text: "Nice to meet you, {{user_name}}! What's your email address?", variable: "user_email", quick_replies: [] } };
      const lead = { id: gid(), type: "lead",          position: { x: 1160, y: 200 }, data: { text: "Thanks {{user_name}}! We've saved your details." } };
      const end  = { id: gid(), type: "end",           position: { x: 1440, y: 200 }, data: { text: "Someone from our team will reach out to {{user_email}} shortly. Have a great day! 👋" } };
      const nodes = [s, greet, name, email, lead, end];
      const edges = [
        { id: geid(), source: s.id,     target: greet.id, sourceHandleIdx: 0 },
        { id: geid(), source: greet.id, target: name.id,  sourceHandleIdx: 0 },
        { id: geid(), source: name.id,  target: email.id, sourceHandleIdx: 0 },
        { id: geid(), source: email.id, target: lead.id,  sourceHandleIdx: 0 },
        { id: geid(), source: lead.id,  target: end.id,   sourceHandleIdx: 0 },
      ];
      return { nodes, edges };
    },
  },
  {
    id: "support_triage",
    name: "Support Triage",
    description: "Route visitors to billing, technical, or general support",
    emoji: "🎯",
    build: () => {
      const s     = { id: gid(), type: "start",     position: { x: 60,   y: 250 }, data: { label: "Start" } };
      const greet = { id: gid(), type: "message",   position: { x: 320,  y: 250 }, data: { text: "Hello! How can I help you today?", quick_replies: ["Billing question", "Technical issue", "Other"] } };
      const cond  = { id: gid(), type: "condition", position: { x: 600,  y: 250 }, data: { branches: [
        { label: "Billing",   condition: { variable: "", operator: "message_contains", value: "billing" },   next: "" },
        { label: "Technical", condition: { variable: "", operator: "message_contains", value: "technical" }, next: "" },
        { label: "Default",   default: true, next: "" },
      ] } };
      const bill  = { id: gid(), type: "message",       position: { x: 900,  y: 80  }, data: { text: "For billing questions please email billing@yourcompany.com or visit our billing portal.", quick_replies: [] } };
      const tech  = { id: gid(), type: "message",       position: { x: 900,  y: 250 }, data: { text: "Please describe your technical issue and I'll do my best to help.", quick_replies: [] } };
      const gen   = { id: gid(), type: "input_collect", position: { x: 900,  y: 420 }, data: { text: "Let me connect you with our team. What's your email address?", variable: "support_email", quick_replies: [] } };
      const lead  = { id: gid(), type: "lead",          position: { x: 1180, y: 420 }, data: { text: "Got it! We'll get back to you at {{support_email}}." } };
      const end1  = { id: gid(), type: "end",           position: { x: 1180, y: 80  }, data: { text: "Happy to help! Is there anything else?" } };
      const end2  = { id: gid(), type: "end",           position: { x: 1180, y: 250 }, data: { text: "Good luck! Feel free to come back if you need more help." } };
      const end3  = { id: gid(), type: "end",           position: { x: 1460, y: 420 }, data: { text: "Thanks! Our team will reach out soon." } };

      // Wire condition branches to their targets
      cond.data.branches[0].next = bill.id;
      cond.data.branches[1].next = tech.id;
      cond.data.branches[2].next = gen.id;

      const nodes = [s, greet, cond, bill, tech, gen, lead, end1, end2, end3];
      const edges = [
        { id: geid(), source: s.id,    target: greet.id, sourceHandleIdx: 0 },
        { id: geid(), source: greet.id,target: cond.id,  sourceHandleIdx: 0 },
        { id: geid(), source: cond.id, target: bill.id,  sourceHandleIdx: 0 },
        { id: geid(), source: cond.id, target: tech.id,  sourceHandleIdx: 1 },
        { id: geid(), source: cond.id, target: gen.id,   sourceHandleIdx: 2 },
        { id: geid(), source: bill.id, target: end1.id,  sourceHandleIdx: 0 },
        { id: geid(), source: tech.id, target: end2.id,  sourceHandleIdx: 0 },
        { id: geid(), source: gen.id,  target: lead.id,  sourceHandleIdx: 0 },
        { id: geid(), source: lead.id, target: end3.id,  sourceHandleIdx: 0 },
      ];
      return { nodes, edges };
    },
  },
  {
    id: "product_demo",
    name: "Book a Demo",
    description: "Qualify visitor interest and book a product demo",
    emoji: "🚀",
    build: () => {
      const s      = { id: gid(), type: "start",         position: { x: 60,   y: 200 }, data: { label: "Start" } };
      const intro  = { id: gid(), type: "message",       position: { x: 320,  y: 200 }, data: { text: "Hi! 👋 Interested in seeing what we can do for you?", quick_replies: ["Yes, show me!", "Tell me more first", "Not right now"] } };
      const name   = { id: gid(), type: "input_collect", position: { x: 600,  y: 200 }, data: { text: "Awesome! What's your name?", variable: "user_name", quick_replies: [] } };
      const company= { id: gid(), type: "input_collect", position: { x: 880,  y: 200 }, data: { text: "And your company name, {{user_name}}?", variable: "company", quick_replies: [] } };
      const email  = { id: gid(), type: "input_collect", position: { x: 1160, y: 200 }, data: { text: "Perfect! What's the best email to send the demo invite to?", variable: "user_email", quick_replies: [] } };
      const lead   = { id: gid(), type: "lead",          position: { x: 1440, y: 200 }, data: { text: "You're all set, {{user_name}}!" } };
      const end    = { id: gid(), type: "end",           position: { x: 1720, y: 200 }, data: { text: "A calendar invite is on its way to {{user_email}}. Looking forward to meeting you! 🎉" } };
      const nodes = [s, intro, name, company, email, lead, end];
      const edges = [
        { id: geid(), source: s.id,      target: intro.id,   sourceHandleIdx: 0 },
        { id: geid(), source: intro.id,  target: name.id,    sourceHandleIdx: 0 },
        { id: geid(), source: name.id,   target: company.id, sourceHandleIdx: 0 },
        { id: geid(), source: company.id,target: email.id,   sourceHandleIdx: 0 },
        { id: geid(), source: email.id,  target: lead.id,    sourceHandleIdx: 0 },
        { id: geid(), source: lead.id,   target: end.id,     sourceHandleIdx: 0 },
      ];
      return { nodes, edges };
    },
  },
];

// ─── Node factory ────────────────────────────────────────────────────────────
export function makeNode(type, x = 200, y = 200) {
  const id = gid();
  if (type === "start")         return { id, type, position: { x, y }, data: { label: "Start" } };
  if (type === "message")       return { id, type, position: { x, y }, data: { text: "", quick_replies: [] } };
  if (type === "input_collect") return { id, type, position: { x, y }, data: { text: "What is your name?", variable: "user_name", quick_replies: [] } };
  if (type === "condition")     return { id, type, position: { x, y }, data: { branches: [
    { label: "Yes",     condition: { variable: "", operator: "is_set", value: "" }, next: "" },
    { label: "Default", default: true, next: "" },
  ] } };
  if (type === "ai_response")   return { id, type, position: { x, y }, data: { system_prompt: "", variable: "", quick_replies: [] } };
  if (type === "api_call")      return { id, type, position: { x, y }, data: { text: "", inject_response: false } };
  if (type === "lead")          return { id, type, position: { x, y }, data: { text: "Thanks! Your info has been saved." } };
  if (type === "end")           return { id, type, position: { x, y }, data: { text: "Thanks for chatting!" } };
  return { id, type, position: { x, y }, data: {} };
}

// ─── Handle geometry ─────────────────────────────────────────────────────────
export function outHandles(node) {
  if (node.type === "condition") {
    return (node.data?.branches || []).map((b, i) => ({
      id: `h${i}`, i,
      x: node.position.x + NODE_W,
      y: node.position.y + 20 + i * 24,
    }));
  }
  return [{ id: "h0", i: 0, x: node.position.x + NODE_W, y: node.position.y + NODE_H / 2 }];
}

export function inHandle(node) {
  return { x: node.position.x, y: node.position.y + NODE_H / 2 };
}

// ─── SVG bezier path ─────────────────────────────────────────────────────────
export function bezier(sx, sy, tx, ty) {
  const cx = Math.max(Math.abs(tx - sx) * 0.5, 60);
  return `M${sx},${sy} C${sx + cx},${sy} ${tx - cx},${ty} ${tx},${ty}`;
}

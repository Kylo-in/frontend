// src/components/ui/KyloIcons.jsx
//
// Thin re-export layer over lucide-react.
//
// This used to be 30+ hand-rolled SVG components. We swapped them for
// lucide-react (already a project dependency) so we stop maintaining a
// parallel icon set. Every export name is preserved and every export is
// a real React component that accepts `size`, `color`, `strokeWidth`,
// `className`, `style`, etc. — the lucide API.
//
// CALLERS DO NOT NEED CHANGES. `<IconChat size={14} />` still works.
// Over time, new code should import the lucide names directly:
//
//   import { MessageCircle } from "lucide-react";
//
// rather than going through this shim. But leaving the shim in place
// keeps existing call sites compiling and lets the migration be
// incremental.
//
// ICON LIBRARY POLICY — max two libraries, each with a fixed role:
//   1. lucide-react (stroke)      — ALL UI chrome: nav, buttons, tables,
//      inputs, toasts. Default choice for any new icon.
//   2. react-icons/pi (Phosphor Fill) — ONLY solid illustrative glyphs
//      inside tinted tiles (e.g. the catalog template picker). Import
//      per-icon from "react-icons/pi"; no other react-icons sets.
// Brand marks (WhatsApp, Messenger, Instagram…) live in BrandIcons.jsx —
// official logo paths, not an icon library.
// Do NOT add heroicons/tabler/fontawesome/etc. — pick from the two above.

import {
  MessageCircle,
  Bot,
  BarChart3,
  Inbox,
  Database,
  Plug,
  Users,
  Settings,
  Search,
  Bell,
  HelpCircle,
  Plus,
  MoreHorizontal,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Check,
  Clock,
  Filter,
  RefreshCw,
  Eye,
  PanelLeftClose,
  Globe,
  FileText,
  Send,
  Copy,
  Code,
  Upload,
  Zap,
} from "lucide-react";

// ── Name map ────────────────────────────────────────────────────────────
// Old proprietary name → lucide-react component. Numbering matches the
// original KyloIcons.jsx so reviewers can spot-check the migration.
export const IconChat         = MessageCircle;     // chat bubble
export const IconBots         = Bot;
export const IconAnalytics    = BarChart3;
export const IconInbox        = Inbox;
export const IconSources      = Database;          // was a doc-w/-lines glyph
export const IconIntegrate    = Plug;              // was a chain-link glyph
export const IconTeam         = Users;
export const IconSettings     = Settings;
export const IconSearch       = Search;
export const IconBell         = Bell;
export const IconHelp         = HelpCircle;
export const IconPlus         = Plus;
export const IconMore         = MoreHorizontal;
export const IconChevDown     = ChevronDown;
export const IconChevRight    = ChevronRight;
export const IconChevLeft     = ChevronLeft;
export const IconTrend        = TrendingUp;
export const IconTrendDown    = TrendingDown;
export const IconSparkle      = Sparkles;
export const IconCheck        = Check;
export const IconClock        = Clock;
export const IconFilter       = Filter;
export const IconRefresh      = RefreshCw;
export const IconEye          = Eye;
export const IconCollapseLeft = PanelLeftClose;
export const IconGlobe        = Globe;
export const IconFileText     = FileText;
export const IconSend         = Send;
export const IconCopy         = Copy;
export const IconCode         = Code;
export const IconUpload       = Upload;
export const IconZap          = Zap;

// Convenience named-object export for places that spread `Icon.xxx`.
// Preserves the original shape exactly.
export const Icon = {
  chat: IconChat, bots: IconBots, analytics: IconAnalytics, inbox: IconInbox,
  sources: IconSources, integrate: IconIntegrate, team: IconTeam, settings: IconSettings,
  search: IconSearch, bell: IconBell, help: IconHelp, plus: IconPlus, more: IconMore,
  chevDown: IconChevDown, chevRight: IconChevRight, chevLeft: IconChevLeft,
  trend: IconTrend, trendDown: IconTrendDown, sparkle: IconSparkle, check: IconCheck,
  clock: IconClock, filter: IconFilter, refresh: IconRefresh, eye: IconEye,
  collapseLeft: IconCollapseLeft, globe: IconGlobe, fileText: IconFileText,
  send: IconSend, copy: IconCopy, code: IconCode, upload: IconUpload, zap: IconZap,
};

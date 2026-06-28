// src/features/onboarding/OnboardingPage.jsx
//
// Redesigned first-time setup. Two-column layout that mirrors AuthLayout:
//   • Left — always-dark brand rail with concentric rings, the Kylo logo,
//     a vertical stepper (5 steps), and a rotating testimonial card.
//   • Right — theme-aware form panel with a top utility bar
//     (Step X of 5 · Skip for now · theme toggle), a centered content
//     column, and a sticky footer with Back / Continue.
//
// Steps:
//   1. About you            — name + role chips
//   2. Your business        — company + team size
//   3. What it should do    — use case + deployment channels (multi)
//   4. Languages & scale    — primary language + monthly volume
//   5. Connect              — product website (optional, last step)
//
// Submits to POST /users/me/onboarding/. The server flips is_onboarded
// = true, the AuthContext is updated, and the OnboardingGate stops
// redirecting the user back here.

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  User,
  Building2,
  Users,
  Target,
  Sparkles,
  Globe,
  Languages,
  TrendingUp,
  ArrowLeft,
  ArrowRight,
  Loader,
  Check,
  Sun,
  Moon,
  LogOut,
  MessageSquare,
  MessageCircle,
  Package,
  Calendar,
  ChevronDown,
  Megaphone,
} from "lucide-react";
import kyloAPI from "@/services/apiClient";
import { toast } from "@/lib/toast";
import { useAuth } from "@/context/AuthContext";
import useTheme from "@/hooks/useTheme";
import logoWhite from "../../assets/kylo-logo-white.png";

// ───────────────────────────────────────────────────────────────
// Step metadata — shown in the left rail
// ───────────────────────────────────────────────────────────────
const STEPS = [
  { key: "about",     title: "About you",          subtitle: "Tell us who you are" },
  { key: "business",  title: "Your business",      subtitle: "Company & team" },
  { key: "goals",     title: "What it should do",  subtitle: "Goals & channels" },
  { key: "scale",     title: "Languages & scale",  subtitle: "Reach & volume" },
  { key: "connect",   title: "Connect",            subtitle: "Train your first agent" },
];

// ───────────────────────────────────────────────────────────────
// Static option sets
// ───────────────────────────────────────────────────────────────
const ROLES = [
  "Founder / Owner",
  "Marketing",
  "Customer support",
  "Sales",
  "Operations",
  "Developer",
  "Other",
];

const TEAM_SIZES = ["Just me", "2–10", "11–50", "51–200", "201–1000", "1000+"];

const BUSINESS_TYPES = [
  "E-commerce",
  "SaaS / Software",
  "Agency / Consulting",
  "Education",
  "Healthcare",
  "Financial services",
  "Real estate",
  "Hospitality / Travel",
  "Other",
];

// Step 3 — "Primary goals" card grid (multi-select). `value` is what we
// persist in user.goals; label/desc/icon are presentational only.
const GOALS = [
  { value: "answer_faqs",       label: "Answer questions 24/7",  desc: "Deflect repetitive FAQs",        icon: MessageSquare },
  { value: "capture_leads",     label: "Capture leads",          desc: "Qualify visitors on your site",  icon: Target },
  { value: "order_support",     label: "Order & shipping help",  desc: "Track, return, exchange",        icon: Package },
  { value: "book_appointments", label: "Book appointments",      desc: "Schedule visits & demos",        icon: Calendar },
  { value: "recommend",         label: "Recommend products",     desc: "Guide buyers to the right pick", icon: TrendingUp },
  { value: "internal",          label: "Internal / HR assistant",desc: "Answer staff queries",           icon: Users },
];

// Step 3 — deploy selector (single-select cards). Each maps to the set of
// raw channel values stored in user.deployment_channels, so "Both channels"
// persists exactly the same list the old multi-select would have.
const DEPLOY_OPTIONS = [
  { value: "website",  label: "Website widget", desc: "Embed on your site",             icon: Globe,         channels: ["website"] },
  { value: "whatsapp", label: "WhatsApp",       desc: "Meet customers where they chat", icon: MessageCircle, channels: ["whatsapp"] },
  { value: "both",     label: "Both channels",  desc: "Web widget + WhatsApp",          icon: Sparkles,      channels: ["website", "whatsapp"] },
];

// Step 5 — "How did you hear about Kylo?" → persisted to referral_source.
const REFERRAL_SOURCES = [
  "Google search",
  "YouTube",
  "LinkedIn",
  "Twitter / X",
  "Friend or colleague",
  "Online ad",
  "Blog or article",
  "Other",
];

const LANGUAGES = [
  "English",
  "हिन्दी (Hindi)",
  "தமிழ் (Tamil)",
  "తెలుగు (Telugu)",
  "मराठी (Marathi)",
  "বাংলা (Bengali)",
  "ગુજરાતી (Gujarati)",
  "Other",
];

const VOLUMES = [
  "Under 100 / month",
  "100–500 / month",
  "500–2,000 / month",
  "2,000–10,000 / month",
  "10,000+ / month",
  "Not sure yet",
];

// Rotating testimonial — keyed off the active step so the rail doesn't
// feel static across the 5-screen flow.
const TESTIMONIALS = [
  {
    quote: "We set up our WhatsApp bot before lunch and it handled 40 customer chats by evening.",
    name:  "Meera J.",
    role:  "Founder, Kashvi Skincare",
  },
  {
    quote: "Replaced our chat agency overnight. Same answers, ₹40K saved every month.",
    name:  "Arjun P.",
    role:  "COO, Routely",
  },
  {
    quote: "Our website now qualifies leads while we sleep — the bot books demos straight into our calendar.",
    name:  "Sneha R.",
    role:  "Marketing Lead, Foldspace",
  },
  {
    quote: "Multilingual support out of the box. Our Tamil and Hindi users actually get answered now.",
    name:  "Vikram S.",
    role:  "Head of CX, Sthayi Foods",
  },
  {
    quote: "Trained on our docs in 5 minutes. Support tickets are down ~60%.",
    name:  "Anika V.",
    role:  "PM, Northloop",
  },
];

// ───────────────────────────────────────────────────────────────
// Small presentational helpers
// ───────────────────────────────────────────────────────────────
function StepHeader({ icon: Icon, eyebrow, title, subtitle }) {
  // Headline is intentionally restrained — at the form-column's working
  // width a 4xl/5xl heading stretches across multiple lines and feels
  // shouty. 26–28px with tight tracking keeps the page feeling premium
  // and balanced against the left rail.
  return (
    <div className="mb-8">
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-50 dark:bg-accent-500/10 text-accent-700 dark:text-accent-300 text-[11px] font-medium ring-1 ring-accent-100 dark:ring-accent-500/20 mb-4">
        <Icon className="w-3 h-3" />
        {eyebrow}
      </div>
      <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tighter-num text-text leading-[1.2]">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-2 text-text-muted text-sm leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}

function FieldLabel({ children, optional }) {
  // "Optional" demoted from inline punctuation to a tiny pill — reads
  // cleaner and stops the eye from anchoring on the word "optional"
  // beside every label.
  return (
    <div className="flex items-baseline justify-between gap-2 mb-2">
      <label className="block text-[13px] font-semibold text-text">
        {children}
      </label>
      {optional && (
        <span className="text-[10px] uppercase tracking-wider text-text-subtle font-medium">
          Optional
        </span>
      )}
    </div>
  );
}

function TextField({ id, value, onChange, placeholder, icon: Icon, autoFocus, error }) {
  // Wrapper + input match the auth pages 1:1 — same border tokens,
  // same focus-within ring, same `.auth-input` class to suppress the
  // duplicate browser focus ring on autofill. Anything visual that
  // changes here should also change on Login/Signup.
  return (
    <div
      className={`flex items-center bg-surface border rounded-xl transition ${
        error ? "border-error-500" : "border-border focus-within:border-border-strong"
      }`}
    >
      {Icon && <Icon className="ml-3.5 h-4 w-4 text-text-subtle" />}
      <input
        id={id}
        name={id}
        type="text"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="auth-input flex-grow px-3 py-3 text-sm bg-transparent outline-none text-text placeholder-text-subtle"
      />
    </div>
  );
}

// Chip selector — single-select.
function Chips({ options, value, onChange }) {
  const items = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o
  );
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(active ? "" : opt.value)}
            className={`px-3 py-1.5 rounded-full text-[12.5px] font-medium transition border ${
              active
                ? "bg-accent-500 text-white border-accent-500"
                : "bg-surface text-text-muted border-border hover:border-border-strong hover:text-text hover:bg-surface-muted"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// Selectable card — used by the step-3 goal grid (multi) and deploy row
// (single). `multi` only changes the indicator shape (square check vs radio).
function OptionCard({ option, active, onClick, multi, stacked }) {
  const Icon = option.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`group relative text-left p-4 rounded-xl border transition ${
        stacked ? "" : "flex items-start gap-3"
      } ${
        active
          ? "border-accent-500 bg-accent-50 dark:bg-accent-500/10 ring-1 ring-accent-500/30"
          : "border-border bg-surface hover:border-border-strong hover:bg-surface-muted"
      }`}
    >
      {/* selection indicator — top-right */}
      <span
        className={`absolute top-3 right-3 grid place-items-center w-4 h-4 border transition ${
          multi ? "rounded" : "rounded-full"
        } ${
          active
            ? "bg-accent-500 border-accent-500 text-white"
            : "border-border bg-surface"
        }`}
      >
        {active &&
          (multi ? (
            <Check className="w-3 h-3" strokeWidth={3} />
          ) : (
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
          ))}
      </span>

      <span
        className={`flex-shrink-0 grid place-items-center w-10 h-10 rounded-lg transition ${
          stacked ? "mb-3" : ""
        } ${
          active
            ? "bg-accent-500 text-white"
            : "bg-surface-muted text-text-muted group-hover:text-text"
        }`}
      >
        <Icon className="w-5 h-5" />
      </span>

      <span className={`min-w-0 ${stacked ? "block pr-6" : "flex-1 pr-6"}`}>
        <span className="block text-[13.5px] font-semibold text-text leading-snug">
          {option.label}
        </span>
        <span className="block text-[12px] text-text-muted mt-0.5 leading-snug">
          {option.desc}
        </span>
      </span>
    </button>
  );
}

// Custom dropdown — replaces the native <select> so the open list is
// theme-aware (dark popover, accent highlight, check on the selected row)
// instead of the OS's jarring white menu. Closes on outside-click / Escape.
function SelectField({ id, value, onChange, options, placeholder, icon: Icon }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (o) => {
    onChange(o);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        id={id}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center bg-surface border rounded-xl transition ${
          open ? "border-border-strong" : "border-border hover:border-border-strong"
        }`}
      >
        {Icon && <Icon className="ml-3.5 h-4 w-4 text-text-subtle" />}
        <span
          className={`flex-grow text-left px-3 py-3 text-sm ${
            value ? "text-text" : "text-text-subtle"
          }`}
        >
          {value || placeholder}
        </span>
        <ChevronDown
          className={`mr-3.5 h-4 w-4 text-text-subtle transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute z-30 mt-1.5 w-full max-h-64 overflow-y-auto rounded-xl border border-border bg-surface shadow-lg shadow-black/20 py-1.5"
        >
          {options.map((o) => {
            const active = o === value;
            return (
              <li key={o} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => choose(o)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-sm text-left transition ${
                    active
                      ? "bg-accent-500/10 text-accent-700 dark:text-accent-300 font-medium"
                      : "text-text-muted hover:bg-surface-muted hover:text-text"
                  }`}
                >
                  <span>{o}</span>
                  {active && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// Step 5 summary — surfaces the plan/template/channels we derive from the
// answers given so far. Purely presentational; the values are recomputed on
// the client (not persisted).
function RecommendedCard({ plan, template, channels }) {
  return (
    <div className="rounded-xl border border-accent-500/30 bg-accent-50 dark:bg-accent-500/10 p-4">
      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent-700 dark:text-accent-300 mb-2.5">
        <Sparkles className="w-3.5 h-3.5" />
        Recommended for you
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-[13px]">
        <span className="text-text-muted">
          Plan: <span className="font-semibold text-text">{plan}</span>
        </span>
        <span className="text-text-muted">
          Template: <span className="font-semibold text-text">{template}</span>
        </span>
        <span className="text-text-muted">
          Channels: <span className="font-semibold text-text">{channels}</span>
        </span>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// Left rail — stepper + testimonial
// ───────────────────────────────────────────────────────────────
function StepperItem({ index, step, state, isLast }) {
  // state: "done" | "active" | "todo"
  const bubble =
    state === "done"
      ? "bg-accent-500 text-white border-accent-500"
      : state === "active"
      ? "bg-accent-500/15 text-accent-300 border-accent-400 ring-4 ring-accent-500/15"
      : "bg-white/[0.03] text-neutral-500 border-white/10";

  const title =
    state === "todo"
      ? "text-neutral-500"
      : state === "active"
      ? "text-white"
      : "text-neutral-300";

  const subtitle =
    state === "todo"
      ? "text-neutral-600"
      : state === "active"
      ? "text-neutral-400"
      : "text-neutral-500";

  // Connector line tone — solid accent for steps already finished,
  // muted white for upcoming steps. The line sits underneath the
  // bubble (visually it starts at the bubble's bottom edge).
  const connector =
    state === "done" ? "bg-accent-500" : "bg-white/10";

  return (
    <li className="relative flex items-start gap-4">
      {/* Vertical connector to the next step. Absolute-positioned so it
          lines up under the center of the 36px bubble (left:18px =
          bubble center). It starts at this bubble's bottom edge (top-9 =
          36px) and stops exactly at the next bubble's top edge:
          height = li height (100%) + 28px row gap − 36px bubble = 100% − 8px.
          This keeps the line out from behind the translucent bubbles, so
          it no longer shows through the step numbers. */}
      {!isLast && (
        <span
          aria-hidden
          className={`absolute left-[18px] top-9 w-px h-[calc(100%-8px)] -translate-x-1/2 ${connector}`}
        />
      )}

      <div
        className={`relative z-10 flex-shrink-0 w-9 h-9 rounded-full grid place-items-center text-sm font-semibold border transition ${bubble}`}
      >
        {state === "done" ? <Check className="w-4 h-4" strokeWidth={3} /> : index + 1}
      </div>
      <div className="pt-1">
        <div className={`text-sm font-semibold tracking-tight ${title}`}>
          {step.title}
        </div>
        <div className={`text-[12px] mt-0.5 ${subtitle}`}>{step.subtitle}</div>
      </div>
    </li>
  );
}

function LeftRail({ step }) {
  const testimonial = TESTIMONIALS[step % TESTIMONIALS.length];
  return (
    <aside className="relative hidden lg:flex flex-col overflow-hidden bg-neutral-950 text-neutral-50">
      {/* concentric rings */}
      <div
        className="absolute inset-0 kylo-rings opacity-90 pointer-events-none"
        style={{ "--rx": "50%", "--ry": "35%" }}
        aria-hidden
      />
      {/* accent glow */}
      <div
        className="absolute -bottom-40 -left-32 w-[520px] h-[520px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, color-mix(in oklch, var(--color-accent-500) 22%, transparent) 0%, transparent 60%)",
        }}
        aria-hidden
      />

      {/* logo — matches AuthLayout's brand rail exactly (h-32, px-10) so the
          mark is a constant size across the auth and onboarding screens. */}
      <header className="relative z-10 h-[60px] px-10 flex items-center">
        <Link to="/" className="inline-flex items-center hover:opacity-90 transition">
          <img
            src={logoWhite}
            alt="Kylo"
            className="h-32 w-auto object-contain object-left"
          />
        </Link>
      </header>

      {/* stepper */}
      <div className="relative z-10 flex-1 px-10 pt-6">
        <ol className="space-y-7">
          {STEPS.map((s, i) => {
            const state = i < step ? "done" : i === step ? "active" : "todo";
            return (
              <StepperItem
                key={s.key}
                index={i}
                step={s}
                state={state}
                isLast={i === STEPS.length - 1}
              />
            );
          })}
        </ol>
      </div>

      {/* testimonial card */}
      <div className="relative z-10 px-8 pb-8">
        <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 backdrop-blur-sm">
          <div className="flex gap-1 mb-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <span
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-accent-400"
                aria-hidden
              />
            ))}
          </div>
          <p className="text-[13px] text-neutral-200 leading-relaxed">
            &ldquo;{testimonial.quote}&rdquo;
          </p>
          <p className="mt-3 text-[12px] text-neutral-500">
            <span className="text-neutral-300 font-medium">{testimonial.name}</span>
            {" · "}
            {testimonial.role}
          </p>
        </div>
      </div>
    </aside>
  );
}

// ───────────────────────────────────────────────────────────────
// Main page
// ───────────────────────────────────────────────────────────────
export default function OnboardingPage() {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useAuth();
  const { isDark, toggle: toggleTheme } = useTheme();

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    full_name:               user?.full_name || "",
    role:                    user?.role || "",
    company_name:            user?.company_name || "",
    team_size:               user?.team_size || "",
    business_type:           user?.business_type || "",
    use_case:                user?.use_case || "",
    goals:                   user?.goals || [],
    deployment_channels:     user?.deployment_channels || [],
    primary_language:        user?.primary_language || "",
    monthly_volume_estimate: user?.monthly_volume_estimate || "",
    referral_source:         user?.referral_source || "",
    product_website:         user?.product_website || "",
  });

  const setField = (key) => (value) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // Step 3 — goals are multi-select; deploy is single-select but persists as
  // the underlying channel list so the backend shape never changed.
  const toggleGoal = (v) =>
    setForm((prev) => {
      const set = new Set(prev.goals || []);
      set.has(v) ? set.delete(v) : set.add(v);
      return { ...prev, goals: Array.from(set) };
    });

  const isDeploySelected = (opt) => {
    const c = form.deployment_channels || [];
    return (
      c.length === opt.channels.length &&
      opt.channels.every((v) => c.includes(v))
    );
  };

  // Derived recommendation shown on the final step. Pure UI — not persisted.
  const recommendedPlan = useMemo(() => {
    switch (form.team_size) {
      case "Just me":
      case "2–10":
        return "Starter";
      case "11–50":
      case "51–200":
        return "Scale";
      case "201–1000":
      case "1000+":
        return "Enterprise";
      default:
        return "Starter";
    }
  }, [form.team_size]);

  const recommendedTemplate = useMemo(() => {
    const g = form.goals || [];
    if (g.includes("answer_faqs") || g.includes("order_support")) return "Support desk";
    if (g.includes("capture_leads")) return "Lead gen";
    if (g.includes("recommend")) return "Sales assistant";
    if (g.includes("book_appointments")) return "Bookings";
    if (g.includes("internal")) return "Internal helpdesk";
    return "Support desk";
  }, [form.goals]);

  const channelsLabel = useMemo(() => {
    const c = form.deployment_channels || [];
    const hasWeb = c.includes("website");
    const hasWa = c.includes("whatsapp");
    if (hasWeb && hasWa) return "Both channels";
    if (hasWa) return "WhatsApp";
    if (hasWeb) return "Website widget";
    return "Not selected yet";
  }, [form.deployment_channels]);

  // Onboarding is mandatory (the gate forces incomplete users back here), so
  // we require the handful of answers that actually shape the product and let
  // everything else stay optional:
  //   • Step 1 — name (who the account belongs to).
  //   • Step 3 — at least one goal AND a deploy target. These drive the
  //     recommended template/channels, so an empty answer here would make the
  //     whole flow pointless.
  // Segmentation fields (company, team size, business type, language, volume,
  // website, referral) remain optional — users advance past those steps with
  // a bare Continue. This mirrors how Chatbase et al. gate on the activation
  // action, not on a long "tell us about yourself" survey.
  const stepValidation = useMemo(() => {
    return [
      () => (form.full_name.trim() ? null : "Please enter your name."),
      () => null,
      () => {
        if (!(form.goals && form.goals.length))
          return "Pick at least one thing your agent should do.";
        if (!(form.deployment_channels && form.deployment_channels.length))
          return "Choose where you want to deploy it.";
        return null;
      },
      () => null,
      () => {
        const w = form.product_website.trim();
        if (!w) return null;
        try {
          const url = w.match(/^https?:\/\//) ? w : `https://${w}`;
          new URL(url);
          return null;
        } catch {
          return "That doesn't look like a valid website URL.";
        }
      },
    ];
  }, [form]);

  const stepError = stepValidation[step]();
  const isLast = step === STEPS.length - 1;
  const progress = ((step + 1) / STEPS.length) * 100;

  const handleBack = () => {
    if (step === 0) return;
    setStep((s) => s - 1);
  };

  // Submit whatever we have so far. Used both by the final "Finish setup"
  // button and the top-right "Skip for now" affordance (which jumps
  // straight to the dashboard with the current form state). All feedback
  // (success / failure) is surfaced via the project-wide toast so it
  // doesn't push the form down or compete with the step content.
  const submit = async () => {
    setLoading(true);
    try {
      const payload = { ...form };
      const w = payload.product_website.trim();
      if (w && !w.match(/^https?:\/\//)) {
        payload.product_website = `https://${w}`;
      }
      const res = await kyloAPI.post("/users/me/onboarding/", payload);
      if (res.data?.user) {
        updateUser(res.data.user);
      } else {
        updateUser({ is_onboarded: true });
      }
      navigate("/chatbots", { replace: true });
    } catch (err) {
      const data = err.response?.data;
      const raw =
        data?.detail ||
        (data && typeof data === "object" && Object.values(data)?.[0]?.[0]) ||
        "Couldn't save your details. Please try again.";
      const msg = Array.isArray(raw) ? raw[0] : String(raw);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (stepError) {
      toast.error(stepError);
      return;
    }
    if (!isLast) {
      setStep((s) => s + 1);
      return;
    }
    submit();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !stepError && !loading) {
      if (e.target.tagName === "TEXTAREA") return;
      e.preventDefault();
      handleNext();
    }
  };

  // ── Step body ────────────────────────────────────────────────
  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <>
            <StepHeader
              icon={Sparkles}
              eyebrow="Welcome to Kylo"
              title="Let's get to know you"
              subtitle="A few quick questions so we can tailor your setup. Takes under a minute."
            />
            <div className="space-y-6">
              <div>
                <FieldLabel>Your name</FieldLabel>
                <TextField
                  id="full_name"
                  value={form.full_name}
                  onChange={setField("full_name")}
                  placeholder="e.g. Ananya Sharma"
                  icon={User}
                  autoFocus
                />
              </div>
              <div>
                <FieldLabel optional>Your role</FieldLabel>
                <Chips
                  options={ROLES}
                  value={form.role}
                  onChange={setField("role")}
                />
              </div>
            </div>
          </>
        );

      case 1:
        return (
          <>
            <StepHeader
              icon={Building2}
              eyebrow="Your business"
              title="Tell us about your team"
              subtitle="This helps us recommend the right setup for your scale."
            />
            <div className="space-y-6">
              <div>
                <FieldLabel optional>Company name</FieldLabel>
                <TextField
                  id="company_name"
                  value={form.company_name}
                  onChange={setField("company_name")}
                  placeholder="Acme Inc."
                  icon={Building2}
                  autoFocus
                />
              </div>
              <div>
                <FieldLabel optional>How big is your team?</FieldLabel>
                <Chips
                  options={TEAM_SIZES}
                  value={form.team_size}
                  onChange={setField("team_size")}
                />
              </div>
              <div>
                <FieldLabel optional>Business type</FieldLabel>
                <Chips
                  options={BUSINESS_TYPES}
                  value={form.business_type}
                  onChange={setField("business_type")}
                />
              </div>
            </div>
          </>
        );

      case 2:
        return (
          <>
            <StepHeader
              icon={Target}
              eyebrow="Your goals"
              title="What should your agent do first?"
              subtitle="Pick everything that applies — you can add more later."
            />
            <div className="space-y-7">
              <div>
                <FieldLabel>Primary goals</FieldLabel>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {GOALS.map((opt) => (
                    <OptionCard
                      key={opt.value}
                      option={opt}
                      multi
                      active={(form.goals || []).includes(opt.value)}
                      onClick={() => toggleGoal(opt.value)}
                    />
                  ))}
                </div>
              </div>
              <div>
                <FieldLabel>Where do you want to deploy it?</FieldLabel>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {DEPLOY_OPTIONS.map((opt) => (
                    <OptionCard
                      key={opt.value}
                      option={opt}
                      stacked
                      active={isDeploySelected(opt)}
                      onClick={() => setField("deployment_channels")(opt.channels)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </>
        );

      case 3:
        return (
          <>
            <StepHeader
              icon={Languages}
              eyebrow="Languages & scale"
              title="Who will it talk to?"
              subtitle="We optimize the agent's voice and pricing recommendation based on this."
            />
            <div className="space-y-6">
              <div>
                <FieldLabel optional>Primary language</FieldLabel>
                <Chips
                  options={LANGUAGES}
                  value={form.primary_language}
                  onChange={setField("primary_language")}
                />
              </div>
              <div>
                <FieldLabel optional>
                  Expected monthly conversations
                </FieldLabel>
                <Chips
                  options={VOLUMES}
                  value={form.monthly_volume_estimate}
                  onChange={setField("monthly_volume_estimate")}
                />
              </div>
            </div>
          </>
        );

      case 4:
        return (
          <>
            <StepHeader
              icon={Sparkles}
              eyebrow="Almost done"
              title="Connect your website"
              subtitle="We'll crawl it to train your first agent. You can skip and add sources later."
            />
            <div className="space-y-6">
              <div>
                <FieldLabel optional>Website URL</FieldLabel>
                <TextField
                  id="product_website"
                  value={form.product_website}
                  onChange={setField("product_website")}
                  placeholder="kylo.in"
                  icon={Globe}
                  autoFocus
                />
                <p className="mt-2 text-[12px] text-text-muted">
                  We'll index your public pages — no code needed.
                </p>
              </div>

              <RecommendedCard
                plan={recommendedPlan}
                template={recommendedTemplate}
                channels={channelsLabel}
              />

              <div>
                <FieldLabel optional>How did you hear about Kylo?</FieldLabel>
                <SelectField
                  id="referral_source"
                  value={form.referral_source}
                  onChange={setField("referral_source")}
                  options={REFERRAL_SOURCES}
                  placeholder="Select an option"
                  icon={Megaphone}
                />
              </div>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  // ── Shell ────────────────────────────────────────────────────
  return (
    <div
      className="relative min-h-screen bg-bg text-text"
      onKeyDown={handleKeyDown}
    >
      <div className="grid lg:grid-cols-[420px_1fr] min-h-screen">
        {/* Left brand rail */}
        <LeftRail step={step} />

        {/* Form column */}
        <section className="relative flex flex-col min-h-screen">
          {/* Top utility bar — Step counter, theme toggle. The global
              "Skip for now" affordance was removed: onboarding is mandatory
              (the gate forces incomplete users back), so a one-click skip just
              marked users done with empty data and then locked them out for
              good. Optional steps are still skippable by pressing Continue. */}
          <div className="flex items-center justify-between px-6 sm:px-10 h-[60px] border-b border-border bg-bg/80 backdrop-blur sticky top-0 z-10">
            <div className="text-[13px] font-medium text-text-muted">
              Step <span className="text-text font-semibold">{step + 1}</span>{" "}
              of {STEPS.length}
            </div>

            {/* Right — theme toggle, then Log out (the only way out of the
                mandatory flow, e.g. wrong account). */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                title={isDark ? "Switch to light" : "Switch to dark"}
                aria-label="Toggle theme"
                className="w-9 h-9 rounded-full grid place-items-center text-text-muted hover:text-text border border-border hover:border-border-strong transition"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={logout}
                disabled={loading}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-text-muted hover:text-text disabled:opacity-40 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Log out
              </button>
            </div>
          </div>

          {/* Thin progress bar — matches the dot count in stepper */}
          <div className="h-1 bg-surface-muted">
            <div
              className="h-full bg-accent-500 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Step body — centered with breathing room */}
          <main className="flex-1 overflow-y-auto px-6 sm:px-10 py-10 sm:py-14">
            <div className="w-full max-w-xl mx-auto">
              {renderStep()}
            </div>
          </main>

          {/* Sticky footer with Back / Continue */}
          <footer className="sticky bottom-0 border-t border-border bg-bg/90 backdrop-blur px-6 sm:px-10 py-4">
            <div className="w-full max-w-xl mx-auto flex items-center justify-between gap-3">
              {step === 0 ? (
                // First step has no "Back". Log out / switch-account lives in
                // the top utility bar instead, so the footer stays focused on
                // forward momentum (just Continue). Empty span keeps Continue
                // pinned right via justify-between.
                <span aria-hidden />
              ) : (
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-text-muted hover:text-text disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
              )}

              <button
                type="button"
                onClick={handleNext}
                disabled={!!stepError || loading}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {loading ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    <span>Saving…</span>
                  </>
                ) : isLast ? (
                  <>
                    <span>Finish setup</span>
                    <Check className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
}

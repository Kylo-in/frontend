# Kylo UI Design System & Theme Document

**Version:** 1.0  
**Last Updated:** March 4, 2026  
**Audience:** Development & Design Team

---

## Table of Contents

1. [Design Philosophy & Principles](#design-philosophy--principles)
2. [Color Palette](#color-palette)
3. [Typography](#typography)
4. [Spacing & Layout](#spacing--layout)
5. [Iconography](#iconography)
6. [Component Design Tokens](#component-design-tokens)
7. [Elevation & Shadows](#elevation--shadows)
8. [Motion & Animation](#motion--animation)
9. [Dark Mode / Light Mode](#dark-mode--light-mode)
10. [Accessibility Standards](#accessibility-standards)
11. [Brand Voice in UI](#brand-voice-in-ui)

---

## Design Philosophy & Principles

Kylo's UI is built on the following core principles to ensure a cohesive, user-friendly experience:

| Principle | Description | Implementation |
|-----------|-------------|-----------------|
| **Clarity** | Information should be immediately understandable without cognitive load | Clear labels, logical information hierarchy, minimal jargon |
| **Consistency** | Uniform patterns and components across all screens | Shared design tokens, reusable components, predictable interactions |
| **Accessibility** | Inclusive design for all users, regardless of ability | WCAG 2.1 AA compliance, semantic HTML, keyboard navigation |
| **Efficiency** | Users can accomplish tasks quickly with minimal friction | Progressive disclosure, smart defaults, streamlined workflows |
| **Trust** | The interface instills confidence through reliability and transparency | Clear error messages, predictable behavior, honest feedback |
| **Simplicity** | Remove unnecessary complexity; embrace minimalism | Whitespace, focused purpose per screen, avoid feature creep |
| **Responsiveness** | Seamless experience across all device sizes | Mobile-first approach, flexible grid, touch-friendly targets |

---

## Color Palette

### Primary Brand Colors

The Kylo brand is anchored by a vibrant, energetic blue (`#0D7FFF`) extracted from the Kylo logo. This color conveys innovation, trust, and intelligence.

| Shade | Hex Code | RGB | Usage | Example |
|-------|----------|-----|-------|---------|
| **50** | `#E6F4FF` | 230, 244, 255 | Light backgrounds, disabled states | Card backgrounds, form inputs (focus) |
| **100** | `#CCE9FF` | 204, 233, 255 | Hover backgrounds, light accents | Button hover (secondary), badge backgrounds |
| **200** | `#99D3FF` | 153, 211, 255 | Secondary interactive states | Borders, dividers, secondary icons |
| **300** | `#66BDFF` | 102, 189, 255 | Accent highlights | Active tabs, link underlines, progress bars |
| **400** | `#33A7FF` | 51, 167, 255 | Medium-emphasis elements | Secondary buttons, info backgrounds |
| **500** (DEFAULT) | `#0D7FFF` | 13, 127, 255 | Primary actions, main brand | Primary buttons, links, icons, headings |
| **600** | `#0A66CC` | 10, 102, 204 | Hover/Active states | Button hover, active navigation, focus rings |
| **700** | `#084D99` | 8, 77, 153 | Dark hover states | Dark mode backgrounds, strong accents |
| **800** | `#053366` | 5, 51, 102 | Very dark backgrounds | Dark mode card backgrounds |
| **900** | `#031A33` | 3, 26, 51 | Darkest backgrounds | Dark mode primary background |

### Semantic Colors

Semantic colors communicate specific meanings and should **never** be changed for stylistic purposes.

| Semantic | Hex Code | Light Variant | Dark Variant | Usage |
|----------|----------|----------------|--------------|-------|
| **Success** | `#10B981` | `#D1FAE5` | `#065F46` | Confirmations, completed actions, positive feedback |
| **Warning** | `#F59E0B` | `#FEF3C7` | `#B45309` | Cautions, deprecations, important notices |
| **Error** | `#EF4444` | `#FEE2E2` | `#991B1B` | Errors, failures, destructive actions |
| **Info** | `#0D7FFF` | `#E6F4FF` | `#053366` | Neutral information, help, clarifications |

### Neutral Colors (Grayscale)

Used for text, borders, backgrounds, and structural elements. Maintains excellent readability and hierarchy.

| Level | Hex Code | RGB | Usage |
|-------|----------|-----|-------|
| **50** | `#F9FAFB` | 249, 250, 251 | Very light backgrounds, subtle dividers |
| **100** | `#F3F4F6` | 243, 244, 246 | Light backgrounds, secondary cards |
| **200** | `#E5E7EB` | 229, 231, 235 | Borders, disabled states |
| **300** | `#D1D5DB` | 209, 213, 219 | Medium borders, subtle backgrounds |
| **400** | `#9CA3AF` | 156, 163, 175 | Placeholder text, secondary labels |
| **500** | `#6B7280` | 107, 114, 128 | Secondary text, muted content |
| **600** | `#4B5563` | 75, 85, 99 | Primary text (dark mode), labels |
| **700** | `#374151` | 55, 65, 81 | Primary text (light mode) |
| **800** | `#1F2937` | 31, 41, 55 | Dark text, headings |
| **900** | `#111827` | 17, 24, 39 | Darkest text, high contrast |

### Color Usage Guidelines

- **Primary Colors**: Use for CTAs, links, primary actions, and brand identity
- **Semantic Colors**: Reserve exclusively for their intended meaning; don't repurpose
- **Neutral Colors**: Build the foundation of layouts, text hierarchy, and structure
- **Gradients**: Apply sparingly for visual interest in hero sections or backgrounds
- **Accessibility**: Always maintain WCAG AA contrast ratio (4.5:1 for text, 3:1 for graphics)

---

## Typography

### Font Stack

```css
/* Primary Font (UI & Body) */
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;

/* Fallback Serif Font (for brand/marketing) */
font-family: Georgia, 'Times New Roman', serif;

/* Code/Monospace */
font-family: 'Monaco', 'Courier New', monospace;
```

### Type Scale

| Component | Font Size | Font Weight | Line Height | Letter Spacing | Usage |
|-----------|-----------|-------------|-------------|-----------------|-------|
| **H1** | 3rem (48px) | 700 (Bold) | 1.2 | -0.02em | Page titles, primary headings |
| **H2** | 2.25rem (36px) | 700 (Bold) | 1.25 | -0.01em | Section titles, modal headers |
| **H3** | 1.875rem (30px) | 600 (Semibold) | 1.3 | 0 | Subsection headers, card titles |
| **H4** | 1.5rem (24px) | 600 (Semibold) | 1.35 | 0 | Smaller section headers |
| **H5** | 1.25rem (20px) | 600 (Semibold) | 1.4 | 0 | Label headers, prominent labels |
| **H6** | 1rem (16px) | 600 (Semibold) | 1.5 | 0 | Tertiary headers, field labels |
| **Body Large** | 1.125rem (18px) | 400 (Regular) | 1.6 | 0 | Large body text, descriptions |
| **Body Regular** | 1rem (16px) | 400 (Regular) | 1.6 | 0 | Primary body text, paragraph text |
| **Body Small** | 0.875rem (14px) | 400 (Regular) | 1.5 | 0 | Secondary text, helper text |
| **Caption** | 0.75rem (12px) | 400 (Regular) | 1.4 | 0.02em | Timestamps, meta information |
| **Button** | 1rem (16px) | 600 (Semibold) | 1.5 | 0 | All button text |
| **Input** | 1rem (16px) | 400 (Regular) | 1.5 | 0 | Form input text |

### Font Weight Usage

| Weight | Value | Usage |
|--------|-------|-------|
| **Light** | 300 | Subtle accents, de-emphasized text |
| **Regular** | 400 | Body text, default paragraph content |
| **Medium** | 500 | Input labels, secondary headings |
| **Semibold** | 600 | Button text, tertiary & quaternary headings |
| **Bold** | 700 | Primary headings, emphasis, strong statements |

### Typography Best Practices

- **Hierarchy**: Use size and weight to establish visual hierarchy; avoid excessive variations
- **Readability**: Maintain minimum 16px for body text on mobile devices
- **Contrast**: Ensure text color provides sufficient contrast against background (WCAG AA minimum)
- **Line Length**: Keep body text between 50–75 characters per line for optimal readability
- **Spacing**: Pair typography with generous whitespace to improve scannability

---

## Spacing & Layout

### Spacing Scale

Kylo uses a consistent 8px-based spacing scale to maintain visual harmony and alignment.

| Scale | Pixels | Use Cases |
|-------|--------|-----------|
| **xs** | 4px | Micro-spacing, tight component padding |
| **sm** | 8px | Small padding, tight gaps |
| **md** | 16px | Standard padding, regular component spacing |
| **lg** | 24px | Section spacing, larger gaps |
| **xl** | 32px | Large section spacing, major gaps |
| **2xl** | 48px | Extra-large spacing, major layout breaks |
| **3xl** | 64px | Hero spacing, page-level spacing |
| **4xl** | 80px | Full-width section spacing |

### Grid System

- **Desktop**: 12-column grid with 24px gutter
- **Tablet**: 8-column grid with 20px gutter
- **Mobile**: 4-column grid with 16px gutter
- **Max Width**: 1440px (content); edges should remain minimum 40px padding

```css
/* Grid Structure */
display: grid;
grid-template-columns: repeat(12, 1fr);
gap: 24px;
max-width: 1440px;
padding: 0 40px;
```

### Responsive Breakpoints

| Breakpoint | Width | Device Type | Columns | Use Case |
|-----------|-------|-------------|---------|----------|
| **xs** | 320px | Small phone | 4 | Minimum mobile support |
| **sm** | 640px | Phone | 4 | Standard mobile |
| **md** | 768px | Tablet | 8 | Small tablets, large phones |
| **lg** | 1024px | Tablet/Desktop | 12 | Large tablets, small laptops |
| **xl** | 1280px | Desktop | 12 | Standard desktop |
| **2xl** | 1536px | Large desktop | 12 | Large monitors |

### Layout Principles

- **Mobile-First**: Design for small screens first, enhance for larger screens
- **Whitespace**: Use whitespace intentionally to guide focus and improve readability
- **Alignment**: Align all elements to the grid; avoid arbitrary spacing
- **Consistency**: Maintain consistent margins and padding throughout
- **Grouping**: Use whitespace to visually group related content

---

## Iconography

### Icon Guidelines

- **Library**: [Lucide React](https://lucide.dev/) for consistent, modern icons
- **Style**: Minimal, line-based icons with consistent stroke weight (2px)
- **Purpose**: Icons should enhance understanding; never use as decoration
- **Alternative Text**: Always provide `aria-label` or alt text for icons

### Icon Sizing

| Size | Pixels | Usage |
|------|--------|-------|
| **xs** | 16px | Small badges, inline icons |
| **sm** | 20px | Input icons, small buttons |
| **md** | 24px | Default icon size, toolbar icons |
| **lg** | 32px | Large buttons, emphasis icons |
| **xl** | 40px | Hero sections, featured icons |
| **2xl** | 48px | Large featured icons, illustrations |

### Icon Usage Examples

| Context | Size | Color | Examples |
|---------|------|-------|----------|
| **Navigation** | 24px | `neutral-700` | Menu, home, settings |
| **Buttons** | 20–24px | `current` (inherit color) | Search, download, plus |
| **Input Icons** | 20px | `neutral-400` | Email, lock, search |
| **Status Icons** | 16–24px | Semantic color | Success, error, warning, info |
| **Decorative** | 40px+ | `primary-100` | Hero sections, empty states |

### Icon Best Practices

- Maintain consistent stroke weight (2px)
- Ensure 24px minimum size for touch targets
- Use semantic icons only for their intended meaning
- Pair with text labels in most contexts
- Test icons for clarity at smallest usage sizes

---

## Component Design Tokens

### Buttons

#### Primary Button

```jsx
// Default State
background: #0D7FFF (primary-500)
color: white
padding: 12px 24px
border-radius: 12px
font-weight: 600
font-size: 16px
border: none
box-shadow: 0 2px 8px rgba(13, 127, 255, 0.32)
transition: all 200ms ease-in-out

// Hover State
background: #0A66CC (primary-600)
box-shadow: 0 4px 12px rgba(13, 127, 255, 0.40)
transform: translateY(-2px)

// Active State
background: #084D99 (primary-700)
transform: scale(0.98)

// Disabled State
background: #E5E7EB (neutral-200)
color: #9CA3AF (neutral-400)
cursor: not-allowed
box-shadow: none
```

#### Secondary Button

```jsx
// Default State
background: white
color: #374151 (neutral-700)
padding: 12px 24px
border: 1px solid #E5E7EB (neutral-200)
border-radius: 12px
font-weight: 600
font-size: 16px
box-shadow: none
transition: all 200ms ease-in-out

// Hover State
background: #F3F4F6 (neutral-100)
border-color: #D1D5DB (neutral-300)

// Active State
background: #E5E7EB (neutral-200)
border-color: #9CA3AF (neutral-400)

// Disabled State
background: #F9FAFB (neutral-50)
color: #D1D5DB (neutral-300)
border-color: #E5E7EB (neutral-200)
```

#### Tertiary Button (Text Button)

```jsx
// Default State
background: transparent
color: #0D7FFF (primary-500)
padding: 12px 24px
border: none
font-weight: 600
font-size: 16px
text-decoration: underline (optional)

// Hover State
background: #E6F4FF (primary-50)
color: #0A66CC (primary-600)

// Active State
background: #CCE9FF (primary-100)
color: #084D99 (primary-700)
```

#### Danger Button

```jsx
// Default State
background: #EF4444 (error-500)
color: white
padding: 12px 24px
border-radius: 12px
font-weight: 600

// Hover State
background: #DC2626
box-shadow: 0 4px 12px rgba(239, 68, 68, 0.32)

// Active State
background: #991B1B (error-800)
transform: scale(0.98)
```

**Button Sizing:**

| Size | Padding | Font Size | Height | Usage |
|------|---------|-----------|--------|-------|
| **sm** | 8px 16px | 14px | 36px | Compact actions, secondary contexts |
| **md** | 12px 24px | 16px | 44px | Default, most common |
| **lg** | 16px 32px | 18px | 52px | Primary CTAs, emphasis |

### Form Inputs

#### Text Input / Textarea

```jsx
// Default State
background: white
border: 1px solid #D1D5DB (neutral-300)
border-radius: 8px
padding: 12px 16px
font-size: 16px
color: #1F2937 (neutral-800)
line-height: 1.5
transition: all 200ms ease

// Focus State
border-color: #0D7FFF (primary-500)
background: #E6F4FF (primary-50)
box-shadow: 0 0 0 3px rgba(13, 127, 255, 0.10)
outline: none

// Filled State
border-color: #99D3FF (primary-200)
background: white

// Error State
border-color: #EF4444 (error-500)
background: #FEE2E2 (error-50)

// Disabled State
background: #F3F4F6 (neutral-100)
color: #9CA3AF (neutral-400)
border-color: #E5E7EB (neutral-200)
cursor: not-allowed
```

#### Checkbox & Radio

```jsx
// Default State
width: 20px
height: 20px
border: 2px solid #D1D5DB (neutral-300)
border-radius: 4px (checkbox) | 50% (radio)
background: white
cursor: pointer

// Hover State
border-color: #9CA3AF (neutral-400)
background: white

// Checked State
background: #0D7FFF (primary-500)
border-color: #0D7FFF (primary-500)
checkmark: white

// Focus State
box-shadow: 0 0 0 3px rgba(13, 127, 255, 0.10)

// Disabled State
background: #E5E7EB (neutral-200)
border-color: #D1D5DB (neutral-300)
cursor: not-allowed
```

#### Select Dropdown

```jsx
// Default State
padding: 12px 16px
border: 1px solid #D1D5DB (neutral-300)
border-radius: 8px
background: white
font-size: 16px
color: #1F2937 (neutral-800)
appearance: none
background-image: url('chevron-down-icon')
background-position: right 12px center
padding-right: 40px

// Focus State
border-color: #0D7FFF (primary-500)
background-color: #E6F4FF (primary-50)
outline: none

// Disabled State
background-color: #F3F4F6 (neutral-100)
color: #9CA3AF (neutral-400)
cursor: not-allowed
```

### Cards

#### Default Card

```jsx
// Container
background: white
border: 1px solid #E5E7EB (neutral-200)
border-radius: 12px
padding: 24px
box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1)
transition: all 200ms ease

// Hover State (if interactive)
border-color: #0D7FFF (primary-500)
box-shadow: 0 4px 12px rgba(13, 127, 255, 0.15)
transform: translateY(-2px)

// Header
border-bottom: 1px solid #E5E7EB (neutral-200)
padding-bottom: 16px
margin-bottom: 16px

// Content
color: #374151 (neutral-700)
line-height: 1.6
```

#### Featured/Highlighted Card

```jsx
background: #E6F4FF (primary-50)
border: 2px solid #0D7FFF (primary-500)
border-radius: 12px
padding: 24px
box-shadow: 0 4px 12px rgba(13, 127, 255, 0.15)
```

### Badges

| Type | Background | Text Color | Border | Usage |
|------|-----------|-----------|--------|-------|
| **Primary** | `primary-100` | `primary-700` | `primary-300` | Active status, featured tags |
| **Success** | `success-light` | `success-dark` | None | Approved, completed, active |
| **Warning** | `warning-light` | `warning-dark` | None | Pending, attention needed |
| **Error** | `error-light` | `error-dark` | None | Failed, error, rejected |
| **Neutral** | `neutral-100` | `neutral-700` | `neutral-300` | Inactive, archived, neutral |

Badge styles:

```jsx
padding: 4px 12px
border-radius: 6px
font-size: 12px
font-weight: 600
line-height: 1.4
display: inline-block
```

### Modals & Overlays

```jsx
// Overlay
background: rgba(17, 24, 39, 0.5) /* 50% opacity black */
position: fixed
inset: 0
z-index: 999

// Modal Container
background: white
border-radius: 16px
max-width: 640px (medium), 512px (small), 1024px (large)
max-height: 90vh
overflow: auto
box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1)
padding: 32px
position: fixed
top: 50%
left: 50%
transform: translate(-50%, -50%)

// Header
margin-bottom: 24px
padding-bottom: 16px
border-bottom: 1px solid #E5E7EB (neutral-200)

// Body
color: #374151 (neutral-700)
margin-bottom: 24px

// Footer (Actions)
display: flex
gap: 12px
justify-content: flex-end
border-top: 1px solid #E5E7EB (neutral-200)
padding-top: 24px
```

### Navigation Components

#### Navigation Bar

```jsx
// Container
background: white
border-bottom: 1px solid #E5E7EB (neutral-200)
padding: 16px 40px
display: flex
align-items: center
justify-content: space-between
box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05)
height: 72px
sticky: top 0
z-index: 100

// Navigation Items
padding: 8px 16px
border-radius: 8px
color: #374151 (neutral-700)
font-weight: 500
transition: all 200ms ease
text-decoration: none

// Active Item
background: #E6F4FF (primary-50)
color: #0D7FFF (primary-500)
border-bottom: 2px solid #0D7FFF (primary-500)

// Hover
background: #F3F4F6 (neutral-100)
color: #1F2937 (neutral-800)
```

#### Sidebar Navigation

```jsx
// Container
background: white
border-right: 1px solid #E5E7EB (neutral-200)
padding: 24px 16px
width: 280px
height: 100vh
overflow-y: auto
position: sticky
top: 0

// Navigation Item
padding: 12px 16px
border-radius: 8px
margin-bottom: 8px
color: #374151 (neutral-700)
transition: all 200ms ease
cursor: pointer

// Active Item
background: #E6F4FF (primary-50)
color: #0D7FFF (primary-500)
border-left: 4px solid #0D7FFF (primary-500)
padding-left: 12px

// Hover
background: #F3F4F6 (neutral-100)
```

### Tabs

```jsx
// Tab Container
border-bottom: 1px solid #E5E7EB (neutral-200)
display: flex
gap: 0
overflow-x: auto

// Tab Button
padding: 16px 24px
color: #374151 (neutral-700)
background: transparent
border: none
cursor: pointer
font-weight: 500
border-bottom: 2px solid transparent
transition: all 200ms ease
white-space: nowrap

// Active Tab
color: #0D7FFF (primary-500)
border-bottom: 2px solid #0D7FFF (primary-500)

// Hover Tab
color: #1F2937 (neutral-800)
background: #F9FAFB (neutral-50)

// Tab Content
padding: 24px
```

---

## Elevation & Shadows

Kylo uses a subtle shadow system with blue tints to reinforce the primary brand color. Elevation increases convey importance and interactivity.

| Level | Shadow | Use Case |
|-------|--------|----------|
| **Elevation 1** (sm) | `0 1px 3px rgba(0, 0, 0, 0.1)` | Subtle borders, cards, form inputs |
| **Elevation 2** (md) | `0 2px 8px rgba(13, 127, 255, 0.32)` | Buttons, small modals, tooltips |
| **Elevation 3** (lg) | `0 4px 12px rgba(13, 127, 255, 0.24)` | Cards on hover, secondary modals |
| **Elevation 4** (xl) | `0 10px 20px rgba(13, 127, 255, 0.20)` | Primary modals, popovers |
| **Elevation 5** (2xl) | `0 20px 25px rgba(13, 127, 255, 0.15)` | Dropdown menus, dialogs |
| **Elevation 6** (3xl) | `0 25px 50px rgba(13, 127, 255, 0.10)` | Large modals, splash screens |

### Shadow Color

- **Light Mode**: Apply blue-tinted shadows with 10–50% opacity
- **Dark Mode**: Apply white shadows with 5–15% opacity
- **Rule**: Never use pure black shadows; always adjust for brand alignment

### Implementation

```css
/* Elevation 1 */
box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

/* Elevation 2 (Primary Blue) */
box-shadow: 0 2px 8px rgba(13, 127, 255, 0.32);

/* Elevation 3 (Primary Blue, Lighter) */
box-shadow: 0 4px 12px rgba(13, 127, 255, 0.24);

/* Multiple Shadows (depth) */
box-shadow: 
  0 1px 3px rgba(0, 0, 0, 0.12),
  0 8px 16px rgba(13, 127, 255, 0.2);
```

---

## Motion & Animation

### Transition Speeds

| Duration | Milliseconds | Use Case |
|----------|--------------|----------|
| **Instant** | 0ms | Hover states on desktop (optional) |
| **Quick** | 100ms | Micro-interactions, button states |
| **Standard** | 200ms | Default transitions, most animations |
| **Moderate** | 300ms | Modal entrance, page transitions |
| **Slow** | 500ms | Splash screens, emphasis animations |

### Easing Curves

| Easing | Cubic Bezier | Use Case |
|--------|--------------|----------|
| **Ease-In-Out** | `cubic-bezier(0.4, 0, 0.2, 1)` | Default, most animations |
| **Ease-Out** | `cubic-bezier(0, 0, 0.2, 1)` | Entrance animations, appearing elements |
| **Ease-In** | `cubic-bezier(0.4, 0, 1, 1)` | Exit animations, disappearing elements |
| **Linear** | `linear` | Loading bars, continuous rotations |
| **Custom Spring** | Custom bezier | Bounce effects, lively interactions |

### Animation Library

Use **Framer Motion** for React components:

```jsx
// Fade In
<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  transition={{ duration: 0.3 }}
/>

// Slide Up
<motion.div
  initial={{ y: 20, opacity: 0 }}
  animate={{ y: 0, opacity: 1 }}
  transition={{ duration: 0.3, ease: "easeOut" }}
/>

// Scale In
<motion.div
  initial={{ scale: 0.9, opacity: 0 }}
  animate={{ scale: 1, opacity: 1 }}
  transition={{ duration: 0.2 }}
/>
```

### Animation Principles

- **Purpose-Driven**: Animations should guide attention or clarify state changes
- **Restrained**: Avoid excessive or gratuitous movement
- **Performant**: Use GPU-accelerated properties (transform, opacity)
- **Consistent**: Apply the same timing across similar interactions
- **Accessible**: Respect `prefers-reduced-motion` for users with motion sensitivity

```css
/* Respect Motion Preferences */
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Common Animations

| Animation | Duration | Easing | Use |
|-----------|----------|--------|-----|
| **Button Press** | 100–150ms | Ease-In | Scale to 0.95 on click |
| **Hover Lift** | 200ms | Ease-Out | Translate Y by -2–4px |
| **Modal Entrance** | 300ms | Ease-Out | Fade + Scale from 0.9 |
| **Toast/Alert** | 300ms | Ease-Out | Slide in from corner |
| **Loading Spinner** | 1s | Linear | Continuous rotation |
| **Page Transition** | 300–400ms | Ease-Out | Fade in new content |
| **Skeleton Loading** | 1.5s | Linear | Pulse or shimmer effect |

---

## Dark Mode / Light Mode

### Color Token Mappings

Kylo supports both light and dark modes with automatic switching based on system preference.

#### Primary Colors

| Token | Light Mode | Dark Mode | Contrast Ratio |
|-------|-----------|----------|-----------------|
| `primary-bg` | `#E6F4FF` | `#053366` | 9.2:1 |
| `primary-text` | `#0D7FFF` | `#99D3FF` | 6.5:1 |
| `primary-hover` | `#0A66CC` | `#66BDFF` | 5.8:1 |

#### Neutral Colors

| Token | Light Mode | Dark Mode |
|-------|-----------|----------|
| `bg-primary` | `#FFFFFF` | `#111827` |
| `bg-secondary` | `#F9FAFB` | `#1F2937` |
| `text-primary` | `#1F2937` | `#F9FAFB` |
| `text-secondary` | `#6B7280` | `#D1D5DB` |
| `border` | `#E5E7EB` | `#374151` |

#### Semantic Colors (Dark Mode Adjustments)

| Semantic | Light Mode | Dark Mode |
|----------|-----------|----------|
| **Success** | `#10B981` | `#6EE7B7` |
| **Warning** | `#F59E0B` | `#FCD34D` |
| **Error** | `#EF4444` | `#F87171` |
| **Info** | `#0D7FFF` | `#93C5FD` |

### Implementation

Use CSS custom properties (variables) for easy toggling:

```css
:root {
  /* Light Mode (Default) */
  --color-bg-primary: #FFFFFF;
  --color-bg-secondary: #F9FAFB;
  --color-text-primary: #1F2937;
  --color-text-secondary: #6B7280;
  --color-border: #E5E7EB;
  --color-primary: #0D7FFF;
}

@media (prefers-color-scheme: dark) {
  :root {
    /* Dark Mode */
    --color-bg-primary: #111827;
    --color-bg-secondary: #1F2937;
    --color-text-primary: #F9FAFB;
    --color-text-secondary: #D1D5DB;
    --color-border: #374151;
    --color-primary: #93C5FD;
  }
}

/* Usage */
body {
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
}
```

### Dark Mode Best Practices

- **Luminosity**: Increase brightness of colors in dark mode to maintain readability
- **Contrast**: Ensure 4.5:1 text-to-background contrast in both modes
- **Reduce Brightness**: Avoid pure white (`#FFF`) text on dark backgrounds; use softer whites
- **Shadows**: Adjust shadow opacity and color for dark backgrounds
- **Testing**: Test both modes extensively for contrast and readability

---

## Accessibility Standards

### WCAG 2.1 Compliance

Kylo aims for **WCAG 2.1 Level AA** compliance across all interfaces. This ensures accessibility for users with diverse abilities.

| Criterion | Requirement | Implementation |
|-----------|-------------|-----------------|
| **1.4.3 Contrast (Minimum)** | 4.5:1 text-to-bg, 3:1 graphics | Test all color pairs; adjust as needed |
| **2.1.1 Keyboard** | All functionality via keyboard | Test tab navigation, focus indicators |
| **2.4.7 Focus Visible** | Visible focus indicator | 2px+ border or ring on focused elements |
| **3.3.1 Error Identification** | Errors clearly identified | Use color + text/icons |
| **3.3.4 Error Prevention** | Protection for critical actions | Confirmation dialogs for destructive actions |
| **4.1.2 Name, Role, Value** | All components have accessible names | Use semantic HTML, aria-labels |
| **4.1.3 Status Messages** | Status updates announced to assistive tech | Use `role="status"` and `aria-live` |

### Focus Management

```css
/* Visible Focus Indicator */
:focus-visible {
  outline: 2px solid #0D7FFF;
  outline-offset: 2px;
}

/* Avoid default browser outline */
button:focus {
  outline: none;
}

button:focus-visible {
  box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 4px #0D7FFF;
}
```

### Color Contrast Requirements

| Context | Min. Ratio | Examples |
|---------|-----------|----------|
| **Body Text** | 4.5:1 | Text on background, paragraph content |
| **Large Text** (18pt+) | 3:1 | Headings, display text |
| **UI Components** | 3:1 | Buttons, icons, focus indicators |
| **Graphics** | 3:1 | Charts, diagrams, illustrations |

### Keyboard Navigation

- **Tab Order**: Logical, intuitive tab order (generally left-to-right, top-to-bottom)
- **Skip Links**: Include "Skip to main content" link on pages
- **Focus Trap**: Modals should trap focus; escape key should close
- **Arrow Keys**: Use for navigating related items (tabs, radio groups, menus)
- **Enter/Space**: Confirm actions (buttons, links)

### Semantic HTML & ARIA

```jsx
// Bad: Non-semantic markup
<div onClick={handleClick} className="button">Click me</div>

// Good: Semantic button
<button onClick={handleClick}>Click me</button>

// With ARIA for complex components
<div role="navigation" aria-label="Main navigation">
  <nav>...</nav>
</div>

// Form labels
<label htmlFor="email">Email Address</label>
<input id="email" type="email" />

// Error messaging
<input aria-invalid="true" aria-describedby="email-error" />
<p id="email-error" role="alert">Invalid email format</p>

// Live regions
<div role="status" aria-live="polite" aria-atomic="true">
  Action completed successfully
</div>
```

### Testing for Accessibility

- **Manual Testing**: Use keyboard-only navigation; test with screen readers
- **Automated Tools**: Axe DevTools, WAVE, Lighthouse for quick checks
- **Screen Readers**: Test with NVDA (Windows), JAWS, VoiceOver (macOS)
- **Color Contrast**: Use contrast checkers (WebAIM, Colourblind Accessibility Viewer)

---

## Brand Voice in UI

### Tone & Microcopy Principles

Kylo's UI voice is **friendly, clear, helpful, and professional**. All text should be conversational without being colloquial.

| Tone | Guideline | Example |
|------|-----------|---------|
| **Clarity** | Avoid jargon; explain technical concepts in plain language | ❌ "Initialize chatbot configuration" → ✅ "Set up your chatbot" |
| **Brevity** | Use concise language; respect user's time | ❌ "Please click the button below to proceed with signing in" → ✅ "Sign in" |
| **Positive** | Use positive framing; avoid "don't" or "can't" | ❌ "You can't save without a name" → ✅ "Add a name to save" |
| **Active Voice** | Use active voice; make user the subject | ❌ "Website was trained successfully" → ✅ "Website trained successfully" |
| **Consistency** | Use same terminology throughout | Use "chatbot" everywhere, not "bot," "chat," or "AI" |

### Common Microcopy Examples

#### Button Labels

| Context | Good ✅ | Bad ❌ |
|---------|--------|-------|
| **Primary Action** | "Create Chatbot", "Save Changes", "Send Message" | "Submit", "OK", "Do It" |
| **Destructive** | "Delete Chatbot", "Remove Page" | "Remove", "Destroy", "Delete Permanently" |
| **Secondary** | "Cancel", "Dismiss", "Save as Draft" | "Back", "No", "Close" |
| **Loading** | "Creating...", "Saving..." | "Processing", "Loading" |

#### Error Messages

```
❌ Bad (Vague, accusatory):
"Error: Invalid input"

✅ Good (Clear, helpful):
"Website URL is not valid. Make sure it starts with https://"

---

❌ Bad (Technical jargon):
"Failed to authenticate credentials"

✅ Good (User-friendly):
"Login failed. Please check your email and password."

---

❌ Bad (Negative):
"You can't skip this step"

✅ Good (Positive, explanatory):
"This step is required to set up your chatbot"
```

#### Success Messages

```
✅ "Chatbot created! You can now add pages."
✅ "Changes saved successfully."
✅ "Website analysis complete. Your chatbot is ready."
✅ "Email verified. Welcome to Kylo!"
```

#### Empty States & Placeholders

```jsx
// Empty state (no chatbots yet)
Heading: "No chatbots yet"
Description: "Create your first chatbot to get started"
CTA: "Create Chatbot"

// Form placeholder
<input placeholder="e.g., https://example.com" />

// Loading state
"Analyzing your website..."
"Training chatbot..."
"Setting up your widget..."
```

#### Helper & Hint Text

```
❌ Bad: "Remember your password?"
✅ Good: "Passwords are case-sensitive."

❌ Bad: "Do not enter special characters"
✅ Good: "Letters and numbers only"

❌ Bad: "Invalid domain"
✅ Good: "Domain must be a valid website URL"
```

#### Form Labels & Instructions

```jsx
// Clear labels
<label>Website URL *</label>
<input type="url" />

// Helpful instructions
<label>Website URL *</label>
<p className="helper-text">
  Enter the main page of your website. Example: https://example.com
</p>

// Optional indicator
<label>Chatbot Avatar <span className="text-gray-400">(optional)</span></label>

// Required indicator
<label>Chatbot Name <span className="text-red-500">*</span></label>
```

### Brand Voice Checklist

- [ ] Text is conversational, not robotic
- [ ] All terminology is consistent (e.g., "chatbot", not "bot" or "AI")
- [ ] Error messages explain what went wrong and how to fix it
- [ ] Button labels describe the action, not generic terms
- [ ] Help text is concise and avoids jargon
- [ ] Positive framing; no accusatory language
- [ ] Respect user time; keep text brief
- [ ] Tone matches Kylo brand: friendly, professional, helpful

---

## Implementation & Maintenance

### Design System Files

- **Theme Configuration**: `/src/config/theme.js` – Centralized color and style tokens
- **Component Styles**: `/src/components/` – Individual component implementations
- **Tailwind Config**: `/tailwind.config.js` – Responsive breakpoints and extensions

### Usage in React Components

```jsx
import { KyloTheme, KyloButtons } from '@/config/theme';

export function MyButton() {
  return (
    <button 
      className={KyloButtons.primary}
      style={{ backgroundColor: KyloTheme.primary.DEFAULT }}
    >
      Click Me
    </button>
  );
}
```

### Adding New Components

1. **Define Tokens**: Add color, spacing, and typography tokens to `theme.js`
2. **Create Component**: Build component using tokens; avoid hardcoded values
3. **Test Accessibility**: Verify contrast, keyboard navigation, and screen reader support
4. **Document**: Update this design system doc with component specs
5. **Review**: Share with design team before shipping to production

### Regular Audits

- **Quarterly**: Review color usage, contrast ratios, and accessibility compliance
- **After Major Updates**: Re-test all components for consistency
- **User Feedback**: Incorporate accessibility and usability feedback

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| **1.0** | March 4, 2026 | Initial release; comprehensive design system documentation |

---

## Questions & Support

For questions about this design system, contact the Design or Frontend team. For accessibility concerns, please reach out to ensure compliance.

**Last Updated**: March 4, 2026  
**Next Review**: June 4, 2026

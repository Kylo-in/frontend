// src/config/theme.js
/**
 * Kylo Brand Theme Configuration
 * 
 * Primary brand color extracted from Kylo logo: #0D7FFF (bright blue)
 * Use these constants throughout the app for consistent branding
 */

export const KyloTheme = {
  // Primary Brand Colors
  primary: {
    DEFAULT: '#0D7FFF',      // Main Kylo blue
    50: '#E6F4FF',           // Lightest blue (backgrounds)
    100: '#CCE9FF',          // Very light blue
    200: '#99D3FF',          // Light blue
    300: '#66BDFF',          // Medium-light blue
    400: '#33A7FF',          // Medium blue
    500: '#0D7FFF',          // Main Kylo blue
    600: '#0A66CC',          // Darker blue (hover states)
    700: '#084D99',          // Dark blue
    800: '#053366',          // Very dark blue
    900: '#031A33',          // Darkest blue
  },

  // Semantic Colors
  success: {
    DEFAULT: '#10B981',      // Emerald green
    light: '#D1FAE5',        // Light green background
    dark: '#065F46',         // Dark green
  },
  
  warning: {
    DEFAULT: '#F59E0B',      // Amber
    light: '#FEF3C7',        // Light amber background
    dark: '#B45309',         // Dark amber
  },
  
  error: {
    DEFAULT: '#EF4444',      // Red
    light: '#FEE2E2',        // Light red background
    dark: '#991B1B',         // Dark red
  },

  // Neutral Colors (keep existing gray scale)
  neutral: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },
};

// Gradient combinations using Kylo blue
export const KyloGradients = {
  primary: 'bg-gradient-to-r from-[#0D7FFF] to-[#0A66CC]',
  primaryHover: 'hover:from-[#0A66CC] hover:to-[#084D99]',
  light: 'bg-gradient-to-br from-blue-50 to-blue-100',
  radial: 'bg-gradient-radial from-[#0D7FFF] to-[#084D99]',
};

// Shadow styles with Kylo blue tint
export const KyloShadows = {
  sm: 'shadow-sm shadow-blue-100',
  md: 'shadow-md shadow-blue-100',
  lg: 'shadow-lg shadow-blue-100/50',
  xl: 'shadow-xl shadow-blue-200/50',
  blue: 'shadow-lg shadow-[#0D7FFF]/20',
};

// Button styles
export const KyloButtons = {
  primary: `
    bg-[#0D7FFF] 
    hover:bg-[#0A66CC] 
    text-white 
    font-semibold 
    rounded-xl 
    transition-all 
    duration-200 
    shadow-md 
    hover:shadow-lg 
    active:scale-95
  `,
  
  secondary: `
    bg-white 
    hover:bg-gray-50 
    text-gray-700 
    border 
    border-gray-300 
    font-semibold 
    rounded-xl 
    transition-all 
    duration-200 
    active:scale-95
  `,
  
  ghost: `
    bg-transparent 
    hover:bg-blue-50 
    text-[#0D7FFF] 
    font-semibold 
    rounded-xl 
    transition-all 
    duration-200
  `,
};

// Common component styles
export const KyloComponents = {
  card: 'bg-white border border-gray-200 rounded-xl shadow-sm',
  cardHover: 'bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow',
  input: 'border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#0D7FFF] focus:border-transparent',
  badge: 'px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-[#0D7FFF]',
  pill: 'px-4 py-2 rounded-full text-sm font-medium',
};

// Usage example:
// import { KyloTheme, KyloButtons, KyloComponents } from '@/config/theme';
// 
// <button className={KyloButtons.primary}>
//   Click me
// </button>
//
// <div className={KyloComponents.card}>
//   Card content
// </div>

export default KyloTheme;
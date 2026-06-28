// src/components/ui/BrandIcons.jsx
//
// Official-style brand marks for the messaging channels, as inline SVG so they
// render the real gradient logos (not lucide's generic glyphs). Drop-in for the
// places that took a lucide `Icon` — they accept `size` and ignore `color` /
// `strokeWidth` (the brand colours are baked in). Unique gradient ids per
// instance so multiple icons on a page don't collide.

import React, { useId } from "react";

function clean(id) {
  return id.replace(/[^a-zA-Z0-9]/g, "");
}

export function MessengerIcon({ size = 24, color, strokeWidth, ...rest }) {
  const g = `mgr-${clean(useId())}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...rest}>
      <defs>
        <linearGradient id={g} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#00B2FF" />
          <stop offset="100%" stopColor="#0067FF" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${g})`}
        d="M12 0C5.373 0 0 4.974 0 11.111c0 3.498 1.744 6.614 4.469 8.654V24l4.088-2.242c1.092.301 2.246.464 3.443.464 6.627 0 12-4.975 12-11.111C24 4.974 18.627 0 12 0z"
      />
      <path
        fill="#fff"
        d="M13.191 14.963l-3.055-3.26-5.963 3.26L10.732 8l3.131 3.259L19.752 8l-6.561 6.963z"
      />
    </svg>
  );
}

export function InstagramIcon({ size = 24, color, strokeWidth, ...rest }) {
  const g = `ig-${clean(useId())}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...rest}>
      <defs>
        <radialGradient id={g} cx="30%" cy="107%" r="135%">
          <stop offset="0%" stopColor="#FDF497" />
          <stop offset="5%" stopColor="#FDF497" />
          <stop offset="45%" stopColor="#FD5949" />
          <stop offset="60%" stopColor="#D6249F" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="6.5" fill={`url(#${g})`} />
      <rect x="5.8" y="5.8" width="12.4" height="12.4" rx="3.6" fill="none" stroke="#fff" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3.1" fill="none" stroke="#fff" strokeWidth="1.7" />
      <circle cx="16.5" cy="7.5" r="1.05" fill="#fff" />
    </svg>
  );
}

export function WhatsAppIcon({ size = 24, color, strokeWidth, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...rest}>
      <rect x="0" y="0" width="24" height="24" rx="6.5" fill="#25D366" />
      <path
        fill="#fff"
        transform="translate(4 4) scale(0.6667)"
        d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.885-9.885 9.885M20.52 3.449C18.24 1.245 15.24 0 12.045 0 5.463 0 .104 5.359.101 11.945c0 2.096.549 4.14 1.595 5.945L0 24l6.335-1.652a11.93 11.93 0 005.71 1.454h.005c6.582 0 11.945-5.359 11.945-11.945a11.89 11.89 0 00-3.495-8.404z"
      />
    </svg>
  );
}

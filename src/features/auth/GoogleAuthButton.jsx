// src/features/auth/GoogleAuthButton.jsx
//
// Theme-aware wrapper around the official @react-oauth/google <GoogleLogin>
// widget. We pass the right `theme` for the active mode so the button
// matches the surrounding UI:
//   * Light mode  → `theme="outline"`    (white button, dark text)
//   * Dark  mode  → `theme="filled_black"` (dark button, white text)
//
// The `key` prop forces a remount when the theme flips so the iframe
// rebuilds with the new colors (the widget caches its rendered theme
// otherwise and won't repaint on a prop change alone).

import React from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useOutletContext } from "react-router-dom";

export default function GoogleAuthButton({
  onSuccess,
  onError,
  text = "continue_with",
}) {
  const { isDark } = useOutletContext() || { isDark: false };

  return (
    <div className="w-full flex justify-center [&>div]:!w-full [&_iframe]:!w-full">
      <GoogleLogin
        key={isDark ? "g-dark" : "g-light"}
        onSuccess={onSuccess}
        onError={onError}
        useOneTap={false}
        auto_select={false}
        ux_mode="popup"
        size="large"
        shape="rectangular"
        theme={isDark ? "filled_black" : "outline"}
        text={text}
        width="400"
        logo_alignment="left"
      />
    </div>
  );
}

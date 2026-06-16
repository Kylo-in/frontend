// src/context/NavigationGuardContext.jsx
// Global unsaved-changes guard — works across any navigation in the app.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const Ctx = createContext(null);

export function NavigationGuardProvider({ children }) {
  const [dirty,       setDirty]       = useState(false);
  const [blockedPath, setBlockedPath] = useState(null);
  const [guardSaving, setGuardSaving] = useState(false);
  const saveRef = useRef(null); // FlowBuilder registers its save fn here

  // Call this instead of navigate() everywhere in the app.
  // Returns true if navigation proceeded, false if it was blocked.
  const guardNavigate = useCallback((navigateFn, path) => {
    if (dirty) {
      setBlockedPath(path);
      return false;
    }
    navigateFn(path);
    return true;
  }, [dirty]);

  // Native browser beforeunload guard — fires when the tab is closed or
  // reloaded while there are unsaved changes. Modern browsers ignore the
  // returnValue string and show their own generic message, but we still need
  // to set it for the prompt to appear at all.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  return (
    <Ctx.Provider value={{
      dirty, setDirty,
      saveRef,
      blockedPath, setBlockedPath,
      guardSaving, setGuardSaving,
      guardNavigate,
    }}>
      {children}
    </Ctx.Provider>
  );
}

export const useNavigationGuard = () => useContext(Ctx);

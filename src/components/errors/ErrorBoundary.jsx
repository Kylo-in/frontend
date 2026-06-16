// src/components/errors/ErrorBoundary.jsx
// Class-based error boundary — wraps feature subtrees in App.jsx so one
// broken page never crashes the whole app (style guide §6).

import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("[ErrorBoundary]", error, info);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-6">
          <p className="text-sm font-semibold text-red-500">Something went wrong</p>
          <p className="text-xs text-gray-400 max-w-xs">
            {this.state.error?.message || "An unexpected error occurred."}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="text-xs font-semibold px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// src/components/errors/ChatbotNotFound.jsx
//
// Migrated from hardcoded Tailwind colors → Kylo design system.
//
// BEFORE → AFTER (full token map)
// ─────────────────────────────────────────────────────────────────
//  bg-gradient-to-br from-gray-50 to-gray-100  → bg-neutral-100
//  shadow-2xl                                  → shadow-xl
//  border-gray-200                             → border-neutral-200
//  bg-red-100                                  → bg-error-light
//  text-red-600                                → text-error
//  text-gray-900                               → text-neutral-800
//  text-gray-600                               → text-neutral-500
//  text-sm leading-relaxed                     → text-body-small leading-loose
//  bg-gray-50                                  → bg-neutral-50
//  border-gray-200                             → border-neutral-200
//  text-xs text-gray-500 (label)               → text-caption text-neutral-400
//  text-sm text-gray-700 (code)                → text-body-small text-neutral-700
//  border-gray-300 text-gray-700 (btn)         → border-neutral-200 text-neutral-700
//  hover:bg-gray-50 (btn)                      → hover:bg-neutral-100
//  bg-gradient-to-r from-blue-600 to-indigo-600 → bg-primary-500  ← brand blue, no gradient
//  hover:from-blue-700 hover:to-indigo-700     → hover:bg-primary-600
//  shadow-lg (btn)                             → shadow-md
//  text-xs text-gray-500 (footer)              → text-caption text-neutral-400
//  font-medium (btns)                          → font-semibold  ← matches buttons token weight
// ─────────────────────────────────────────────────────────────────
//
// Props:
//   chatbotId   string | undefined

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Home, ArrowLeft } from 'lucide-react';

const ChatbotNotFound = ({ chatbotId }) => {
  const navigate = useNavigate();

  return (
    // bg-neutral-100 replaces the from-gray-50 to-gray-100 gradient —
    // gradients on page backgrounds add visual noise for no purpose here.
    <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white shadow-xl rounded-2xl p-8 text-center border border-neutral-200">

        {/* Error icon
            bg-red-100   → bg-error-light  (semantic token, same visual)
            text-red-600 → text-error       (DEFAULT shape — no -DEFAULT suffix) */}
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-error-light flex items-center justify-center">
          <AlertCircle className="w-10 h-10 text-error" aria-hidden="true" />
        </div>

        {/* Heading
            text-2xl text-gray-900 → text-h4 text-neutral-800
            text-h4 = 24px, identical to text-2xl. neutral-800 for headings
            per theme.js §1 (neutral-900 is reserved for near-black UI chrome). */}
        <h1 className="text-h4 font-bold text-neutral-800 mb-3">
          Chatbot Not Found
        </h1>

        {/* Body text
            text-sm text-gray-600 leading-relaxed
            → text-body-small text-neutral-500 leading-loose */}
        <p className="text-body-small text-neutral-500 leading-loose mb-6">
          The chatbot you're looking for doesn't exist or may have been deleted.
        </p>

        {/* Chatbot ID block */}
        {chatbotId && (
          <div className="mb-6 p-3 bg-neutral-50 rounded-lg border border-neutral-200">
            {/* text-xs text-gray-500 → text-caption text-neutral-400 */}
            <p className="text-caption text-neutral-400 mb-1">Chatbot ID</p>
            {/* text-sm text-gray-700 → text-body-small text-neutral-700 */}
            <code className="text-body-small text-neutral-700 font-mono break-all">
              {chatbotId}
            </code>
          </div>
        )}

        {/* Action buttons
            Written as flat className strings (not spread from buttons token)
            to avoid Tailwind JIT missing classes inside multiline template strings.
            Values match buttons.secondary and buttons.primary exactly from theme.js. */}
        <div className="flex flex-col sm:flex-row gap-3">

          {/* Secondary — border-gray-300 → border-neutral-200, hover:bg-gray-50 → hover:bg-neutral-100 */}
          <button
            onClick={() => navigate(-1)}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-neutral-200 hover:bg-neutral-100 active:bg-neutral-200 active:border-neutral-400 text-neutral-700 rounded-xl font-semibold text-body-base transition-all duration-200 active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Go Back
          </button>

          {/* Primary — gradient removed entirely.
              bg-gradient-to-r from-blue-600 to-indigo-600
              → bg-primary-500 (Kylo brand blue, solid)
              Gradients on primary buttons are off-brand and
              inconsistent with buttons.primary in theme.js. */}
          <button
            onClick={() => navigate('/chatbots')}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 active:bg-primary-700 text-white rounded-xl font-semibold text-body-base shadow-md hover:shadow-lg hover:-translate-y-0.5 active:scale-95 transition-all duration-200"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            All Chatbots
          </button>
        </div>

        {/* Footer — text-xs text-gray-500 → text-caption text-neutral-400 */}
        <p className="mt-6 text-caption text-neutral-400">
          Need help?{' '}
          <a
            href="mailto:support@kylo.ai"
            className="text-primary-500 hover:text-primary-600 font-medium transition-all duration-200"
          >
            Contact support
          </a>
          {' '}or check your chatbot list.
        </p>
      </div>
    </div>
  );
};

export default ChatbotNotFound;
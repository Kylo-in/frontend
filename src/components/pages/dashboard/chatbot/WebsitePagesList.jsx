// src/components/.../WebsitePagesList.jsx
//
// Migrated from hardcoded Tailwind colors → Kylo design system.
//
// BEFORE → AFTER (key changes)
// ──────────────────────────────────────────────────────────────
//  text-gray-900                        → text-neutral-800
//  text-gray-600                        → text-neutral-600
//  text-gray-500                        → text-neutral-500
//  text-gray-400                        → text-neutral-400
//  text-gray-700                        → text-neutral-700
//  text-gray-200/300 (tooltip)          → text-neutral-200/300
//  border-gray-200                      → border-neutral-200
//  border-gray-700 (tooltip)            → border-neutral-700
//  bg-gray-50                           → bg-neutral-50
//  bg-gray-100                          → bg-neutral-100
//  bg-gray-200                          → bg-neutral-200
//  from-gray-50 to-gray-100/50          → from-neutral-50 to-neutral-100/50
//  bg-gray-900 (tooltip)                → bg-neutral-900
//  text-indigo-600                      → text-primary-600
//  text-indigo-700                      → text-primary-700
//  text-indigo-300 (tooltip icon)       → text-primary-300
//  bg-indigo-50                         → bg-primary-50
//  bg-indigo-100                        → bg-primary-100
//  bg-indigo-200/50                     → bg-primary-200/50
//  bg-indigo-500                        → bg-primary-500
//  border-indigo-100                    → border-primary-100
//  border-indigo-400 (hover overlay)    → border-primary-400
//  via-indigo-50/70 (shimmer)           → via-primary-50/70
//  hover:text-red-600 hover:bg-red-50   → hover:text-error hover:bg-error-light
//  from-indigo-50 to-blue-50 (progress) → bg-primary-50
//  from-indigo-500 to-blue-500 (bar)    → bg-primary-500  (solid, no gradient)
//  scrollbar hex values                 → neutral token hex values
// ──────────────────────────────────────────────────────────────

import React, { useState } from "react";
import { Trash2, Loader2, Globe, ExternalLink } from "lucide-react";

export default function WebsitePagesList({
  crawledPages,
  categorizedPages,
  handleDeletePage,
  loadingPages,
  crawlStatus,
  disabled = false,
}) {
  const [hoveredUrl, setHoveredUrl] = useState(null);

  const isCrawling = crawlStatus === "processing" || crawlStatus === "in_progress";
  const showPages  = crawledPages && crawledPages.length > 0;
  const showSkeleton = loadingPages && !showPages;

  return (
    <div
      className={`w-full relative transition-all duration-700 ease-in-out overflow-hidden ${
        !isCrawling && !showPages && !showSkeleton
          ? "max-h-0 opacity-0"
          : "max-h-[3000px] opacity-100"
      }`}
    >
      {/* ── Header ──────────────────────────────────────────── */}
      <div
        className={`transition-all duration-700 ease-in-out transform ${
          isCrawling || showPages || showSkeleton
            ? "opacity-100 translate-y-0"
            : "opacity-0 -translate-y-4"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 sm:mb-5">
          <div>
            <h3 className="font-semibold text-neutral-800 text-base sm:text-lg mb-1">
              Website Pages
            </h3>
            <p className="text-caption sm:text-body-small text-neutral-600 leading-relaxed">
              {isCrawling ? (
                <>
                  <span className="hidden sm:inline">
                    Your website is being crawled. This may take a few minutes depending on size.
                  </span>
                  <span className="sm:hidden">
                    Crawling in progress. This may take a few minutes.
                  </span>
                </>
              ) : (
                showPages && (
                  <>
                    Chatbot classified{" "}
                    <strong className="text-primary-600">{crawledPages.length}</strong>{" "}
                    <span className="hidden sm:inline">pages into categories</span>
                    <span className="sm:hidden">pages</span>
                  </>
                )
              )}
            </p>
          </div>

          {/* Progress stats badge */}
          {isCrawling && crawledPages.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-primary-50 rounded-full text-caption font-medium text-primary-700 border border-primary-100 animate-pulse">
              <div className="w-2 h-2 bg-primary-500 rounded-full animate-ping" />
              <span>{crawledPages.length} pages found</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Grid ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 max-h-[400px] sm:max-h-[500px] overflow-y-auto overflow-x-hidden transition-all duration-700 ease-in-out pr-2 scrollbar-thin scrollbar-thumb-neutral scrollbar-track-neutral hover:scrollbar-thumb-neutral">

        {/* Populated categorized pages */}
        {showPages &&
          Object.entries(categorizedPages).map(([category, pages], idx) => (
            <div
              key={`${category}-${pages.length}-${idx}`}
              className={`group border border-neutral-200 rounded-lg sm:rounded-xl p-4 sm:p-5 bg-white hover:shadow-lg hover:border-primary-100 transition-all duration-300 relative overflow-visible ${
                isCrawling ? "shadow-sm" : ""
              }`}
            >
              {/* Shimmer during crawl */}
              {isCrawling && (
                <div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-primary-50/70 to-transparent pointer-events-none"
                  style={{ animation: "shimmer 2s infinite", backgroundSize: "200% 100%" }}
                />
              )}

              {/* Category header */}
              <div className="flex items-center justify-between mb-3 relative z-10">
                <h4 className="font-semibold text-neutral-800 text-body-small sm:text-body-base truncate pr-2">
                  {category}
                </h4>
                <span className="flex-shrink-0 px-2 py-0.5 bg-primary-100 text-primary-700 text-caption font-medium rounded-full">
                  {pages.length}
                </span>
              </div>

              {/* Pages list */}
              <div className="space-y-2 relative z-10">
                {pages.slice(0, 2).map((page) => (
                  <div
                    key={page.id}
                    className="flex items-start justify-between gap-2 p-2 rounded-md hover:bg-neutral-50 transition-colors duration-200 group/item relative"
                  >
                    <div
                      className="flex-1 min-w-0 relative"
                      onMouseEnter={() => setHoveredUrl(page.id)}
                      onMouseLeave={() => setHoveredUrl(null)}
                    >
                      <p className="text-caption sm:text-body-small text-neutral-700 truncate font-medium">
                        {page.title || "Untitled Page"}
                      </p>
                      <div className="relative">
                        <p className="text-caption text-neutral-500 truncate mt-0.5 cursor-help flex items-center gap-1">
                          <span className="truncate">{page.url}</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                        </p>

                        {/* Tooltip */}
                        {hoveredUrl === page.id && (
                          <div className="absolute left-0 top-full mt-2 z-[60] animate-in fade-in slide-in-from-top-1 duration-200">
                            <div className="bg-neutral-900 text-white text-caption rounded-lg shadow-2xl px-3 py-2.5 max-w-[280px] sm:max-w-md break-all border border-neutral-700">
                              <div className="flex items-start gap-2">
                                <Globe className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-primary-300" />
                                <div>
                                  <p className="font-medium text-neutral-200 mb-1">Full URL:</p>
                                  <p className="leading-relaxed text-neutral-300">{page.url}</p>
                                </div>
                              </div>
                              {/* Arrow pointer */}
                              <div className="absolute -top-1 left-4 w-2 h-2 bg-neutral-900 border-l border-t border-neutral-700 transform rotate-45" />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Delete button */}
                    <button
                      onClick={() => handleDeletePage(page.id, page.url)}
                      disabled={disabled || loadingPages}
                      className={`
                        ${disabled ? "opacity-50 cursor-not-allowed" : "hover:bg-error-light"}
                        flex-shrink-0 text-neutral-400 hover:text-error
                        p-1.5 transition-all duration-200
                        hover:scale-110 active:scale-95
                        opacity-0 group-hover/item:opacity-100 sm:opacity-100
                        rounded
                      `}
                      aria-label="Delete page"
                      title={disabled ? "Cannot delete during training" : "Delete page"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {/* Show more indicator */}
                {pages.length > 2 && (
                  <div className="pt-1 border-t border-neutral-200">
                    <p className="text-caption text-neutral-500 italic text-center py-1">
                      +{pages.length - 2} more page{pages.length - 2 > 1 ? "s" : ""}
                    </p>
                  </div>
                )}
              </div>

              {/* Hover overlay border */}
              <div className="absolute inset-0 border-2 border-primary-400 rounded-lg sm:rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            </div>
          ))}

        {/* Skeleton loaders */}
        {(showSkeleton || isCrawling) &&
          [1, 2, 3].map((i) => (
            <div
              key={`skeleton-${i}`}
              className="border border-neutral-200 rounded-lg sm:rounded-xl p-4 sm:p-5 bg-gradient-to-br from-neutral-50 to-neutral-100/50 animate-pulse transition-all duration-300 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="h-4 sm:h-5 bg-neutral-200 rounded-md w-2/3" />
                <div className="h-5 w-8 bg-neutral-200 rounded-full" />
              </div>
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <div className="h-3 bg-neutral-200 rounded w-full" />
                  <div className="h-2.5 bg-neutral-200 rounded w-4/5" />
                </div>
                <div className="space-y-1">
                  <div className="h-3 bg-neutral-200 rounded w-5/6" />
                  <div className="h-2.5 bg-neutral-200 rounded w-3/4" />
                </div>
              </div>
            </div>
          ))}
      </div>

      {/* ── Crawl progress indicator ─────────────────────────── */}
      {isCrawling && (
        <div className="mt-5 sm:mt-6 p-4 bg-primary-50 rounded-lg sm:rounded-xl border border-primary-100 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center gap-2 text-primary-600 text-body-small font-medium">
              <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin flex-shrink-0" />
              <span className="leading-tight">
                <span className="hidden sm:inline">
                  Analyzing pages... Please wait while we crawl your site
                </span>
                <span className="sm:hidden">Analyzing pages...</span>
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full sm:flex-1">
              <div className="h-2 bg-primary-200/50 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-500 rounded-full transition-all duration-1000 ease-out animate-pulse"
                  style={{ width: crawledPages.length > 0 ? "75%" : "30%" }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Empty state ───────────────────────────────────────── */}
      {!isCrawling && !showPages && !showSkeleton && crawlStatus === "completed" && (
        <div className="text-center py-12 px-4">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-neutral-100 rounded-full mb-4">
            <Globe className="w-8 h-8 text-neutral-400" />
          </div>
          <p className="text-neutral-600 text-body-small">
            No pages found. Try updating your website URL.
          </p>
        </div>
      )}

      {/* ── Scrollbar + shimmer styles ────────────────────────── */}
      <style>{`
        @keyframes shimmer {
          0%   { background-position: -200% 0; }
          100% { background-position:  200% 0; }
        }
        .scrollbar-thin::-webkit-scrollbar       { width: 8px; }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: #F3F4F6;   /* neutral-100 */
          border-radius: 10px;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #D1D5DB;   /* neutral-300 */
          border-radius: 10px;
          transition: background 0.2s;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: #9CA3AF;   /* neutral-400 */
        }
        .scrollbar-thin {
          scrollbar-width: thin;
          scrollbar-color: #D1D5DB #F3F4F6;
        }
      `}</style>
    </div>
  );
}
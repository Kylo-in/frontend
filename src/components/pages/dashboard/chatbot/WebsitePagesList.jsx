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

  const isCrawling =
    crawlStatus === "processing" || crawlStatus === "in_progress";
  const showPages = crawledPages && crawledPages.length > 0;
  const showSkeleton = loadingPages && !showPages;

  return (
    <div
      className={`w-full relative transition-all duration-700 ease-in-out overflow-hidden ${!isCrawling && !showPages && !showSkeleton
          ? "max-h-0 opacity-0"
          : "max-h-[3000px] opacity-100"
        }`}
    >
      {/* Header Section */}
      <div
        className={`transition-all duration-700 ease-in-out transform ${isCrawling || showPages || showSkeleton
            ? "opacity-100 translate-y-0"
            : "opacity-0 -translate-y-4"
          }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 sm:mb-5">
          <div>
            <h3 className="font-semibold text-gray-900 text-base sm:text-lg mb-1">
              Website Pages
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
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
                    <strong className="text-indigo-600">{crawledPages.length}</strong>{" "}
                    <span className="hidden sm:inline">pages into categories</span>
                    <span className="sm:hidden">pages</span>
                  </>
                )
              )}
            </p>
          </div>

          {/* Progress Stats Badge */}
          {isCrawling && crawledPages.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 rounded-full text-xs font-medium text-indigo-700 border border-indigo-100 animate-pulse">
              <div className="w-2 h-2 bg-indigo-500 rounded-full animate-ping" />
              <span>{crawledPages.length} pages found</span>
            </div>
          )}
        </div>
      </div>

      {/* Grid Container - Enhanced Responsiveness with Fixed Height & Scroll */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 max-h-[400px] sm:max-h-[500px] overflow-y-auto overflow-x-hidden transition-all duration-700 ease-in-out pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 hover:scrollbar-thumb-gray-400">
        {/* Populated categorized pages */}
        {showPages &&
          Object.entries(categorizedPages).map(([category, pages], idx) => (
            <div
              key={`${category}-${pages.length}-${idx}`}
              className={`group border border-gray-200 rounded-lg sm:rounded-xl p-4 sm:p-5 bg-white hover:shadow-lg hover:border-indigo-100 transition-all duration-300 relative overflow-visible ${isCrawling ? "shadow-sm" : ""
                }`}
            >
              {/* Shimmer effect during crawl */}
              {isCrawling && (
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-indigo-50/70 to-transparent pointer-events-none"
                  style={{
                    animation: 'shimmer 2s infinite',
                    backgroundSize: '200% 100%'
                  }}
                />
              )}

              {/* Category Header */}
              <div className="flex items-center justify-between mb-3 relative z-10">
                <h4 className="font-semibold text-gray-900 text-sm sm:text-base truncate pr-2">
                  {category}
                </h4>
                <span className="flex-shrink-0 px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs font-medium rounded-full">
                  {pages.length}
                </span>
              </div>

              {/* Pages List */}
              <div className="space-y-2 relative z-10">
                {pages.slice(0, 2).map((page, pageIdx) => (
                  <div
                    key={page.id}
                    className="flex items-start justify-between gap-2 p-2 rounded-md hover:bg-gray-50 transition-colors duration-200 group/item relative"
                  >
                    <div
                      className="flex-1 min-w-0 relative"
                      onMouseEnter={() => setHoveredUrl(page.id)}
                      onMouseLeave={() => setHoveredUrl(null)}
                    >
                      <p className="text-xs sm:text-sm text-gray-700 truncate font-medium">
                        {page.title || "Untitled Page"}
                      </p>
                      <div className="relative">
                        <p className="text-xs text-gray-500 truncate mt-0.5 cursor-help flex items-center gap-1">
                          <span className="truncate">{page.url}</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                        </p>

                        {/* Tooltip */}
                        {hoveredUrl === page.id && (
                          <div className="absolute left-0 top-full mt-2 z-[60] animate-in fade-in slide-in-from-top-1 duration-200">
                            <div className="bg-gray-900 text-white text-xs rounded-lg shadow-2xl px-3 py-2.5 max-w-[280px] sm:max-w-md break-all border border-gray-700">
                              <div className="flex items-start gap-2">
                                <Globe className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-indigo-300" />
                                <div>
                                  <p className="font-medium text-gray-200 mb-1">Full URL:</p>
                                  <p className="leading-relaxed text-gray-300">{page.url}</p>
                                </div>
                              </div>
                              {/* Arrow pointer */}
                              <div className="absolute -top-1 left-4 w-2 h-2 bg-gray-900 border-l border-t border-gray-700 transform rotate-45"></div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeletePage(page.id, page.url)}
                      disabled={disabled || loadingPages}
                      className={`
                        ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-red-50'}
                        flex-shrink-0 text-gray-400 hover:text-red-600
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
                <div className="pt-1 border-t border-gray-100">
                  <p className="text-xs text-gray-500 italic text-center py-1">
                    +{pages.length - 2} more page{pages.length - 2 > 1 ? 's' : ''}
                  </p>
                </div>
              )}
            </div>

              {/* Hover effect overlay */ }
            < div className = "absolute inset-0 border-2 border-indigo-400 rounded-lg sm:rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            </div>
          ))}

      {/* Skeleton loaders */}
      {(showSkeleton || isCrawling) &&
        [1, 2, 3].map((i) => (
          <div
            key={`skeleton-${i}`}
            className="border border-gray-200 rounded-lg sm:rounded-xl p-4 sm:p-5 bg-gradient-to-br from-gray-50 to-gray-100/50 animate-pulse transition-all duration-300 shadow-sm"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="h-4 sm:h-5 bg-gray-200 rounded-md w-2/3"></div>
              <div className="h-5 w-8 bg-gray-200 rounded-full"></div>
            </div>
            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="h-3 bg-gray-200 rounded w-full"></div>
                <div className="h-2.5 bg-gray-200 rounded w-4/5"></div>
              </div>
              <div className="space-y-1">
                <div className="h-3 bg-gray-200 rounded w-5/6"></div>
                <div className="h-2.5 bg-gray-200 rounded w-3/4"></div>
              </div>
            </div>
          </div>
        ))}
    </div>

      {/* Crawl Progress Indicator - Enhanced */ }
  {
    isCrawling && (
      <div className="mt-5 sm:mt-6 p-4 bg-gradient-to-r from-indigo-50 to-blue-50 rounded-lg sm:rounded-xl border border-indigo-100 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex items-center gap-2 text-indigo-600 text-sm font-medium">
            <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin flex-shrink-0" />
            <span className="leading-tight">
              <span className="hidden sm:inline">
                Analyzing pages... Please wait while we crawl your site
              </span>
              <span className="sm:hidden">
                Analyzing pages...
              </span>
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full sm:flex-1">
            <div className="h-2 bg-indigo-200/50 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full transition-all duration-1000 ease-out animate-pulse"
                style={{
                  width: crawledPages.length > 0 ? '75%' : '30%'
                }}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  {/* Empty State when crawl completes with no pages */ }
  {
    !isCrawling && !showPages && !showSkeleton && crawlStatus === 'completed' && (
      <div className="text-center py-12 px-4">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
          <Globe className="w-8 h-8 text-gray-400" />
        </div>
        <p className="text-gray-600 text-sm">
          No pages found. Try updating your website URL.
        </p>
      </div>
    )
  }

  <style>{`
        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }
        
        /* Custom Scrollbar Styles */
        .scrollbar-thin::-webkit-scrollbar {
          width: 8px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-track {
          background: #f3f4f6;
          border-radius: 10px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 10px;
          transition: background 0.2s;
        }
        
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: #9ca3af;
        }
        
        /* Firefox scrollbar */
        .scrollbar-thin {
          scrollbar-width: thin;
          scrollbar-color: #d1d5db #f3f4f6;
        }
      `}</style>
    </div >
  );
}
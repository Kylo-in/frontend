import React, { useState, useEffect, useCallback } from "react";
import {
  Globe,
  Check,
  AlertCircle,
  Loader2,
  ArrowRight,
  Sparkles,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import {
  addWebsiteToChatbot,
  getChatbotWebsite,
  getCrawledPages,
  deleteCrawledPage,
  trainChatbotModel,
  getTrainingStatus,
} from "../../../api/chatbotAPI";
import WebsitePagesList from "../../../components/pages/dashboard/chatbot/WebsitePagesList";

export default function Step1Website({ onNext }) {
  const navigate = useNavigate();
  const { chatbotId } = useParams();

  // Form states
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [isValidUrl, setIsValidUrl] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  // Website & Crawl states
  const [websiteData, setWebsiteData] = useState(null);
  const [crawlStatus, setCrawlStatus] = useState(null);
  const [isPolling, setIsPolling] = useState(false);

  // ✅ NEW: Embedding status
  const [hasEmbeddings, setHasEmbeddings] = useState(false);
  const [embeddedPagesCount, setEmbeddedPagesCount] = useState(0);

  // Pages states
  const [crawledPages, setCrawledPages] = useState([]);
  const [categorizedPages, setCategorizedPages] = useState({});
  const [pageStats, setPageStats] = useState({
    found: 0,
    crawled: 0,
    failed: 0,
  });
  const [loadingPages, setLoadingPages] = useState(false);
  const [isAddingWebsite, setIsAddingWebsite] = useState(false);

  // Training states
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [trainingJobId, setTrainingJobId] = useState(null);
  const [trainingMessage, setTrainingMessage] = useState("");

  // Validate URL
  const validateUrl = (input) => {
    const pattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
    return pattern.test(input);
  };

  const handleChange = (e) => {
    const value = e.target.value;
    setUrl(value);
    setError("");

    if (value.trim()) {
      const valid = validateUrl(value);
      setIsValidUrl(valid);
      if (!valid) setError("Please enter a valid URL");
    } else {
      setIsValidUrl(false);
    }
  };

  // Fetch Website Data
  const fetchWebsiteData = async () => {
    setLoading(true);
    try {
      const data = await getChatbotWebsite(chatbotId);
      console.log("🌐 Fetched website data:", data);
      
      if (Array.isArray(data) && data.length > 0) {
        const site = data[0];
        setWebsiteData(site);
        setUrl(site.base_url);
        setIsValidUrl(true);
        
        const status = site.crawl_status;
        setCrawlStatus(status);
        
        // ✅ NEW: Set embedding status
        setHasEmbeddings(site.has_embeddings || false);
        setEmbeddedPagesCount(site.embedded_pages_count || 0);
        
        console.log("📊 Current crawl status:", status);
        console.log("🎓 Has embeddings:", site.has_embeddings);
        
        if (["processing", "in_progress", "pending"].includes(status)) {
          setIsPolling(true);
        }
      } else {
        setWebsiteData(null);
        setUrl("");
        setCrawledPages([]);
        setCrawlStatus(null);
        setHasEmbeddings(false);
        setEmbeddedPagesCount(0);
      }
    } catch (err) {
      console.error("❌ Failed to fetch website info:", err);
      setWebsiteData(null);
    } finally {
      setLoading(false);
    }
  };

  // Categorize Pages by Path
  const categorizePages = useCallback((pages) => {
    const categories = {};
    pages.forEach((page) => {
      try {
        const urlObj = new URL(page.url);
        const pathParts = urlObj.pathname.split("/").filter(Boolean);
        const category =
          pathParts.length > 0
            ? pathParts[0].charAt(0).toUpperCase() + pathParts[0].slice(1)
            : "General";
        if (!categories[category]) categories[category] = [];
        categories[category].push(page);
      } catch {
        if (!categories.General) categories.General = [];
        categories.General.push(page);
      }
    });
    return categories;
  }, []);

  // Stable Polling + Live UI Update (Crawl Polling)
  useEffect(() => {
    if (!isPolling) return;

    let intervalId;
    let stopped = false;

    const poll = async () => {
      try {
        const data = await getCrawledPages(chatbotId);
        const pages = data.pages || [];
        const newStatus = data.crawl_status;

        console.log("🔄 Polling - Status:", newStatus, "Pages:", pages.length);

        setCrawledPages((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          const merged = [...prev];
          for (const page of pages) {
            if (!seen.has(page.id)) merged.push(page);
          }
          return merged;
        });

        setCategorizedPages(categorizePages(pages));

        setPageStats({
          found: data.pages_found || 0,
          crawled: data.pages_crawled || 0,
          failed: data.pages_failed || 0,
        });

        setCrawlStatus(newStatus);

        if (["completed", "failed"].includes(newStatus)) {
          clearInterval(intervalId);
          stopped = true;
          setIsPolling(false);
          setLoadingPages(false);
          console.log("✅ Crawl completed! Status:", newStatus, "Total pages:", pages.length);
        }
      } catch (err) {
        console.error("❌ Polling error:", err);
      }
    };

    poll();
    intervalId = setInterval(poll, 8000);

    return () => {
      if (!stopped) clearInterval(intervalId);
    };
  }, [isPolling, chatbotId, categorizePages]);

  // Delete Crawled Page
  const handleDeletePage = async (pageId, pageUrl) => {
    if (!window.confirm(`Delete this page?\n\n${pageUrl}`)) return;
    try {
      await deleteCrawledPage(pageId);
      setCrawledPages((prev) => {
        const updated = prev.filter((p) => p.id !== pageId);
        setCategorizedPages(categorizePages(updated));
        return updated;
      });
      setPageStats((prev) => ({
        ...prev,
        found: Math.max(0, prev.found - 1),
        crawled: Math.max(0, prev.crawled - 1),
      }));
    } catch (err) {
      console.error("❌ Failed to delete page:", err);
      setError("Failed to delete page. Please try again.");
    }
  };

  // Initial Load
  useEffect(() => {
    if (chatbotId) fetchWebsiteData();
  }, [chatbotId]);

  // Load pages when website data is available
  useEffect(() => {
    if (websiteData) {
      setLoadingPages(true);
      getCrawledPages(chatbotId)
        .then((data) => {
          const pages = data.pages || [];
          console.log("📄 Loaded pages:", pages.length, "Status:", data.crawl_status);
          setCrawledPages(pages);
          setCategorizedPages(categorizePages(pages));
          setCrawlStatus(data.crawl_status);
          setPageStats({
            found: data.pages_found || 0,
            crawled: data.pages_crawled || 0,
            failed: data.pages_failed || 0,
          });
        })
        .catch((err) => {
          console.error("❌ Failed to load pages:", err);
        })
        .finally(() => setLoadingPages(false));
    }
  }, [websiteData, chatbotId, categorizePages]);

  // Submit Handler - Add/Update Website
  const handleSubmit = async () => {
    if (!isValidUrl) {
      setError("Please enter a valid URL before continuing");
      return;
    }

    setIsSubmitting(true);
    setIsAddingWebsite(true);
    setError("");

    try {
      let formattedUrl = url.trim();
      if (!formattedUrl.startsWith("http")) {
        formattedUrl = `https://${formattedUrl}`;
      }

      console.log("🚀 Starting crawl for:", formattedUrl);

      setLoadingPages(true);
      setCrawledPages([]);
      setCategorizedPages({});
      setCrawlStatus("pending");
      setHasEmbeddings(false); // Reset embedding status on new crawl

      await addWebsiteToChatbot(chatbotId, {
        base_url: formattedUrl,
        max_depth: 3,
      });

      await fetchWebsiteData();
      setIsPolling(true);
    } catch (err) {
      console.error("❌ Failed to add website:", err);
      setError(
        err.response?.data?.detail ||
          "Failed to add website. Please try again."
      );
      setLoadingPages(false);
      setIsAddingWebsite(false);
      setCrawlStatus(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Train Model Handler
  const handleTrainModel = async () => {
    if (crawledPages.length === 0) {
      setError("No pages to train. Please crawl the website first.");
      return;
    }

    if (isTraining) return;

    setIsTraining(true);
    setError("");
    setTrainingProgress(0);
    setTrainingMessage("Initializing training...");

    let pollInterval;

    try {
      console.log("🚀 Starting embedding generation for", crawledPages.length, "pages");
      
      const response = await trainChatbotModel(chatbotId);
      
      console.log("✅ Training job created:", response);
      setTrainingJobId(response.job_id);
      setTrainingMessage("Processing pages...");
      
      const jobId = response.job_id;
      let isComplete = false;
      let pollCount = 0;
      const maxPolls = 600;
      
      pollInterval = setInterval(async () => {
        if (isComplete || pollCount >= maxPolls) {
          clearInterval(pollInterval);
          if (pollCount >= maxPolls) {
            setError("Training is taking longer than expected. Please refresh and check status.");
            setIsTraining(false);
            setTrainingMessage("");
          }
          return;
        }
        
        pollCount++;
        
        try {
          const status = await getTrainingStatus(jobId);
          console.log("📊 Training progress:", status);
          
          const progress = Math.min(status.progress_percentage || 0, 100);
          setTrainingProgress(progress);
          
          if (progress < 25) {
            setTrainingMessage("Analyzing content structure...");
          } else if (progress < 50) {
            setTrainingMessage("Generating embeddings...");
          } else if (progress < 75) {
            setTrainingMessage("Processing vectors...");
          } else if (progress < 95) {
            setTrainingMessage("Finalizing training...");
          } else {
            setTrainingMessage("Almost done...");
          }
          
          if (status.status === "completed") {
            isComplete = true;
            clearInterval(pollInterval);
            
            console.log("✅ Training completed successfully!");
            setTrainingProgress(100);
            setTrainingMessage("Training completed!");
            
            // ✅ Update embedding status
            setHasEmbeddings(true);
            
            await fetchWebsiteData();
            
            setTimeout(() => {
              setIsTraining(false);
              setTrainingMessage("");
              
              if (onNext) {
                setTimeout(() => onNext(), 500);
              }
            }, 1500);
            
          } else if (status.status === "failed") {
            isComplete = true;
            clearInterval(pollInterval);
            
            const errorMsg = status.error_message || "Training failed unexpectedly.";
            console.error("❌ Training failed:", errorMsg);
            setError(`Training failed: ${errorMsg}`);
            setTrainingMessage("");
            setIsTraining(false);
            
          } else if (status.status === "cancelled") {
            isComplete = true;
            clearInterval(pollInterval);
            
            setError("Training was cancelled.");
            setTrainingMessage("");
            setIsTraining(false);
          }
        } catch (pollError) {
          console.error("⚠️ Polling error:", pollError);
          
          if (pollError.response?.status === 404) {
            isComplete = true;
            clearInterval(pollInterval);
            setError("Training job not found. Please try again.");
            setTrainingMessage("");
            setIsTraining(false);
          }
        }
      }, 3000);
      
    } catch (err) {
      console.error("❌ Failed to start training:", err);
      
      if (pollInterval) clearInterval(pollInterval);
      
      const errorMsg = 
        err.response?.data?.detail || 
        err.message || 
        "Failed to train model. Please try again.";
      
      setError(errorMsg);
      setTrainingMessage("");
      setIsTraining(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      setIsTraining(false);
      setTrainingProgress(0);
      setTrainingMessage("");
    };
  }, []);

  // Next/Skip Handler
  const handleNextStep = () => {
    if (onNext) {
      onNext();
    }
  };

  // ✅ UPDATED: Computed states for button logic
  const isConfigured = !!websiteData || isAddingWebsite;
  
  const isQueued = crawlStatus === "pending" && crawledPages.length === 0;
  const isActivelyCrawling = ["processing", "in_progress"].includes(crawlStatus);
  const isCrawling = isQueued || isActivelyCrawling;
  
  const isWaitingForCrawl = ["pending", "processing", "in_progress"].includes(crawlStatus) && crawledPages.length === 0 && websiteData;
  
  const isCrawlCompleted = crawlStatus === "completed";
  const hasCrawledPages = crawledPages && crawledPages.length > 0;
  
  // ✅ NEW: Only show train button if crawl is complete, has pages, not training, and NO embeddings exist
  const canTrain = isCrawlCompleted && hasCrawledPages && !isTraining && !hasEmbeddings;
  
  // Show "Already Trained" status
  const isAlreadyTrained = hasEmbeddings && isCrawlCompleted;

  const isInputDisabled = isSubmitting || isTraining || (websiteData && ["pending", "processing", "in_progress"].includes(crawlStatus));
  const isAnyActionDisabled = isSubmitting || isTraining;

  console.log("🎯 Button State:", {
    crawlStatus,
    isQueued,
    isActivelyCrawling,
    isCrawling,
    isWaitingForCrawl,
    isCrawlCompleted,
    hasCrawledPages,
    canTrain,
    hasEmbeddings,
    isAlreadyTrained,
    pagesCount: crawledPages.length,
    isTraining,
    trainingProgress,
    isInputDisabled,
  });

  return (
    <div className="w-full">
      <div
        className={`w-full max-w-5xl mx-auto px-4 py-8 transition-all duration-700 ease-out ${
          isConfigured ? "flex flex-col items-start" : "flex flex-col items-center"
        }`}
      >
        {/* Header Section */}
        <div
          className={`w-full transition-all duration-500 ease-out ${
            isConfigured
              ? "flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6"
              : "flex flex-col items-center text-center mb-8"
          }`}
        >
          <div
            className={`bg-gradient-to-br from-indigo-100 to-indigo-50 flex items-center justify-center rounded-xl shadow-sm transition-all duration-500 ease-out ${
              isConfigured 
                ? "w-10 h-10 sm:w-12 sm:h-12" 
                : "w-16 h-16 sm:w-20 sm:h-20 mb-4"
            }`}
          >
            <Globe
              className={`text-indigo-600 transition-all duration-500 ease-out ${
                isConfigured ? "w-5 h-5 sm:w-6 sm:h-6" : "w-8 h-8 sm:w-10 sm:h-10"
              }`}
            />
          </div>

          <div className={`${isConfigured ? "flex-1" : ""}`}>
            {!isConfigured && (
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 tracking-tight mb-3">
                Manage Chatbot Website
              </h2>
            )}
            
            <p className={`text-gray-600 text-sm sm:text-base leading-relaxed ${
              isConfigured 
                ? "font-medium text-gray-700" 
                : "max-w-sm mx-auto"
            }`}>
              {isConfigured 
                ? "Website connected — manage and update below."
                : "Add your website to let your chatbot learn from your content."
              }
            </p>
          </div>
        </div>

        {/* Input Section */}
        <div
          className={`w-full transition-all duration-700 ease-in-out ${
            isConfigured ? "sm:w-[85%] lg:w-[70%]" : "max-w-md"
          }`}
        >
          {loading ? (
            <div className="flex justify-center items-center py-8 text-gray-500">
              <Loader2 className="w-5 h-5 mr-2 animate-spin" /> 
              <span className="text-sm sm:text-base">Loading...</span>
            </div>
          ) : (
            <div className="relative group">
              <input
                type="text"
                placeholder="Enter your website URL (e.g., example.com)"
                value={url}
                onChange={handleChange}
                disabled={isInputDisabled}
                className={`w-full px-4 sm:px-5 py-3 sm:py-3.5 rounded-lg sm:rounded-xl border text-sm sm:text-base text-gray-800 transition-all duration-300 ${
                  error
                    ? "border-red-300 focus:border-red-500 focus:ring-red-100 bg-red-50/30"
                    : isValidUrl
                    ? "border-green-300 focus:border-green-500 focus:ring-green-100 bg-green-50/30"
                    : "border-gray-200 focus:border-indigo-500 focus:ring-indigo-100 bg-white hover:border-gray-300"
                } focus:ring-4 outline-none shadow-sm hover:shadow-md focus:shadow-lg ${
                  isInputDisabled ? "opacity-60 cursor-not-allowed" : ""
                }`}
              />
              
              <div className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                {isValidUrl && !isInputDisabled && (
                  <div className="bg-green-500 rounded-full p-1 animate-in zoom-in duration-300">
                    <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
                  </div>
                )}
                {(isSubmitting || isCrawling) && (
                  <Loader2 className="text-indigo-600 animate-spin w-4 h-4 sm:w-5 sm:h-5" />
                )}
                {error && !isTraining && (
                  <AlertCircle className="text-red-500 w-4 h-4 sm:w-5 sm:h-5 animate-in zoom-in duration-300" />
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="mt-3 animate-in slide-in-from-top-2 duration-300">
              <p className="text-xs sm:text-sm text-red-600 flex items-start gap-2 bg-red-50 p-3 rounded-lg border border-red-100">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> 
                <span>{error}</span>
              </p>
            </div>
          )}
        </div>

        {/* ✅ NEW: Already Trained Status */}
        {isAlreadyTrained && !isTraining && (
          <div className="w-full mt-4 animate-in fade-in duration-300">
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-emerald-900 mb-1">
                    Model Already Trained
                  </h4>
                  <p className="text-xs text-emerald-700 leading-relaxed">
                    Your chatbot has been trained on {embeddedPagesCount} pages. 
                    The embeddings are ready and your chatbot can answer questions. 
                    Proceed to the next step to configure your chatbot.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Training Progress Bar */}
        {isTraining && trainingProgress >= 0 && (
          <div className="w-full mt-4 animate-in fade-in duration-300">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
                <span className="text-sm font-medium text-gray-700">
                  {trainingMessage || "Training in progress..."}
                </span>
              </div>
              <span className="text-sm font-semibold text-emerald-600">
                {Math.round(trainingProgress)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-emerald-500 to-emerald-600 h-2.5 rounded-full transition-all duration-500 ease-out relative overflow-hidden"
                style={{ width: `${trainingProgress}%` }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
              <Loader2 className="w-3 h-3 animate-spin" />
              Processing {crawledPages.length} pages — this may take a few minutes
            </p>
          </div>
        )}

        {/* Crawl Waiting Message */}
        {isWaitingForCrawl && !isTraining && (
          <div className="w-full mt-4 animate-in fade-in duration-300">
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-blue-900 mb-1">
                    Preparing to crawl your website
                  </h4>
                  <p className="text-xs text-blue-700 leading-relaxed">
                    Your crawl job has been queued and will start shortly. 
                    This typically takes 5-15 seconds. Once started, you'll see pages appearing below in real-time.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Website Pages List */}
        {hasCrawledPages && (
          <div className="w-full mt-6 sm:mt-8">
            <WebsitePagesList
              crawledPages={crawledPages}
              categorizedPages={categorizedPages}
              handleDeletePage={handleDeletePage}
              loadingPages={loadingPages}
              crawlStatus={crawlStatus}
            />
          </div>
        )}

        {/* Action Buttons */}
        <div
          className={`w-full sm:w-auto flex flex-col-reverse sm:flex-row gap-3 mt-6 sm:mt-8 transition-all duration-500 ${
            isConfigured ? "sm:justify-start" : "sm:justify-center"
          }`}
        >
          {/* Back Button */}
          <button
            onClick={() => navigate("/chatbots")}
            disabled={isAnyActionDisabled}
            className="w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg sm:rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm hover:shadow"
          >
            Back
          </button>

          {/* Primary Action Button - Train Model or Add Website */}
          {canTrain ? (
            <button
              onClick={handleTrainModel}
              disabled={isTraining}
              className={`w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg sm:rounded-xl font-medium flex items-center justify-center gap-2 transition-all duration-200 shadow-md ${
                isTraining
                  ? "bg-emerald-600/70 text-white cursor-wait"
                  : "bg-gradient-to-r from-emerald-600 to-emerald-700 text-white hover:from-emerald-700 hover:to-emerald-800 active:from-emerald-800 active:to-emerald-900 hover:scale-[1.02] active:scale-[0.98] hover:shadow-lg"
              }`}
            >
              {isTraining ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="hidden sm:inline">Training... {Math.round(trainingProgress)}%</span>
                  <span className="sm:hidden">{Math.round(trainingProgress)}%</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span className="hidden sm:inline">Train Model</span>
                  <span className="sm:hidden">Train</span>
                </>
              )}
            </button>
          ) : !isAlreadyTrained && (
            <button
              onClick={handleSubmit}
              disabled={!isValidUrl || isAnyActionDisabled || isCrawling}
              className={`w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg sm:rounded-xl font-medium flex items-center justify-center gap-2 transition-all duration-200 shadow-md ${
                isValidUrl && !isAnyActionDisabled && !isCrawling
                  ? "bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800 hover:scale-[1.02] active:scale-[0.98] hover:shadow-lg"
                  : "bg-gray-200 text-gray-400 cursor-not-allowed"
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="hidden sm:inline">Starting...</span>
                  <span className="sm:hidden">Starting...</span>
                </>
              ) : isQueued ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="hidden sm:inline">In Queue...</span>
                  <span className="sm:hidden">Queued...</span>
                </>
              ) : isActivelyCrawling ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="hidden sm:inline">Crawling...</span>
                  <span className="sm:hidden">Crawling...</span>
                </>
              ) : websiteData ? (
                <>
                  <span className="hidden sm:inline">Update Website</span>
                  <span className="sm:hidden">Update</span>
                  <span className="ml-1">→</span>
                </>
              ) : (
                <>
                  <span className="hidden sm:inline">Add Website</span>
                  <span className="sm:hidden">Add</span>
                  <span className="ml-1">→</span>
                </>
              )}
            </button>
          )}

          {/* Next/Skip Button */}
          <button
            onClick={handleNextStep}
            disabled={isAnyActionDisabled}
            className="w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg sm:rounded-xl bg-white border-2 border-indigo-600 text-indigo-600 hover:bg-indigo-50 active:bg-indigo-100 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm hover:shadow flex items-center justify-center gap-2"
          >
            <span>{websiteData ? "Next" : "Skip"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes shimmer {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }
        
        .animate-shimmer {
          animation: shimmer 2s infinite;
        }
      `}</style>
    </div>
  );
}
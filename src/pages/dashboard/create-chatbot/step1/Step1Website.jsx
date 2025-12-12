// src/pages/dashboard/create-chatbot/step1/Step1Website.jsx

import React, { useEffect, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useChatbotErrorHandler } from "../../../../hooks/useChatbotErrorHandler";
import useWebsiteData from "./hooks/useWebsiteData";
import useCrawlPolling from "./hooks/useCrawlPolling";
import useTrainingJob from "./hooks/useTrainingJob";
import useWebsiteForm from "./hooks/useWebsiteForm";
import WebsiteHeader from "./components/WebsiteHeader";
import WebsiteInput from "./components/WebsiteInput";
import CrawlStatusCard from "./components/CrawlStatusCard";
import AlreadyTrainedCard from "./components/AlreadyTrainedCard";
import TrainingProgress from "./components/TrainingProgress";
import ActionButtons from "./components/ActionButtons";
import WebsitePagesList from "../../../../components/pages/dashboard/chatbot/WebsitePagesList";

export default function Step1Website({ onNext }) {
  const navigate = useNavigate();
  const { chatbotId } = useParams();
  const { handleError } = useChatbotErrorHandler();

  // ✅ handleError is now stable from the hook, no need to memoize

  // Initialize crawl polling hook first
  const {
    crawledPages,
    categorizedPages,
    pageStats,
    crawlStatus: pollCrawlStatus,
    loadingPages,
    isPollingActive,
    pollOnce,
    startPolling,
    stopPolling,
    setCrawledPages,
    setCategorizedPages,
    setCrawlStatus: setPollCrawlStatus,
  } = useCrawlPolling(chatbotId, false);

  // ✅ Memoize callback for when crawl is in progress
  const handleCrawlInProgress = useCallback(() => {
    console.log("🔄 Crawl in progress callback triggered");
    if (!isPollingActive) {
      startPolling();
    }
  }, [isPollingActive, startPolling]);

  // ✅ Initialize website data hook with stable callbacks
  const {
    websiteData,
    loading,
    crawlStatus: initialCrawlStatus,
    hasEmbeddings,
    embeddedPagesCount,
    activeJobId, // ✅ Get active job ID if exists
    fetchWebsiteData,
    setHasEmbeddings,
    setCrawlStatus: setWebsiteCrawlStatus,
  } = useWebsiteData(chatbotId, handleCrawlInProgress, handleError);

  // Unified crawl status (prefer poll status when polling is active)
  const crawlStatus = pollCrawlStatus || initialCrawlStatus;

  // Training job hook
  const {
    startTraining,
    isTraining,
    progress: trainingProgress,
    message: trainingMessage,
    lastError: trainingError,
    checkExistingJob, // ✅ New function to check for existing jobs
  } = useTrainingJob(chatbotId, async (status) => {
    console.log("✅ Training completed successfully");
    setHasEmbeddings(true);
    await fetchWebsiteData();
    if (onNext) {
      setTimeout(() => onNext(), 1500);
    }
  });

  // ✅ Memoize callback after website submission
  const handleWebsiteSubmitted = useCallback(async () => {
    console.log("🌐 Website submitted, refreshing data and starting polling");
    await fetchWebsiteData();
    startPolling();
    setCrawledPages([]);
    setCategorizedPages({});
    setPollCrawlStatus("pending");
    setWebsiteCrawlStatus("pending");
  }, [
    fetchWebsiteData,
    startPolling,
    setCrawledPages,
    setCategorizedPages,
    setPollCrawlStatus,
    setWebsiteCrawlStatus,
  ]);

  // Website form hook
  const {
    url,
    setUrl,
    error,
    setError,
    isValidUrl,
    isSubmitting,
    handleChange,
    handleSubmit,
  } = useWebsiteForm(chatbotId, websiteData, handleWebsiteSubmitted);

  // Delete page handler
  const handleDeletePage = useCallback(async (pageId, pageUrl) => {
    if (!window.confirm(`Delete this page?\n\n${pageUrl}`)) return;
    
    try {
      const { deleteCrawledPage } = await import("../../../../api/chatbotAPI");
      await deleteCrawledPage(pageId);
      
      setCrawledPages((prev) => prev.filter((p) => p.id !== pageId));
      console.log(`✅ Deleted page: ${pageId}`);
    } catch (err) {
      console.error("❌ Failed to delete page:", err);
      
      // Check if it's a 404 error
      if (!handleError(err)) {
        setError("Failed to delete page. Please try again.");
      }
    }
  }, [setCrawledPages, handleError, setError]);

  // Next/Skip handler
  const handleNextStep = useCallback(() => {
    console.log("➡️ Moving to next step");
    if (onNext) {
      onNext();
    } else {
      // Fallback navigation if onNext not provided
      navigate(`/chatbots/${chatbotId}/customize`);
    }
  }, [onNext, navigate, chatbotId]);

  // Computed states for UI
  const isConfigured = !!websiteData || isSubmitting;
  const isQueued = crawlStatus === "pending" && crawledPages.length === 0;
  const isActivelyCrawling = ["processing", "in_progress"].includes(crawlStatus);
  const isCrawling = isQueued || isActivelyCrawling;
  const isWaitingForCrawl = isCrawling && crawledPages.length === 0 && websiteData;
  const isCrawlCompleted = crawlStatus === "completed";
  const hasCrawledPages = crawledPages && crawledPages.length > 0;
  const canTrain = isCrawlCompleted && hasCrawledPages && !isTraining && !hasEmbeddings;
  const isAlreadyTrained = hasEmbeddings && isCrawlCompleted;
  const isInputDisabled = isSubmitting || isTraining || (websiteData && isCrawling);
  const isAnyActionDisabled = isSubmitting || isTraining;
  const shouldShowPages = (isCrawlCompleted || isActivelyCrawling) && hasCrawledPages && !hasEmbeddings;
  const canEditPages = !isTraining && !hasEmbeddings; // ✅ Disable editing during training or after completion

  // Set training error to main error state if exists
  useEffect(() => {
    if (trainingError) {
      setError(trainingError);
    }
  }, [trainingError, setError]);

  // ✅ Track if we've checked for training on initial load
  const hasCheckedTrainingRef = useRef(false);
  
  // ✅ Check for existing training job when data first loads
  useEffect(() => {
    if (websiteData && !loading && !hasCheckedTrainingRef.current) {
      hasCheckedTrainingRef.current = true;
      
      console.log("🔍 Checking for existing training jobs on mount...", {
        activeJobId,
        hasEmbeddings,
        crawlStatus,
        chatbotId
      });
      
      // Priority 1: Check for active job ID from backend
      if (activeJobId && !hasEmbeddings) {
        console.log("🔄 Found active job ID from backend:", activeJobId);
        checkExistingJob(activeJobId);
        return;
      }
      
      // Priority 2: Check sessionStorage for stored job ID
      const storedJobId = sessionStorage.getItem(`training_job_${chatbotId}`);
      console.log("📦 SessionStorage job ID:", storedJobId);
      
      if (storedJobId && !hasEmbeddings) {
        console.log("🔄 Found stored job ID in sessionStorage:", storedJobId);
        checkExistingJob(storedJobId);
        return;
      }
      
      console.log("ℹ️ No existing training job found");
    }
  }, [websiteData, loading, activeJobId, hasEmbeddings, crawlStatus, chatbotId, checkExistingJob]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (isPollingActive) {
        console.log("🛑 Stopping polling on unmount");
        stopPolling();
      }
    };
  }, [isPollingActive, stopPolling]);

  // Debug logging - Enhanced
  useEffect(() => {
    const storedJobId = sessionStorage.getItem(`training_job_${chatbotId}`);
    console.log("📊 Step1Website State:", {
      chatbotId,
      websiteData: !!websiteData,
      loading,
      crawlStatus,
      hasCrawledPages,
      isPollingActive,
      isTraining,
      hasEmbeddings,
      activeJobId,
      storedJobId,
      hasCheckedTraining: hasCheckedTrainingRef.current
    });
  }, [chatbotId, websiteData, loading, crawlStatus, hasCrawledPages, isPollingActive, isTraining, hasEmbeddings, activeJobId]);

  return (
    <div className="w-full">
      <div
        className={`w-full max-w-7xl mx-auto px-4 py-8 transition-all duration-700 ease-out ${
          isConfigured ? "flex flex-col items-start" : "flex flex-col items-center"
        }`}
      >
        {/* Header */}
        <WebsiteHeader isConfigured={isConfigured} />

        {/* Input Section */}
        <div
          className={`w-full transition-all duration-700 ease-in-out ${
            isConfigured ? "sm:w-[85%] lg:w-[70%]" : "max-w-md"
          }`}
        >
          <WebsiteInput
            url={url}
            setUrl={setUrl}
            onChange={handleChange}
            isValidUrl={isValidUrl}
            loading={loading}
            error={error}
            disabled={isInputDisabled}
          />
        </div>

        {/* Already Trained Card */}
        {isAlreadyTrained && !isTraining && (
          <div className="w-full mt-4 animate-in fade-in duration-300">
            <AlreadyTrainedCard embeddedPagesCount={embeddedPagesCount} />
          </div>
        )}

        {/* Training Progress */}
        {isTraining && trainingProgress >= 0 && (
          <div className="w-full mt-4 space-y-3">
            <TrainingProgress
              progress={trainingProgress}
              message={trainingMessage}
              pagesCount={crawledPages.length}
            />
            {/* ✅ Info card during training */}
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 flex items-start gap-2 animate-in fade-in duration-300">
              <div className="flex-shrink-0 mt-0.5">
                <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <p className="text-xs text-blue-700 leading-relaxed">
                Pages are locked during training. You can proceed to the next step once training completes.
              </p>
            </div>
          </div>
        )}

        {/* Crawl Waiting Message */}
        {isWaitingForCrawl && !isTraining && (
          <div className="w-full mt-4 animate-in fade-in duration-300">
            <CrawlStatusCard status={crawlStatus} />
          </div>
        )}

        {/* Website Pages List */}
        {shouldShowPages && (
          <div className="w-full mt-6 sm:mt-8">
            <WebsitePagesList
              crawledPages={crawledPages}
              categorizedPages={categorizedPages}
              handleDeletePage={handleDeletePage}
              loadingPages={loadingPages}
              crawlStatus={crawlStatus}
              disabled={!canEditPages} // ✅ Pass disabled state
            />
          </div>
        )}

        {/* Action Buttons */}
        <div
          className={`w-full sm:w-auto flex flex-col-reverse sm:flex-row gap-3 mt-6 sm:mt-8 transition-all duration-500 ${
            isConfigured ? "sm:justify-start" : "sm:justify-center"
          }`}
        >
          <ActionButtons
            websiteData={websiteData}
            isAnyActionDisabled={isAnyActionDisabled}
            isSubmitting={isSubmitting}
            isCrawling={isCrawling}
            canTrain={canTrain}
            isTraining={isTraining}
            trainingProgress={trainingProgress}
            onTrain={startTraining}
            onSubmit={handleSubmit}
            onNext={handleNextStep}
          />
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
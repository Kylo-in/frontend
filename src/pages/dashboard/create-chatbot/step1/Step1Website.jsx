// src/pages/dashboard/create-chatbot/step1/Step1Website.jsx

import React from "react";
import { useNavigate, useParams } from "react-router-dom";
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

  // Custom hooks for data management
  // ✅ Initialize crawl polling hook first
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

  // ✅ Initialize website data hook with callback
  const {
    websiteData,
    loading,
    crawlStatus: initialCrawlStatus,
    hasEmbeddings,
    embeddedPagesCount,
    fetchWebsiteData,
    setHasEmbeddings,
    setCrawlStatus: setWebsiteCrawlStatus,
  } = useWebsiteData(chatbotId, () => {
    // ✅ This callback runs when crawl is detected as in-progress
    // It triggers polling and loads pages (handles page refresh case)
    console.log("🔄 Crawl in progress callback triggered");
    if (!isPollingActive) {
      startPolling();
    }
  });

  // Unified crawl status (prefer poll status when polling is active)
  const crawlStatus = pollCrawlStatus || initialCrawlStatus;

  const {
    startTraining,
    isTraining,
    progress: trainingProgress,
    message: trainingMessage,
    lastError: trainingError,
  } = useTrainingJob(chatbotId, async (status) => {
    setHasEmbeddings(true);
    await fetchWebsiteData();
    if (onNext) {
      setTimeout(() => onNext(), 1500);
    }
  });

  const {
    url,
    setUrl,
    error,
    setError,
    isValidUrl,
    isSubmitting,
    handleChange,
    handleSubmit,
  } = useWebsiteForm(chatbotId, websiteData, async () => {
    await fetchWebsiteData();
    startPolling();
    setCrawledPages([]);
    setCategorizedPages({});
    setPollCrawlStatus("pending");
    setWebsiteCrawlStatus("pending");
  });

  // Delete page handler
  const handleDeletePage = async (pageId, pageUrl) => {
    if (!window.confirm(`Delete this page?\n\n${pageUrl}`)) return;
    try {
      const { deleteCrawledPage } = await import("../../../../api/chatbotAPI");
      await deleteCrawledPage(pageId);
      
      setCrawledPages((prev) => {
        const updated = prev.filter((p) => p.id !== pageId);
        return updated;
      });
    } catch (err) {
      console.error("❌ Failed to delete page:", err);
      setError("Failed to delete page. Please try again.");
    }
  };

  // Next/Skip handler
  const handleNextStep = () => {
    if (onNext) onNext();
  };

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


  // Set training error to main error state if exists
  React.useEffect(() => {
    if (trainingError) setError(trainingError);
  }, [trainingError, setError]);

  return (
    <div className="w-full">
      <div
        className={`w-full max-w-5xl mx-auto px-4 py-8 transition-all duration-700 ease-out ${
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
          <div className="w-full mt-4 animate-in fade-in duration-300">
            <TrainingProgress
              progress={trainingProgress}
              message={trainingMessage}
              pagesCount={crawledPages.length}
            />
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
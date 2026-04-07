// ==========================================================
// File: src/pages/dashboard/create-chatbot/step1/Step1Website.jsx
// Design system: Kylo UI v1.0
// ==========================================================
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
import { tokens } from "../../../../tokens";

export default function Step1Website({ onNext }) {
  const navigate   = useNavigate();
  const { chatbotId } = useParams();
  const { handleError } = useChatbotErrorHandler();

  // ----------------------------
  // Hooks
  // ----------------------------
  const {
    crawledPages, categorizedPages, pageStats,
    crawlStatus: pollCrawlStatus,
    loadingPages, isPollingActive,
    pollOnce, startPolling, stopPolling,
    setCrawledPages, setCategorizedPages,
    setCrawlStatus: setPollCrawlStatus,
  } = useCrawlPolling(chatbotId, false);

  const handleCrawlInProgress = useCallback(() => {
    if (!isPollingActive) startPolling();
  }, [isPollingActive, startPolling]);

  const {
    websiteData, loading, crawlStatus: initialCrawlStatus,
    hasEmbeddings, embeddedPagesCount, activeJobId,
    fetchWebsiteData, setHasEmbeddings,
    setCrawlStatus: setWebsiteCrawlStatus,
  } = useWebsiteData(chatbotId, handleCrawlInProgress, handleError);

  const crawlStatus = pollCrawlStatus || initialCrawlStatus;

  const {
    startTraining, isTraining,
    progress: trainingProgress,
    message: trainingMessage,
    lastError: trainingError,
    checkExistingJob,
  } = useTrainingJob(chatbotId, async () => {
    setHasEmbeddings(true);
    await fetchWebsiteData();
    if (onNext) setTimeout(() => onNext(), 1500);
  });

  const handleWebsiteSubmitted = useCallback(async () => {
    await fetchWebsiteData();
    startPolling();
    setCrawledPages([]);
    setCategorizedPages({});
    setPollCrawlStatus("pending");
    setWebsiteCrawlStatus("pending");
  }, [fetchWebsiteData, startPolling, setCrawledPages, setCategorizedPages, setPollCrawlStatus, setWebsiteCrawlStatus]);

  const { url, setUrl, error, setError, isValidUrl, isSubmitting, handleChange, handleSubmit } =
    useWebsiteForm(chatbotId, websiteData, handleWebsiteSubmitted);

  const handleDeletePage = useCallback(async (pageId, pageUrl) => {
    if (!window.confirm(`Delete this page?\n\n${pageUrl}`)) return;
    try {
      const { deleteCrawledPage } = await import("../../../../api/chatbotAPI");
      await deleteCrawledPage(pageId);
      setCrawledPages((prev) => prev.filter((p) => p.id !== pageId));
    } catch (err) {
      if (!handleError(err)) setError("Failed to delete page. Please try again.");
    }
  }, [setCrawledPages, handleError, setError]);

  const handleNextStep = useCallback(() => {
    if (onNext) onNext();
    else navigate(`/chatbots/${chatbotId}/customize`);
  }, [onNext, navigate, chatbotId]);

  // ----------------------------
  // Computed UI States
  // ----------------------------
  const isConfigured        = !!websiteData || isSubmitting;
  const isQueued            = crawlStatus === "pending" && crawledPages.length === 0;
  const isActivelyCrawling  = ["processing", "in_progress"].includes(crawlStatus);
  const isCrawling          = isQueued || isActivelyCrawling;
  const isWaitingForCrawl   = isCrawling && crawledPages.length === 0 && websiteData;
  const isCrawlCompleted    = crawlStatus === "completed";
  const hasCrawledPages     = crawledPages && crawledPages.length > 0;
  const canTrain            = isCrawlCompleted && hasCrawledPages && !isTraining && !hasEmbeddings;
  const isAlreadyTrained    = hasEmbeddings && isCrawlCompleted;
  const isInputDisabled     = isSubmitting || isTraining || (websiteData && isCrawling);
  const isAnyActionDisabled = isSubmitting || isTraining;
  const shouldShowPages     = (isCrawlCompleted || isActivelyCrawling) && hasCrawledPages && !hasEmbeddings;
  const canEditPages        = !isTraining && !hasEmbeddings;

  // Sync training error → main error state
  useEffect(() => {
    if (trainingError) setError(trainingError);
  }, [trainingError, setError]);

  // Check for existing training jobs on mount
  const hasCheckedTrainingRef = useRef(false);
  useEffect(() => {
    if (websiteData && !loading && !hasCheckedTrainingRef.current) {
      hasCheckedTrainingRef.current = true;
      if (activeJobId && !hasEmbeddings) { checkExistingJob(activeJobId); return; }
      const storedJobId = sessionStorage.getItem(`training_job_${chatbotId}`);
      if (storedJobId && !hasEmbeddings) { checkExistingJob(storedJobId); return; }
    }
  }, [websiteData, loading, activeJobId, hasEmbeddings, chatbotId, checkExistingJob]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => { if (isPollingActive) stopPolling(); };
  }, [isPollingActive, stopPolling]);

  // ----------------------------
  // Training info banner — inline style with primary-50 info colours
  // ----------------------------
  const TrainingInfoBanner = () => (
    <div style={{
      backgroundColor: tokens.primary[50],
      border: `1px solid ${tokens.primary[200]}`,
      borderRadius: 8,
      padding: "12px 12px",
      display: "flex",
      alignItems: "flex-start",
      gap: 8,
      marginTop: 12,
    }}>
      {/* Info icon */}
      <svg
        style={{ flexShrink: 0, marginTop: 1 }}
        width={16} height={16}
        viewBox="0 0 20 20"
        fill={tokens.primary[500]}
      >
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
      </svg>
      {/* Body Small */}
      <p style={{
        fontSize: "0.75rem",
        color: tokens.primary[700],
        margin: 0,
        lineHeight: 1.6,
      }}>
        Pages are locked during training. You can proceed to the next step once training completes.
      </p>
    </div>
  );

  // ----------------------------
  // Render
  // ----------------------------
  return (
    <div style={{ width: "100%" }}>
      <style>{`
        @keyframes shimmer {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>

      <div style={{
        width: "100%",
        maxWidth: 1440,
        margin: "0 auto",
        padding: "32px 40px",
        display: "flex",
        flexDirection: "column",
        alignItems: isConfigured ? "flex-start" : "center",
        transition: "all 700ms ease-out",
      }}>
        {/* Header */}
        <WebsiteHeader isConfigured={isConfigured} />

        {/* Input Section */}
        <div style={{
          width: "100%",
          maxWidth: isConfigured ? "70%" : 448,
          transition: "max-width 700ms ease-in-out",
        }}>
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

        {/* Already Trained */}
        {isAlreadyTrained && !isTraining && (
          <div style={{ width: "100%", maxWidth: "70%" }}>
            <AlreadyTrainedCard embeddedPagesCount={embeddedPagesCount} />
          </div>
        )}

        {/* Training Progress */}
        {isTraining && trainingProgress >= 0 && (
          <div style={{ width: "100%", maxWidth: "70%", display: "flex", flexDirection: "column", gap: 12, marginTop: 16 }}>
            <TrainingProgress
              progress={trainingProgress}
              message={trainingMessage}
              pagesCount={crawledPages.length}
            />
            <TrainingInfoBanner />
          </div>
        )}

        {/* Waiting for crawl */}
        {isWaitingForCrawl && !isTraining && (
          <div style={{ width: "100%", maxWidth: "70%" }}>
            <CrawlStatusCard status={crawlStatus} />
          </div>
        )}

        {/* Pages list */}
        {shouldShowPages && (
          <div style={{ width: "100%", marginTop: 32 }}>
            <WebsitePagesList
              crawledPages={crawledPages}
              categorizedPages={categorizedPages}
              handleDeletePage={handleDeletePage}
              loadingPages={loadingPages}
              crawlStatus={crawlStatus}
              disabled={!canEditPages}
            />
          </div>
        )}

        {/* Action Buttons */}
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
  );
}
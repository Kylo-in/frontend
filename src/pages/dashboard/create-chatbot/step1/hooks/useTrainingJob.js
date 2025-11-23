// src/pages/dashboard/create-chatbot/step1/hooks/useTrainingJob.js

import { useEffect, useRef, useState } from "react";
import { trainChatbotModel, getTrainingStatus } from "../../../../../api/chatbotAPI";

/**
 * Manages training job submission + internal polling. Returns:
 * - startTraining(), isTraining, progress, message, lastError, cancel()
 */
export default function useTrainingJob(chatbotId, onComplete = () => {}) {
  const [isTraining, setIsTraining] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [lastError, setLastError] = useState(null);
  const jobRef = useRef(null);
  const pollRef = useRef(null);

  const startTraining = async () => {
    if (isTraining) return;
    setIsTraining(true);
    setProgress(0);
    setMessage("Initializing training...");
    setLastError(null);

    try {
      const response = await trainChatbotModel(chatbotId);
      jobRef.current = response.job_id;
      setMessage("Processing pages...");
      // start polling
      pollRef.current = setInterval(async () => {
        try {
          const status = await getTrainingStatus(jobRef.current);
          const p = Math.min(status.progress_percentage || 0, 100);
          setProgress(p);
          if (status.status === "completed") {
            clearInterval(pollRef.current);
            setProgress(100);
            setMessage("Training completed!");
            setIsTraining(false);
            onComplete(status);
          } else if (["failed", "cancelled"].includes(status.status)) {
            clearInterval(pollRef.current);
            setLastError(status.error_message || `${status.status} during training`);
            setMessage("");
            setIsTraining(false);
          } else {
            // update message heuristics:
            if (p < 25) setMessage("Analyzing content structure...");
            else if (p < 50) setMessage("Generating embeddings...");
            else if (p < 75) setMessage("Processing vectors...");
            else if (p < 95) setMessage("Finalizing training...");
            else setMessage("Almost done...");
          }
        } catch (err) {
          console.error("useTrainingJob poll error", err);
          // if 404 or unrecoverable, stop
          if (err?.response?.status === 404) {
            clearInterval(pollRef.current);
            setLastError("Training job not found.");
            setIsTraining(false);
          }
        }
      }, 3000);
    } catch (err) {
      console.error("useTrainingJob startTraining error", err);
      setLastError(err.response?.data?.detail || err.message || "Failed to start training");
      setIsTraining(false);
      setMessage("");
    }
  };

  const cancel = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
    setIsTraining(false);
    setMessage("");
  };

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  return {
    startTraining,
    isTraining,
    progress,
    message,
    lastError,
    cancel,
  };
}

// src/pages/dashboard/create-chatbot/step1/hooks/useTrainingJob.js

import { useEffect, useRef, useState, useCallback } from "react";
import { 
  trainChatbotModel, 
  getTrainingStatus,
  getKnowledgeSourceJobs 
} from "../../../../../api/chatbotAPI";

/**
 * Manages training job submission + internal polling. Returns:
 * - startTraining(), isTraining, progress, message, lastError, cancel(), checkExistingJob()
 * 
 * ✅ UPDATED: Now checks for existing training jobs on mount to resume progress
 */
export default function useTrainingJob(chatbotId, onComplete = () => {}) {
  const [isTraining, setIsTraining] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [lastError, setLastError] = useState(null);
  const jobRef = useRef(null);
  const pollRef = useRef(null);

  // ✅ Update progress message based on percentage
  const updateProgressMessage = useCallback((p) => {
    if (p < 25) setMessage("Analyzing content structure...");
    else if (p < 50) setMessage("Generating embeddings...");
    else if (p < 75) setMessage("Processing vectors...");
    else if (p < 95) setMessage("Finalizing training...");
    else setMessage("Almost done...");
  }, []);

  // ✅ Start polling a job
  const startPolling = useCallback((jobId) => {
    if (pollRef.current) {
      console.log("⚠️ Polling already active");
      return;
    }

    console.log("🔄 Starting training job polling for:", jobId);
    jobRef.current = jobId;
    setIsTraining(true);

    pollRef.current = setInterval(async () => {
      try {
        const status = await getTrainingStatus(jobId);
        
        // ✅ Handle queued status
        if (status.status === "queued") {
          setProgress(0);
          setMessage("Job queued - training will start shortly...");
          // Keep polling, don't stop
        }
        // Handle processing status
        else if (status.status === "processing") {
          const p = Math.min(status.progress_percentage || 0, 100);
          setProgress(p);
          updateProgressMessage(p);
        }
        // Handle completed status
        else if (status.status === "completed") {
          console.log("✅ Training completed!");
          clearInterval(pollRef.current);
          pollRef.current = null;
          setProgress(100);
          setMessage("Training completed!");
          setIsTraining(false);
          // Clear stored job ID
          sessionStorage.removeItem(`training_job_${chatbotId}`);
          onComplete(status);
        } 
        // Handle failed/cancelled status
        else if (["failed", "cancelled"].includes(status.status)) {
          console.log("❌ Training failed or cancelled");
          clearInterval(pollRef.current);
          pollRef.current = null;
          setLastError(status.error_message || `Training ${status.status}`);
          setMessage("");
          setIsTraining(false);
          // Clear stored job ID
          sessionStorage.removeItem(`training_job_${chatbotId}`);
        }
      } catch (err) {
        console.error("❌ Training poll error:", err);
        
        // If 404, job doesn't exist anymore
        if (err?.response?.status === 404) {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setLastError("Training job not found.");
          setIsTraining(false);
          sessionStorage.removeItem(`training_job_${chatbotId}`);
        }
      }
    }, 3000);
  }, [onComplete, updateProgressMessage, chatbotId]);

  // ✅ Check for existing training jobs (resume on page refresh)
  const checkExistingJob = useCallback(async (jobId) => {
    // If no job ID provided, check sessionStorage
    const jobToCheck = jobId || sessionStorage.getItem(`training_job_${chatbotId}`);
    
    if (!jobToCheck) {
      console.log("⚠️ No job ID to check");
      return;
    }
    
    if (isTraining) {
      console.log("⚠️ Training already active, skipping check");
      return;
    }

    console.log("🔍 Checking job status for:", jobToCheck);

    try {
      const status = await getTrainingStatus(jobToCheck);
      console.log("📊 Job status response:", status);
      
      // ✅ Handle queued status (job created but not started yet)
      if (status.status === "queued") {
        console.log("⏳ Job is queued, showing waiting message...");
        setIsTraining(true);
        setProgress(0);
        setMessage("Job queued - training will start shortly...");
        // Start polling even for queued jobs
        startPolling(jobToCheck);
      }
      // If job is processing, resume polling with progress
      else if (status.status === "processing") {
        console.log("🔄 Job is processing, resuming polling...");
        const p = Math.min(status.progress_percentage || 0, 100);
        setProgress(p);
        setIsTraining(true);
        updateProgressMessage(p);
        startPolling(jobToCheck);
      } 
      // Job completed
      else if (status.status === "completed") {
        console.log("✅ Job already completed");
        setProgress(100);
        setMessage("Training completed!");
        sessionStorage.removeItem(`training_job_${chatbotId}`);
      } 
      // Job failed or cancelled
      else if (["failed", "cancelled"].includes(status.status)) {
        console.log("❌ Job failed or cancelled");
        setLastError(status.error_message || `Training ${status.status}`);
        sessionStorage.removeItem(`training_job_${chatbotId}`);
      } 
      // Unknown status
      else {
        console.log("ℹ️ Unknown job status:", status.status);
      }
    } catch (err) {
      console.error("❌ Failed to check existing job:", err);
      
      // If 404, job doesn't exist - remove from storage
      if (err?.response?.status === 404) {
        console.log("ℹ️ Job not found (404), removing from storage");
        sessionStorage.removeItem(`training_job_${chatbotId}`);
      }
    }
  }, [isTraining, startPolling, updateProgressMessage, chatbotId]);

  // ✅ Start new training job
  const startTraining = async () => {
    if (isTraining) {
      console.log("⚠️ Training already in progress");
      return;
    }

    setIsTraining(true);
    setProgress(0);
    setMessage("Initializing training...");
    setLastError(null);

    try {
      console.log("🚀 Starting new training job...");
      const response = await trainChatbotModel(chatbotId);
      
      // ✅ Handle queued status (job created but not started)
      if (response.status === "queued" && response.job_id) {
        console.log("⏳ Job queued, waiting to start...");
        setProgress(0);
        setMessage("Job queued - training will start shortly...");
        sessionStorage.setItem(`training_job_${chatbotId}`, response.job_id);
        startPolling(response.job_id);
      }
      // ✅ Handle "already in progress" response
      else if (response.status === "processing" && response.job_id) {
        console.log("🔄 Training already in progress, resuming...");
        setProgress(response.progress || 0);
        updateProgressMessage(response.progress || 0);
        sessionStorage.setItem(`training_job_${chatbotId}`, response.job_id);
        startPolling(response.job_id);
      } 
      // Normal new job start
      else if (response.job_id) {
        setMessage("Processing pages...");
        sessionStorage.setItem(`training_job_${chatbotId}`, response.job_id);
        startPolling(response.job_id);
      } 
      else {
        throw new Error("No job ID returned from training API");
      }
    } catch (err) {
      console.error("❌ Failed to start training:", err);
      
      // ✅ Check if error response contains job info (training already in progress)
      const errorData = err.response?.data;
      if (errorData?.job_id) {
        console.log("🔄 Caught job info in error, resuming:", errorData);
        
        // Handle queued job in error response
        if (errorData.status === "queued") {
          setProgress(0);
          setMessage("Job queued - training will start shortly...");
          setLastError(null);
          sessionStorage.setItem(`training_job_${chatbotId}`, errorData.job_id);
          startPolling(errorData.job_id);
        }
        // Handle processing job in error response
        else if (errorData.status === "processing") {
          setProgress(errorData.progress || 0);
          updateProgressMessage(errorData.progress || 0);
          setLastError(null);
          sessionStorage.setItem(`training_job_${chatbotId}`, errorData.job_id);
          startPolling(errorData.job_id);
        }
      } else {
        setLastError(err.response?.data?.detail || err.message || "Failed to start training");
        setIsTraining(false);
        setMessage("");
      }
    }
  };

  // ✅ Cancel training
  const cancel = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setIsTraining(false);
    setMessage("");
    jobRef.current = null;
  }, []);

  // ✅ Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) {
        console.log("🧹 Cleaning up training polling on unmount");
        clearInterval(pollRef.current);
      }
    };
  }, []);

  return {
    startTraining,
    isTraining,
    progress,
    message,
    lastError,
    cancel,
    checkExistingJob,
  };
}
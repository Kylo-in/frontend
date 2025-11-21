// src/pages/dashboard/create-chatbot/Step2Documents.jsx

import React, { useState } from "react";
import { FileUp, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Step2Documents() {
  const navigate = useNavigate();
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const handleUpload = (e) => {
    const files = Array.from(e.target.files);
    setUploadedFiles(files);
  };

  const handleContinue = () => {
    if (uploadedFiles.length === 0) {
      alert("Please upload at least one document before continuing.");
      return;
    }
    navigate("/create-chatbot/customize");
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-100 mb-3">
          <FileUp className="w-7 h-7 text-indigo-600" />
        </div>
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">
          Upload Documents
        </h1>
        <p className="text-gray-600 max-w-md mx-auto text-sm">
          Upload PDFs, Word docs, or text files that contain knowledge your
          chatbot should learn from.
        </p>
      </div>

      <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl py-12 mb-8 bg-white hover:bg-gray-50 transition-all">
        <Upload className="w-8 h-8 text-indigo-500 mb-3" />
        <p className="text-sm text-gray-600 mb-2">
          Drag & drop files here, or click to upload
        </p>

        <input
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.txt"
          id="fileUpload"
          onChange={handleUpload}
          className="hidden"
        />
        <label
          htmlFor="fileUpload"
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium cursor-pointer hover:bg-indigo-700 transition-all"
        >
          Browse Files
        </label>

        {uploadedFiles.length > 0 && (
          <div className="mt-4 text-sm text-gray-700">
            {uploadedFiles.map((file, idx) => (
              <p key={idx} className="text-xs mt-1">
                📄 {file.name}
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-center gap-4">
        <button
          onClick={() => navigate("/create-chatbot/website")}
          className="px-8 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-medium hover:bg-gray-50 hover:border-gray-400 transition-all"
        >
          Back
        </button>
        <button
          onClick={handleContinue}
          className={`px-10 py-3 rounded-xl font-medium transition-all ${
            uploadedFiles.length === 0
              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
              : "bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-[1.02]"
          }`}
          disabled={uploadedFiles.length === 0}
        >
          Continue →
        </button>
      </div>
    </div>
  );
}

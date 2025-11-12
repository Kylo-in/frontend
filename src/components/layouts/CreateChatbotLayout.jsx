import React, { useState } from "react";
import { Globe, Upload, Sparkles, Check, Bot, Pencil } from "lucide-react";
import Step1Website from "../../pages/dashboard/chatbot/Step1Website";
import Step2Documents from "../../pages/dashboard/chatbot/Step2Documents";
import Step3Customize from "../../pages/dashboard/chatbot/Step3Customize";

export default function CreateChatbotLayout() {
  const [activeStep, setActiveStep] = useState(1);
  const [chatbotName, setChatbotName] = useState("Customer Support Bot");
  const [isEditingName, setIsEditingName] = useState(false);

  const steps = [
    { id: 1, name: "Set up", icon: Globe, component: Step1Website },
    { id: 2, name: "Train", icon: Upload, component: Step2Documents },
    { id: 3, name: "Customize", icon: Sparkles, component: Step3Customize },
  ];

  const handleNameChange = (e) => setChatbotName(e.target.value);
  const handleNameBlur = () => {
    setIsEditingName(false);
    if (!chatbotName.trim()) setChatbotName("Customer Support Bot");
  };

  const CurrentStepComponent = steps.find((s) => s.id === activeStep)?.component;

  return (
    <div className="min-h-screen bg-[#f9fafb]">
      <div className="max-w-7xl mx-auto">
        {/* Chatbot Header */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-5">
          {/* Left: Bot Info */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl flex items-center justify-center bg-indigo-600 shadow-md">
              <Bot className="w-7 h-7 text-white" strokeWidth={2} />
            </div>
            <div>
              {isEditingName ? (
                <input
                  type="text"
                  value={chatbotName}
                  onChange={handleNameChange}
                  onBlur={handleNameBlur}
                  onKeyDown={(e) => e.key === "Enter" && handleNameBlur()}
                  autoFocus
                  className="text-xl font-semibold text-gray-900 border-b-2 border-indigo-500 focus:outline-none bg-transparent px-1 -ml-1"
                />
              ) : (
                <div className="flex items-center gap-2 group">
                  <h2 className="text-xl font-semibold text-gray-900 tracking-tight">
                    {chatbotName}
                  </h2>
                  <button
                    onClick={() => setIsEditingName(true)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1.5 rounded-md hover:bg-gray-100"
                    aria-label="Edit chatbot name"
                  >
                    <Pencil size={15} className="text-gray-400" />
                  </button>
                </div>
              )}
              <p className="text-sm text-gray-500 mt-1 font-medium">
                Setup in progress
              </p>
            </div>
          </div>

          {/* Right: Steps */}
          <div className="flex items-center bg-gray-50 rounded-full border border-gray-200 px-1.5 py-1.5 shadow-inner">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = activeStep === step.id;
              const isCompleted = activeStep > step.id;

              return (
                <React.Fragment key={step.id}>
                  <button
                    onClick={() => setActiveStep(step.id)}
                    className={`flex items-center gap-2.5 px-5 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-md scale-105"
                        : isCompleted
                        ? "text-gray-800 hover:bg-gray-100"
                        : "text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 flex items-center justify-center rounded-full transition-all duration-300 ${
                        isCompleted
                          ? "bg-emerald-500 text-white"
                          : isActive
                          ? "bg-white/30 text-white"
                          : "bg-gray-200 text-gray-500"
                      }`}
                    >
                      {isCompleted ? (
                        <Check size={13} strokeWidth={3} />
                      ) : (
                        <Icon size={13} strokeWidth={2.5} />
                      )}
                    </div>
                    <span className="whitespace-nowrap">{step.name}</span>
                  </button>
                  {index < steps.length - 1 && (
                    <div
                      className={`w-4 h-0.5 mx-1 rounded-full transition-colors duration-300 ${
                        isCompleted ? "bg-emerald-400" : "bg-gray-300"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Step Content */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-8">
          {CurrentStepComponent && <CurrentStepComponent />}
        </div>
      </div>
    </div>
  );
}

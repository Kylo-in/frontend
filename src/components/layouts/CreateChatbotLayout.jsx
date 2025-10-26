import React from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

export default function CreateChatbotLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const steps = [
    { id: 1, name: "Website Link", path: "/create-chatbot/website" },
    { id: 2, name: "Upload Documents", path: "/create-chatbot/upload" },
    { id: 3, name: "Customize Chatbot", path: "/create-chatbot/customize" },
  ];

  const activeStep = steps.findIndex((s) => location.pathname.includes(s.path)) + 1;

  return (
    <div className="w-full h-screen flex flex-col items-center bg-gray-50 relative">
      {/* Top Navigation */}
      <div className="flex items-center justify-center gap-8 mt-6 mb-8">
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            <div
              onClick={() => navigate(step.path)}
              className="flex flex-col items-center cursor-pointer"
            >
              <div
                className={`w-9 h-9 flex items-center justify-center rounded-full font-semibold transition-all ${
                  activeStep === step.id
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-200 text-gray-500"
                }`}
              >
                {step.id}
              </div>
              <p
                className={`text-xs font-medium mt-1.5 ${
                  activeStep === step.id ? "text-indigo-600" : "text-gray-500"
                }`}
              >
                {step.name}
              </p>
            </div>

            {index < steps.length - 1 && (
              <div
                className={`w-10 h-[1.5px] ${
                  activeStep > step.id ? "bg-indigo-400" : "bg-gray-200"
                }`}
              />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Step Content */}
      <div className="w-full max-w-3xl px-6">
        <Outlet />
      </div>
    </div>
  );
}

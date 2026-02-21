// src/pages/dashboard/profile/sections/HelpSection.jsx
import React from "react";
import { FileText, HelpCircle, ExternalLink, ChevronRight } from "lucide-react";
import ContentSection from "../components/ContentSection";

const HELP_LINKS = [
  {
    label: "Documentation",
    desc:  "Guides, API references and tutorials",
    icon:  FileText,
    href:  "/docs",
  },
  {
    label: "Contact Support",
    desc:  "Chat with our team",
    icon:  HelpCircle,
    href:  "/support",
  },
  {
    label: "Terms & Policies",
    desc:  "Privacy policy and terms of use",
    icon:  FileText,
    href:  "/terms",
  },
];

export default function HelpSection() {
  return (
    <>
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900">Help & Support</h2>
        <p className="text-sm text-gray-400 mt-0.5">Resources and contact options</p>
      </div>

      <ContentSection title="Resources">
        {HELP_LINKS.map(({ label, desc, icon: Icon, href }) => (
          <a
            key={label}
            href={href}
            className="w-full flex items-center justify-between py-4 border-b border-gray-50 last:border-0 group text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gray-100 group-hover:bg-indigo-50 flex items-center justify-center transition">
                <Icon className="w-4 h-4 text-gray-500 group-hover:text-indigo-600 transition" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{label}</p>
                <p className="text-xs text-gray-400">{desc}</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition" />
          </a>
        ))}
      </ContentSection>
    </>
  );
}
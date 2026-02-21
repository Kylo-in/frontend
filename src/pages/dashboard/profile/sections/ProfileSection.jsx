// src/pages/dashboard/profile/sections/ProfileSection.jsx
import React, { useState } from "react";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import kyloAPI from "../../../../api/axiosClient";
import ContentSection from "../components/ContentSection";
import EditableField from "../components/EditableField";

// Inject styles directly into the component to avoid CSS file path issues
const phoneStyles = `
  .kylo-phone .flag-dropdown {
    border-radius: 8px 0 0 8px !important;
    border: 2px solid #e5e7eb !important;
    border-right: none !important;
    background-color: #f9fafb !important;
  }
  .kylo-phone .flag-dropdown:hover {
    background-color: #f3f4f6 !important;
  }
  .kylo-phone .flag-dropdown.open {
    border-radius: 8px 0 0 8px !important;
    background-color: #f3f4f6 !important;
    z-index: 99999 !important;
  }
  .kylo-phone .flag-dropdown.open .country-list {
    z-index: 99999 !important;
    width: 320px !important;
    max-height: 200px !important;
    border-radius: 10px !important;
    box-shadow: 0 10px 40px rgba(0,0,0,0.15) !important;
    border: 1px solid #e5e7eb !important;
    margin-top: 4px !important;
    overflow-y: auto !important;
    position: fixed !important;
  }
  .kylo-phone .country-list .search {
    padding: 8px 8px 4px !important;
    background: white !important;
    position: sticky !important;
    top: 0 !important;
    z-index: 1 !important;
  }
  .kylo-phone .country-list .search-box {
    width: 100% !important;
    padding: 7px 12px !important;
    border: 1.5px solid #e5e7eb !important;
    border-radius: 7px !important;
    font-size: 13px !important;
    outline: none !important;
    box-sizing: border-box !important;
  }
  .kylo-phone .country-list .search-box:focus {
    border-color: #3b82f6 !important;
  }
  .kylo-phone .country-list .country {
    padding: 8px 12px !important;
    font-size: 13px !important;
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
  }
  .kylo-phone .country-list .country:hover {
    background-color: #eff6ff !important;
  }
  .kylo-phone .country-list .country.highlight {
    background-color: #dbeafe !important;
  }
  .kylo-phone .form-control {
    width: 100% !important;
    height: 42px !important;
    font-size: 14px !important;
    border-radius: 8px !important;
    border: 2px solid #e5e7eb !important;
    background-color: #f9fafb !important;
    color: #1f2937 !important;
    padding-left: 52px !important;
  }
  .kylo-phone .form-control:focus {
    border-color: #3b82f6 !important;
    box-shadow: 0 0 0 3px rgba(59,130,246,0.15) !important;
    background-color: #fff !important;
    outline: none !important;
  }
  .kylo-phone.error .form-control {
    border-color: #f87171 !important;
  }
  .kylo-phone.error .flag-dropdown {
    border-color: #f87171 !important;
  }
`;

export default function ProfileSection({ user, updateUser }) {
  const initialPhone =
    user?.phone_country_code && user?.phone_number
      ? `${user.phone_country_code.replace("+", "")}${user.phone_number.replace(/\s/g, "")}`
      : "";

  const [phone, setPhone]               = useState(initialPhone);
  const [phoneEditing, setPhoneEditing] = useState(false);
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [phoneError, setPhoneError]     = useState("");

  // ── Save full_name ─────────────────────────────────────────────────────────
  const handleSaveName = async (value) => {
    const { data } = await kyloAPI.patch("/users/me/update/", { full_name: value });
    updateUser(data.user);
  };

  // ── Save phone ─────────────────────────────────────────────────────────────
  const handleSavePhone = async () => {
    setPhoneError("");

    if (phone && phone.length < 7) {
      setPhoneError("Enter a valid phone number.");
      return;
    }

    setPhoneLoading(true);
    try {
      const { data } = await kyloAPI.patch("/users/me/update/", {
        phone_number: phone || null,
        phone_country_code: null,
      });
      updateUser(data.user);
      setPhoneEditing(false);
    } catch (err) {
      setPhoneError(
        err.response?.data?.phone_number?.[0] ||
        err.response?.data?.non_field_errors?.[0] ||
        "Failed to update phone number."
      );
    } finally {
      setPhoneLoading(false);
    }
  };

  const handleCancelPhone = () => {
    setPhone(initialPhone);
    setPhoneError("");
    setPhoneEditing(false);
  };

  const displayPhone =
    user?.phone_country_code && user?.phone_number
      ? `${user.phone_country_code} ${user.phone_number}`
      : "Not set";

  return (
    <>
      {/* Inject scoped styles */}
      <style>{phoneStyles}</style>

      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900">Profile</h2>
        <p className="text-sm text-gray-400 mt-0.5">
          Manage your personal information
        </p>
      </div>

      {/* ── Personal info ── */}
      <ContentSection title="Personal Information">
        <EditableField
          label="Full Name"
          value={user?.full_name}
          placeholder="Enter your full name"
          onSave={handleSaveName}
        />

        <EditableField
          label="Email Address"
          value={user?.email}
          disabled
        />

        {/* ── Phone Number ── */}
        <div className="flex items-start justify-between py-4 border-b border-gray-50">
          <div className="flex-1 min-w-0 mr-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-1">
              Phone Number
            </p>

            {phoneEditing ? (
              <div className="mt-2">
                <PhoneInput
                  country="in"
                  value={phone}
                  onChange={(val) => {
                    setPhone(val);
                    setPhoneError("");
                  }}
                  enableSearch
                  disableSearchIcon={false}
                  searchPlaceholder="Search country..."
                  searchNotFound="No country found"
                  containerClass={`kylo-phone${phoneError ? " error" : ""}`}
                  inputProps={{ name: "phone", autoComplete: "tel" }}
                />

                {phoneError && (
                  <p className="text-red-500 text-xs mt-1.5 font-medium">
                    {phoneError}
                  </p>
                )}

                <div className="flex gap-2 mt-3">
                  <button
                    onClick={handleSavePhone}
                    disabled={phoneLoading}
                    className="text-xs font-semibold px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    {phoneLoading ? "Saving…" : "Save"}
                  </button>
                  <button
                    onClick={handleCancelPhone}
                    disabled={phoneLoading}
                    className="text-xs font-semibold px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm font-medium text-gray-900">{displayPhone}</p>
            )}
          </div>

          {!phoneEditing && (
            <button
              onClick={() => setPhoneEditing(true)}
              className="mt-1 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors"
            >
              {user?.phone_number ? "Edit" : "Add"}
            </button>
          )}
        </div>
      </ContentSection>

      {/* ── Account details ── */}
      <ContentSection title="Account Details">
        <div className="flex items-start justify-between py-4 border-b border-gray-50">
          <div className="flex-1 min-w-0 mr-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-1">
              Login Method
            </p>
            <p className="text-sm font-medium text-gray-900 capitalize">
              {user?.auth_provider || "Email"}
            </p>
          </div>
          <span
            className={`mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full
              ${user?.auth_provider === "google"
                ? "bg-orange-50 text-orange-600"
                : "bg-blue-50 text-blue-600"
              }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full inline-block
                ${user?.auth_provider === "google" ? "bg-orange-500" : "bg-blue-500"}`}
            />
            {user?.auth_provider === "google" ? "Google SSO" : "Email & Password"}
          </span>
        </div>

        <div className="flex items-start justify-between py-4">
          <div className="flex-1 min-w-0 mr-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-1">
              Email Verified
            </p>
            <p className="text-sm font-medium text-gray-900">
              {user?.is_email_verified ? "Verified" : "Not verified"}
            </p>
          </div>
          <span
            className={`mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full
              ${user?.is_email_verified
                ? "bg-emerald-50 text-emerald-600"
                : "bg-red-50 text-red-500"
              }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full inline-block
                ${user?.is_email_verified ? "bg-emerald-500" : "bg-red-400"}`}
            />
            {user?.is_email_verified ? "Active" : "Pending"}
          </span>
        </div>
      </ContentSection>
    </>
  );
}
import React, { useState } from "react";
import {
  User,
  Mail,
  Lock,
  Trash2,
  Upload,
  Crown,
  ChevronRight,
} from "lucide-react";
import { motion } from "framer-motion";

export default function Profile() {
  const [user, setUser] = useState({
    fullName: "Kuldeep Jain",
    email: "user@example.com",
    role: "Owner",
    plan: "Free Plan",
  });

  const [avatar, setAvatar] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setAvatar(reader.result);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto animate-fadeIn">
      {/* === Page Header === */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-10 text-center sm:text-left"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
            Account Settings
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your profile, security, and preferences.
          </p>
        </div>

        {/* Plan Badge */}
        <div className="flex justify-center sm:justify-end mt-4 sm:mt-0">
          <div className="flex items-center gap-2 bg-gradient-to-r from-indigo-100 to-blue-100 text-indigo-700 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-medium text-sm shadow-inner whitespace-nowrap">
            <Crown className="w-4 h-4" />
            {user.plan}
          </div>
        </div>
      </motion.div>

      {/* === Profile Section === */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sm:p-8 mb-10 hover:shadow-xl transition-all duration-500"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          {/* Avatar Section */}
          <div className="flex flex-col items-center sm:items-start gap-3">
            <div className="relative group">
              <motion.img
                whileHover={{ scale: 1.05 }}
                src={
                  avatar ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    user.fullName
                  )}&background=6366f1&color=fff`
                }
                alt="User Avatar"
                className="w-24 h-24 rounded-full border-4 border-indigo-200 object-cover shadow-md transition-all duration-300"
              />
              <label
                htmlFor="avatar-upload"
                className="absolute bottom-0 right-0 bg-indigo-600 text-white p-2 rounded-full cursor-pointer hover:bg-indigo-700 shadow-lg transition-all"
              >
                <Upload className="w-3.5 h-3.5" />
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-lg font-semibold text-gray-900">
                {user.fullName}
              </h2>
              <span className="inline-block mt-1 text-xs bg-indigo-100 text-indigo-700 font-medium px-2 py-0.5 rounded-full shadow-sm">
                {user.role}
              </span>
            </div>
          </div>

          {/* User Info */}
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                Full Name
              </label>
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-800 hover:bg-gray-100 transition">
                <User className="w-4 h-4 text-gray-400" />
                {user.fullName}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                Email
              </label>
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-800 hover:bg-gray-100 transition">
                <Mail className="w-4 h-4 text-gray-400" />
                {user.email}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* === Account Actions === */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-16">
        {/* Change Password */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-md p-6 hover:border-indigo-300 hover:shadow-xl transition-all duration-300"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-[220px]">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center shadow-inner flex-shrink-0">
                <Lock className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-gray-900 truncate">
                  Change Password
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Update your password securely
                </p>
              </div>
            </div>

            <div className="flex-shrink-0">
              <button className="flex items-center justify-center gap-1 px-3 py-1.5 sm:px-4 sm:py-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-medium rounded-lg hover:from-indigo-700 hover:to-blue-700 transition-all shadow-sm hover:shadow-md whitespace-nowrap w-full sm:w-auto">
                Change
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Delete Account */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-md p-6 hover:border-red-300 hover:shadow-xl transition-all duration-300"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-[220px]">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shadow-inner flex-shrink-0">
                <Trash2 className="w-5 h-5 text-red-600" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-gray-900 truncate">
                  Delete Account
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Permanently remove your account and data
                </p>
              </div>
            </div>

            <div className="flex-shrink-0">
              <button className="flex items-center justify-center gap-1 px-3 py-1.5 sm:px-4 sm:py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-all shadow-sm hover:shadow-md whitespace-nowrap w-full sm:w-auto">
                Delete
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

import { Link } from "react-router-dom";
import { QrCode, UserPlus, Monitor, Scan } from "lucide-react";
import AdviserSessionIndicator from "../components/AdviserSessionIndicator";
import { useAdviserSession } from "../hooks/useAdviserSession";

export default function HomePage() {
  const { session, handleLogout } = useAdviserSession();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-300 to-gray-200" style={{ fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif' }}>
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="max-w-md mx-auto w-full">
          {/* Header Section */}
          <div className="text-center mb-12">
            {/* QR Code Logo */}
            <div className="w-20 h-20 mx-auto mb-6 bg-gray-300 rounded-2xl flex items-center justify-center shadow-[8px_8px_16px_#bebebe,-8px_-8px_16px_#ffffff] hover:shadow-[12px_12px_24px_#bebebe,-12px_-12px_24px_#ffffff] transition-all duration-300">
              <QrCode className="h-10 w-10 text-gray-700" />
            </div>
            
            {/* App Title */}
            <h1 className="text-4xl font-light text-gray-800 mb-2" style={{ textShadow: '2px 2px 4px rgba(163,177,198,0.2)' }}>
              QR-Dentify
            </h1>
            
            {/* Subtitle */}
            <p className="text-lg font-light text-gray-600 uppercase tracking-wide">
              Please choose an option to continue
            </p>
          </div>

          {/* Session Indicator (if adviser logged in) */}
          {session && (
            <div className="mb-8 p-4 bg-gray-300 rounded-xl shadow-[inset_4px_4px_8px_#bebebe,inset_-4px_-4px_8px_#ffffff]">
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-sm text-gray-600">Logged in as</span>
                  <p className="font-medium text-gray-800">{session.adviser.fullName}</p>
                </div>
                <div className="w-3 h-3 bg-green-500 rounded-full shadow-[2px_2px_4px_rgba(0,0,0,0.2)]"></div>
              </div>
            </div>
          )}

          {/* Action Buttons Section */}
          <div className="space-y-4 mb-12">
            {/* Generate QR Code Button */}
            <Link
              to="/register"
              className="group block w-full p-6 bg-gradient-to-r from-green-400 to-green-500 rounded-xl shadow-[8px_8px_16px_#bebebe,-8px_-8px_16px_#ffffff] hover:shadow-[12px_12px_24px_#bebebe,-12px_-12px_24px_#ffffff] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex items-center gap-4">
                <UserPlus className="h-6 w-6 text-white" />
                <span className="text-lg font-medium text-white">Generate QR Code or Passcode</span>
              </div>
            </Link>

            {/* Scan QR Code Button */}
            <Link
              to="/scan"
              className="group block w-full p-6 bg-gradient-to-r from-blue-400 to-blue-500 rounded-xl shadow-[8px_8px_16px_#bebebe,-8px_-8px_16px_#ffffff] hover:shadow-[12px_12px_24px_#bebebe,-12px_-12px_24px_#ffffff] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex items-center gap-4">
                <Scan className="h-6 w-6 text-white" />
                <span className="text-lg font-medium text-white">Scan QR Code</span>
              </div>
            </Link>

            {/* Desktop Button */}
            <Link
              to="/dashboard"
              className="group block w-full p-6 bg-gradient-to-r from-orange-400 to-orange-500 rounded-xl shadow-[8px_8px_16px_#bebebe,-8px_-8px_16px_#ffffff] hover:shadow-[12px_12px_24px_#bebebe,-12px_-12px_24px_#ffffff] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex items-center gap-4">
                <Monitor className="h-6 w-6 text-white" />
                <span className="text-lg font-medium text-white">Desktop</span>
              </div>
            </Link>
          </div>

          {/* Footer Section */}
          <div className="text-center">
            <h2 className="text-2xl font-light text-gray-800 mb-2" style={{ textShadow: '2px 2px 4px rgba(163,177,198,0.2)' }}>
              Bukidnon National High School
            </h2>
            <p className="text-gray-600">
              QR Code Attendance System
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

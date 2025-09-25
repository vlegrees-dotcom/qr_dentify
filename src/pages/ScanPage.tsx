import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { UserCheck, AlertCircle, CheckCircle, Clock, ArrowLeft, QrCode } from "lucide-react";
import ScanBox from "../components/ScanBox";
import AdviserLogin from "../components/AdviserLogin";
import AdviserSessionIndicator from "../components/AdviserSessionIndicator";
import { useAdviserSession } from "../hooks/useAdviserSession";

interface ScanResult {
  action: "timein" | "timeout";
  student: {
    _id: string;
    fullName: string;
    grade: string;
    section: string;
    photoUrl?: string;
  };
  timeIn?: number;
  timeOut?: number;
  status?: string;
  isLate?: boolean;
}

export default function ScanPage() {
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanMode, setScanMode] = useState<"timein" | "timeout">("timein");
  
  const { session, isLoading, handleLogin, handleLogout } = useAdviserSession();
  const scanQrCode = useMutation(api.attendance.scanQrCode);

  const handleDetected = async ({ text }: { text: string }) => {
    if (!session) {
      setError("No adviser logged in. Please log in first.");
      toast.error("No adviser logged in. Please log in first.");
      return;
    }

    try {
      setError(null);
      console.log("QR Code scanned:", text);
      
      const result = await scanQrCode({ 
        studentId: text as any,
        sessionToken: session.sessionToken,
        deviceId: session.deviceId,
        mode: scanMode,
      });
      
      setScanResult(result as ScanResult);
      
      if (result.action === "timein") {
        toast.success(
          `${result.student.fullName} timed in successfully${result.isLate ? " (Late)" : ""}!`
        );
      } else {
        toast.success(`${result.student.fullName} timed out successfully!`);
      }
      
    } catch (err) {
      console.error("Scan processing error:", err);
      const errorMessage = err instanceof Error ? err.message : "Scan failed";
      setError(errorMessage);
      toast.error(errorMessage);

      // If session error, clear session
      if (errorMessage.includes("session") || errorMessage.includes("log in")) {
        handleLogout();
      }
    }
  };

  const clearResult = () => {
    setScanResult(null);
    setError(null);
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case "P": return "Present";
      case "L": return "Late";
      case "A": return "Absent";
      default: return status;
    }
  };

  // Show loading while checking session
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 font-['PT_Sans']">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login screen if no valid session
  if (!session) {
    return <AdviserLogin onLoginSuccess={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <Link
            to="/"
            className="flex items-center gap-2 text-blue-500 hover:text-blue-600 font-['PT_Sans']"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white font-medium rounded-lg transition-colors font-['PT_Sans']"
            >
              Back to Desktop
            </Link>
            <AdviserSessionIndicator adviser={session.adviser} onLogout={handleLogout} />
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Scanner Card */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <QrCode className="h-6 w-6 text-blue-600" />
              <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
                QR Code Scanner
              </h2>
            </div>

            {/* Scan Mode Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-3 font-['PT_Sans']">
                Scan Mode
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setScanMode("timein")}
                  className={`flex-1 py-3 px-4 rounded-lg font-medium transition-colors ${
                    scanMode === "timein"
                      ? "bg-green-600 text-white"
                      : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                  }`}
                >
                  Time In
                </button>
                <button
                  onClick={() => setScanMode("timeout")}
                  className={`flex-1 py-3 px-4 rounded-lg font-medium transition-colors ${
                    scanMode === "timeout"
                      ? "bg-red-600 text-white"
                      : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                  }`}
                >
                  Time Out
                </button>
              </div>
            </div>
            
            <ScanBox onDetected={handleDetected} />
            
            {/* Mode Info */}
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800 font-['PT_Sans']">
                <strong>Current Mode:</strong> {scanMode === "timein" ? "Time In" : "Time Out"}
              </p>
              {scanMode === "timein" && (
                <p className="text-xs text-blue-600 mt-1 font-['PT_Sans']">
                  Present: ≤12:45 PM | Late: ≥12:46 PM
                </p>
              )}
              {scanMode === "timeout" && (
                <p className="text-xs text-blue-600 mt-1 font-['PT_Sans']">
                  Available anytime after time in
                </p>
              )}
            </div>
          </div>

          {/* Scan Result Card */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-slate-900 mb-4 font-['Poppins']">
              Scan Result
            </h2>

            <div className="h-96 flex items-center justify-center">
              {!scanResult && !error ? (
                <div className="text-center text-slate-400">
                  <UserCheck className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-['PT_Sans']">Waiting for scan...</p>
                  <p className="text-sm mt-2 font-['PT_Sans']">
                    Mode: {scanMode === "timein" ? "Time In" : "Time Out"}
                  </p>
                </div>
              ) : error ? (
                <div className="text-center text-red-500">
                  <AlertCircle className="h-16 w-16 mx-auto mb-4" />
                  <p className="text-lg font-bold font-['PT_Sans']">Scan Failed</p>
                  <p className="text-sm mt-2 font-['PT_Sans']">{error}</p>
                </div>
              ) : scanResult ? (
                <div className="text-center space-y-4">
                  <div className="relative">
                    {scanResult.student.photoUrl ? (
                      <img
                        src={scanResult.student.photoUrl}
                        alt={scanResult.student.fullName}
                        className="w-24 h-24 rounded-full mx-auto border-4 border-blue-500"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-full mx-auto border-4 border-blue-500 bg-slate-200 flex items-center justify-center">
                        <UserCheck className="h-12 w-12 text-slate-400" />
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-2xl font-bold text-slate-900 font-['Poppins']">
                      {scanResult.student.fullName}
                    </h3>
                    <p className="text-slate-600 font-['PT_Sans']">
                      Grade {scanResult.student.grade} - {scanResult.student.section}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    {scanResult.action === "timein" ? (
                      <>
                        <CheckCircle className={`h-6 w-6 ${scanResult.status === "L" ? "text-yellow-500" : "text-green-500"}`} />
                        <span className={`text-xl font-bold font-['Poppins'] ${scanResult.status === "L" ? "text-yellow-600" : "text-green-600"}`}>
                          {getStatusDisplay(scanResult.status || "")}
                        </span>
                      </>
                    ) : (
                      <>
                        <Clock className="h-6 w-6 text-blue-500" />
                        <span className="text-xl font-bold text-blue-600 font-['Poppins']">
                          Timed Out
                        </span>
                      </>
                    )}
                  </div>

                  <p className="text-lg text-slate-700 font-['PT_Sans']">
                    {scanResult.action === "timein" 
                      ? `Time In: ${formatTime(scanResult.timeIn!)}`
                      : `Time Out: ${formatTime(scanResult.timeOut!)}`
                    }
                  </p>
                </div>
              ) : null}
            </div>

            {(scanResult || error) && (
              <button
                onClick={clearResult}
                className="w-full h-12 bg-slate-500 hover:bg-slate-600 text-white font-bold rounded-lg transition-colors"
              >
                Confirm & Clear
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

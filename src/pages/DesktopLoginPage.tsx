import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { useAdviserSession } from "../hooks/useAdviserSession";

export default function DesktopLoginPage() {
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const { session, handleLogin } = useAdviserSession();
  const loginAdvisor = useMutation(api.advisers.login);

  // If already logged in, redirect to dashboard
  if (session) {
    navigate("/dashboard");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Generate device ID (simple browser fingerprint)
      const getDeviceId = () => {
        const stored = localStorage.getItem("deviceId");
        if (stored) return stored;
        
        const deviceId = `${navigator.userAgent}-${screen.width}x${screen.height}-${new Date().getTime()}`;
        const hash = btoa(deviceId).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
        localStorage.setItem("deviceId", hash);
        return hash;
      };

      const result = await loginAdvisor({
        username: formData.username,
        password: formData.password,
        deviceId: getDeviceId(),
      });

      const sessionData = {
        sessionToken: result.sessionToken,
        adviser: result.adviser,
        deviceId: getDeviceId(),
      };

      handleLogin(sessionData);
      
      toast.success("Login successful!");
      navigate("/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Login failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="mb-6">
            <Link
              to="/"
              className="flex items-center gap-2 text-blue-500 hover:text-blue-600 font-['PT_Sans']"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900 font-['Poppins']">
              Advisor Login
            </h1>
            <p className="text-slate-600 mt-2 font-['PT_Sans']">
              Sign in to access the dashboard
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                Username
              </label>
              <input
                type="text"
                required
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                Password
              </label>
              <input
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold text-lg rounded-lg transition-colors"
            >
              {isSubmitting ? "Signing In..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

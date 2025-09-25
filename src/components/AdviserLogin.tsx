import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { LogIn, User, Lock } from "lucide-react";

interface AdviserLoginProps {
  onLoginSuccess: (sessionData: {
    sessionToken: string;
    adviser: {
      _id: string;
      fullName: string;
      username: string;
    };
    deviceId: string;
  }) => void;
}

export default function AdviserLogin({ onLoginSuccess }: AdviserLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const login = useMutation(api.advisers.login);

  // Generate device ID (simple browser fingerprint)
  const getDeviceId = () => {
    const stored = localStorage.getItem("deviceId");
    if (stored) return stored;
    
    const deviceId = `${navigator.userAgent}-${screen.width}x${screen.height}-${new Date().getTime()}`;
    const hash = btoa(deviceId).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
    localStorage.setItem("deviceId", hash);
    return hash;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error("Please enter both username and password");
      return;
    }

    setIsLoading(true);
    try {
      const deviceId = getDeviceId();
      const result = await login({
        username: username.trim(),
        password,
        deviceId,
      });

      // Store session data
      localStorage.setItem("adviserSession", JSON.stringify({
        sessionToken: result.sessionToken,
        adviser: result.adviser,
        deviceId,
      }));

      toast.success(`Welcome back, ${result.adviser.fullName}!`);
      onLoginSuccess({
        ...result,
        deviceId,
      });
    } catch (error) {
      console.error("Login error:", error);
      toast.error(error instanceof Error ? error.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <LogIn className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Adviser Login
          </h1>
          <p className="text-slate-600 mt-2 font-['PT_Sans']">
            Please log in to access the attendance scanner
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 font-['PT_Sans']">
              Username
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-['PT_Sans']"
                placeholder="Enter your username"
                disabled={isLoading}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 font-['PT_Sans']">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-['PT_Sans']"
                placeholder="Enter your password"
                disabled={isLoading}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-3 px-4 rounded-lg transition-colors font-['Poppins']"
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-500 font-['PT_Sans']">
            Only authorized advisers can access this system
          </p>
        </div>
      </div>
    </div>
  );
}

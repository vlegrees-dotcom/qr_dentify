import { useState, useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface AdviserSession {
  sessionToken: string;
  adviser: {
    _id: string;
    fullName: string;
    username: string;
  };
  deviceId: string;
}

export function useAdviserSession() {
  const [session, setSession] = useState<AdviserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const verifySession = useMutation(api.advisers.verifySession);
  const logout = useMutation(api.advisers.logout);

  // Load session from localStorage on mount
  useEffect(() => {
    const loadSession = async () => {
      const stored = localStorage.getItem("adviserSession");
      if (stored) {
        try {
          const sessionData = JSON.parse(stored);
          
          // Verify session is still valid
          const result = await verifySession({
            sessionToken: sessionData.sessionToken,
            deviceId: sessionData.deviceId,
          });

          if (result) {
            setSession(sessionData);
          } else {
            localStorage.removeItem("adviserSession");
            toast.error("Session expired. Please log in again.");
          }
        } catch (error) {
          console.error("Failed to verify session:", error);
          localStorage.removeItem("adviserSession");
        }
      }
      setIsLoading(false);
    };

    loadSession();
  }, [verifySession]);

  const handleLogin = (sessionData: AdviserSession) => {
    localStorage.setItem("adviserSession", JSON.stringify(sessionData));
    setSession(sessionData);
  };

  const handleLogout = async () => {
    if (!session) return;

    try {
      await logout({
        sessionToken: session.sessionToken,
        deviceId: session.deviceId,
      });
      
      setSession(null);
      localStorage.removeItem("adviserSession");
      toast.success("Logged out successfully");
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("Logout failed");
    }
  };

  return {
    session,
    isLoading,
    handleLogin,
    handleLogout,
  };
}

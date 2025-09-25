import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export default function AdvisorRegisterPage() {
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    password: "",
    confirmPassword: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const navigate = useNavigate();

  const registerAdvisor = useMutation(api.advisers.createAdviser);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }

    setIsSubmitting(true);

    try {
      await registerAdvisor({
        fullName: formData.name,
        username: formData.username,
        password: formData.password,
      });

      setIsSuccess(true);
      toast.success("Advisor registered successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Registration failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-2xl p-8 space-y-6 text-center">
            <h1 className="text-3xl font-bold text-green-600 font-['Poppins']">
              Registration Successful!
            </h1>
            
            <div className="space-y-4">
              <p className="text-slate-600 font-['PT_Sans']">
                Advisor account for <strong>{formData.name}</strong> has been created successfully.
              </p>
              
              <p className="text-sm text-slate-500 font-['PT_Sans']">
                You can now log in to the desktop dashboard using your credentials.
              </p>

              <Link
                to="/desktop"
                className="block w-full h-12 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-lg transition-colors leading-12 text-center"
              >
                Go to Desktop Login
              </Link>

              <Link
                to="/"
                className="block w-full h-12 bg-slate-500 hover:bg-slate-600 text-white font-bold rounded-lg transition-colors leading-12 text-center"
              >
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900 font-['Poppins']">
              Register Advisor
            </h1>
            <p className="text-slate-600 mt-2 font-['PT_Sans']">
              Create an advisor account for dashboard access
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                Username *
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
                Password *
              </label>
              <input
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                Confirm Password *
              </label>
              <input
                type="password"
                required
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-purple-500 hover:bg-purple-600 disabled:bg-purple-300 text-white font-bold text-lg rounded-lg transition-colors"
            >
              {isSubmitting ? "Registering..." : "Register Advisor"}
            </button>
          </form>

          <div className="text-center mt-6">
            <Link
              to="/register"
              className="text-blue-500 hover:text-blue-600 font-['PT_Sans']"
            >
              ← Back to Registration Options
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

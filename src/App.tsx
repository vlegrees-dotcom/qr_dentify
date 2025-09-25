import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import ScanPage from "./pages/ScanPage";
import RegisterPage from "./pages/RegisterPage";
import StudentRegisterPage from "./pages/StudentRegisterPage";
import AdvisorRegisterPage from "./pages/AdvisorRegisterPage";
import DesktopLoginPage from "./pages/DesktopLoginPage";
import DashboardPage from "./pages/DashboardPage";
import SetupPage from "./pages/SetupPage";

export default function App() {
  return (
    <Router>
      <div className="min-h-screen bg-slate-50">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register/student" element={<StudentRegisterPage />} />
          <Route path="/register/advisor" element={<AdvisorRegisterPage />} />
          <Route path="/desktop" element={<DesktopLoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/setup" element={<SetupPage />} />
        </Routes>
        <Toaster />
      </div>
    </Router>
  );
}

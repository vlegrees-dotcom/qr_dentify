import { Link } from "react-router-dom";
import { GraduationCap, Users } from "lucide-react";

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl p-8 space-y-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-slate-900 font-['Poppins']">
              Choose Registration Type
            </h1>
            <p className="text-slate-600 mt-2 font-['PT_Sans']">
              Select whether you're registering as a student or adviser
            </p>
          </div>

          <div className="space-y-4">
            <Link
              to="/register/student"
              className="flex items-center justify-center gap-4 w-full h-16 bg-blue-500 hover:bg-blue-600 text-white font-bold text-lg rounded-xl shadow-lg transition-colors"
            >
              <GraduationCap className="h-7 w-7" />
              Student
            </Link>

            <Link
              to="/register/advisor"
              className="flex items-center justify-center gap-4 w-full h-16 bg-purple-500 hover:bg-purple-600 text-white font-bold text-lg rounded-xl shadow-lg transition-colors"
            >
              <Users className="h-7 w-7" />
              Adviser
            </Link>
          </div>

          <div className="text-center">
            <Link
              to="/"
              className="text-blue-500 hover:text-blue-600 font-['PT_Sans']"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

import { User, LogOut } from "lucide-react";

interface AdviserSessionIndicatorProps {
  adviser: {
    _id: string;
    fullName: string;
    username: string;
  };
  onLogout: () => void;
}

export default function AdviserSessionIndicator({ adviser, onLogout }: AdviserSessionIndicatorProps) {
  return (
    <div className="flex items-center gap-2 bg-blue-100 text-blue-800 px-4 py-2 rounded-full shadow-sm">
      <User className="h-4 w-4" />
      <span className="font-medium text-sm font-['PT_Sans']">
        {adviser.fullName}
      </span>
      <button
        onClick={onLogout}
        className="ml-2 p-1 hover:bg-blue-200 rounded-full transition-colors"
        title="Logout"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

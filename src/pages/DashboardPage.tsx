import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Activity, Users, Download, ArrowLeft, UserCheck, Clock, RefreshCw, Trash2, Archive } from "lucide-react";
import AdviserSessionIndicator from "../components/AdviserSessionIndicator";
import { useAdviserSession } from "../hooks/useAdviserSession";
import { toast } from "sonner";

interface Advisor {
  _id: string;
  name: string;
  username: string;
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<"activity" | "students">("activity");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const navigate = useNavigate();
  
  const { session, isLoading, handleLogout } = useAdviserSession();
  const dashboardData = useQuery(api.attendance.getDashboardData);
  const fixAttendanceRecords = useMutation(api.attendance.fixAllAttendanceRecords);
  const deleteTodaySession = useMutation(api.attendance.deleteTodayAttendanceSession);
  const archiveTodaySession = useMutation(api.attendance.archiveTodaySession);

  // Redirect to desktop login if no session
  useEffect(() => {
    if (!isLoading && !session) {
      navigate("/desktop");
    }
  }, [session, isLoading, navigate]);

  const downloadCSV = () => {
    if (!dashboardData?.attendanceLogs || !dashboardData?.students) return;

    // Get all students with their attendance data
    const studentsWithAttendance = dashboardData.attendanceLogs.map(log => ({
      ...log,
      gender: dashboardData.students.find(s => s._id === log.studentId)?.gender || "UNASSIGNED"
    }));

    // Group students by gender and sort alphabetically within each group
    const maleStudents = studentsWithAttendance
      .filter(log => log.gender === "MALE")
      .sort((a, b) => (a.student?.fullName || "").localeCompare(b.student?.fullName || ""));
    
    const femaleStudents = studentsWithAttendance
      .filter(log => log.gender === "FEMALE")
      .sort((a, b) => (a.student?.fullName || "").localeCompare(b.student?.fullName || ""));
    
    const otherStudents = studentsWithAttendance
      .filter(log => !log.gender || (log.gender !== "MALE" && log.gender !== "FEMALE"))
      .sort((a, b) => (a.student?.fullName || "").localeCompare(b.student?.fullName || ""));

    const formatStudentRow = (log: any) => [
      log.student?.fullName || "",
      `${log.student?.grade || ""}-${log.student?.section || ""}`,
      log.timeIn ? new Date(log.timeIn).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: true 
      }) : "",
      log.timeOut ? new Date(log.timeOut).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: true 
      }) : "",
      getStatusDisplayForCSV(log.status || "")
    ].join(",");

    const csvRows = [
      "Student Name,Grade-Section,Time In,Time Out,Status",
      "",
      "MALE",
      ...maleStudents.map(formatStudentRow),
      "",
      "FEMALE", 
      ...femaleStudents.map(formatStudentRow),
      "",
      "OTHERS",
      ...otherStudents.map(formatStudentRow)
    ];

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleDeleteSession = async () => {
    try {
      const result = await deleteTodaySession();
      toast.success(result.message);
      setShowDeleteConfirm(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete session");
    }
  };

  const handleArchiveSession = async () => {
    try {
      const result = await archiveTodaySession();
      toast.success(result.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to archive session");
    }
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

  const getStatusDisplayForCSV = (status: string) => {
    switch (status) {
      case "P": return "Present";
      case "L": return "Late";
      case "A": return "Absent";
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "P": return "bg-green-100 text-green-700";
      case "L": return "bg-yellow-100 text-yellow-700";
      case "A": return "bg-red-100 text-red-700";
      default: return "bg-slate-100 text-slate-700";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!session) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="flex items-center gap-2 text-blue-500 hover:text-blue-600 font-['PT_Sans']"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
            <div>
              <h1 className="text-4xl font-bold text-slate-900 font-['Poppins']">
                Advisor Dashboard
              </h1>
              <p className="text-slate-600 mt-2 font-['PT_Sans']">
                Welcome back, {session.adviser.fullName}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={downloadCSV}
              className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white font-bold rounded-lg transition-colors shadow-sm"
            >
              <Download className="h-5 w-5" />
              Download CSV
            </button>
            
            <AdviserSessionIndicator adviser={session.adviser} onLogout={handleLogout} />
          </div>
        </div>

        {/* Session Management Buttons */}
        <div className="mb-6 flex gap-4">
          <button
            onClick={handleArchiveSession}
            className="flex items-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors shadow-sm"
          >
            <Archive className="h-5 w-5" />
            New Session for Today
          </button>
          
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors shadow-sm"
          >
            <Trash2 className="h-5 w-5" />
            Delete Attendance Session
          </button>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-bold text-slate-900 mb-4 font-['Poppins']">
                Confirm Delete Session
              </h3>
              <p className="text-slate-600 mb-6 font-['PT_Sans']">
                Are you sure you want to delete today's attendance session? This action cannot be undone and will permanently remove all attendance records for today.
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteSession}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors"
                >
                  Delete Session
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        {dashboardData && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-2xl font-bold text-slate-900">{dashboardData.summary.total}</div>
              <div className="text-sm text-slate-600">Total Students</div>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-2xl font-bold text-green-600">{dashboardData.summary.present}</div>
              <div className="text-sm text-slate-600">Present</div>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-2xl font-bold text-yellow-600">{dashboardData.summary.late}</div>
              <div className="text-sm text-slate-600">Late</div>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-2xl font-bold text-red-600">{dashboardData.summary.absent}</div>
              <div className="text-sm text-slate-600">Absent</div>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-2xl font-bold text-blue-600">{dashboardData.summary.timedOut}</div>
              <div className="text-sm text-slate-600">Timed Out</div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-slate-200 rounded-lg p-1 mb-6 inline-flex">
          <button
            onClick={() => setActiveTab("activity")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-colors ${
              activeTab === "activity"
                ? "bg-white text-slate-900 shadow"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Activity className="h-4 w-4" />
            Activity Log
          </button>
          
          <button
            onClick={() => setActiveTab("students")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-colors ${
              activeTab === "students"
                ? "bg-white text-slate-900 shadow"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Users className="h-4 w-4" />
            Students
          </button>
        </div>

        {/* Content */}
        <div className="bg-white rounded-lg shadow-lg">
          {activeTab === "activity" ? (
            <div className="p-6">
              <h2 className="text-2xl font-bold text-slate-900 mb-4 font-['Poppins']">
                Today's Activity Log
              </h2>
              
              {!dashboardData ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                </div>
              ) : dashboardData.attendanceLogs.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="font-['PT_Sans']">No attendance records for today</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 font-medium text-slate-600 font-['PT_Sans']">Student</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-600 font-['PT_Sans']">Grade & Section</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-600 font-['PT_Sans']">Time In</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-600 font-['PT_Sans']">Time Out</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-600 font-['PT_Sans']">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboardData.attendanceLogs.map((log) => (
                        <tr key={log._id} className="border-b hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              {log.student?.photoUrl ? (
                                <img
                                  src={log.student.photoUrl}
                                  alt={log.student.fullName}
                                  className="w-10 h-10 rounded-full"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                                  <UserCheck className="h-5 w-5 text-slate-400" />
                                </div>
                              )}
                              <span className="font-medium font-['PT_Sans']">
                                {log.student?.fullName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-['PT_Sans']">
                            Grade {log.student?.grade} - {log.student?.section}
                          </td>
                          <td className="py-3 px-4 font-['PT_Sans']">
                            {log.timeIn ? formatTime(log.timeIn) : "-"}
                          </td>
                          <td className="py-3 px-4 font-['PT_Sans']">
                            {log.timeOut ? formatTime(log.timeOut) : "-"}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(log.status || "")}`}>
                              {log.status === "A" ? (
                                <>
                                  <Clock className="h-3 w-3" />
                                  {getStatusDisplay(log.status)}
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3 w-3" />
                                  {getStatusDisplay(log.status || "")}
                                </>
                              )}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="p-6">
              <h2 className="text-2xl font-bold text-slate-900 mb-4 font-['Poppins']">
                All Students
              </h2>
              
              {!dashboardData ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                </div>
              ) : dashboardData.students.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="font-['PT_Sans']">No students registered</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 font-medium text-slate-600 font-['PT_Sans']">Student</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-600 font-['PT_Sans']">LRN</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-600 font-['PT_Sans']">Grade & Section</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-600 font-['PT_Sans']">Student ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboardData.students.map((student) => (
                        <tr key={student._id} className="border-b hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              {student.photoUrl ? (
                                <img
                                  src={student.photoUrl}
                                  alt={student.fullName}
                                  className="w-10 h-10 rounded-full"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                                  <UserCheck className="h-5 w-5 text-slate-400" />
                                </div>
                              )}
                              <span className="font-medium font-['PT_Sans']">
                                {student.fullName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-['PT_Sans']">
                            {student.qrCode}
                          </td>
                          <td className="py-3 px-4 font-['PT_Sans']">
                            Grade {student.grade} - {student.section}
                          </td>
                          <td className="py-3 px-4 font-['Source_Code_Pro'] text-sm text-slate-500">
                            {student._id}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { ConvexError } from "convex/values";

// Helper function to calculate status based on timeIn using Philippine timezone
function calculateStatus(timeIn: number): "P" | "L" {
  // Convert to Philippine timezone (UTC+8)
  const philippineOffset = 8 * 60 * 60 * 1000; // 8 hours in milliseconds
  const philippineTime = new Date(timeIn + philippineOffset);
  
  // Get time components in Philippine timezone
  const hours = philippineTime.getUTCHours();
  const minutes = philippineTime.getUTCMinutes();
  const seconds = philippineTime.getUTCSeconds();
  
  // Convert to total seconds since midnight for easy comparison
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;
  const cutoffSeconds = 12 * 3600 + 45 * 60 + 59; // 12:45:59 PM
  
  // Present: 00:00:00 - 12:45:59, Late: 12:46:00 - 23:59:59
  return totalSeconds <= cutoffSeconds ? "P" : "L";
}

// Scan QR code with adviser session validation and mode selection
export const scanQrCode = mutation({
  args: {
    studentId: v.id("students"),
    sessionToken: v.string(),
    deviceId: v.string(),
    mode: v.union(v.literal("timein"), v.literal("timeout")),
  },
  handler: async (ctx, args) => {
    // Verify adviser session first
    const session = await ctx.db
      .query("adviserSessions")
      .withIndex("by_session_token", (q) => q.eq("sessionToken", args.sessionToken))
      .first();

    if (!session || !session.isActive || session.deviceId !== args.deviceId) {
      throw new ConvexError("No valid adviser session. Please log in first.");
    }

    // Check if session is expired (24 hours)
    const now = Date.now();
    const sessionAge = now - session.lastActiveAt;
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours

    if (sessionAge > maxAge) {
      await ctx.db.patch(session._id, { isActive: false });
      throw new ConvexError("Session expired. Please log in again.");
    }

    // Update session activity
    await ctx.db.patch(session._id, { lastActiveAt: now });

    // Get adviser info
    const adviser = await ctx.db.get(session.adviserId);
    if (!adviser || !adviser.isActive) {
      throw new ConvexError("Invalid adviser account.");
    }

    // Find student by ID
    const student = await ctx.db.get(args.studentId);
    if (!student) {
      throw new ConvexError("Student not found");
    }

    // Get today's date in YYYY-MM-DD format using Philippine timezone
    const philippineOffset = 8 * 60 * 60 * 1000; // UTC+8
    const philippineDate = new Date(Date.now() + philippineOffset);
    const today = philippineDate.toISOString().split('T')[0];

    // Check if student already has attendance record for today
    const existingAttendance = await ctx.db
      .query("attendance")
      .withIndex("by_student_and_date", (q) => 
        q.eq("studentId", args.studentId).eq("date", today)
      )
      .first();

    const currentTime = Date.now();

    if (args.mode === "timein") {
      if (existingAttendance && existingAttendance.timeIn) {
        throw new ConvexError("Student has already timed in today");
      }

      // Calculate status based on current time
      const status = calculateStatus(currentTime);
      const isLate = status === "L";

      if (existingAttendance) {
        // Update existing record
        await ctx.db.patch(existingAttendance._id, {
          timeIn: currentTime,
          status,
          adviserId: session.adviserId,
        });
      } else {
        // Create new record
        await ctx.db.insert("attendance", {
          studentId: args.studentId,
          date: today,
          timeIn: currentTime,
          status,
          adviserId: session.adviserId,
        });
      }

      return {
        action: "timein" as const,
        student: {
          _id: student._id,
          fullName: student.fullName,
          grade: student.grade,
          section: student.section,
          photoUrl: student.photoUrl,
        },
        timeIn: currentTime,
        status,
        isLate,
      };
    } else if (args.mode === "timeout") {
      if (!existingAttendance || !existingAttendance.timeIn) {
        throw new ConvexError("Student must time in first before timing out");
      }

      if (existingAttendance.timeOut) {
        throw new ConvexError("Student has already timed out today");
      }

      // Update with timeout
      await ctx.db.patch(existingAttendance._id, {
        timeOut: currentTime,
      });

      return {
        action: "timeout" as const,
        student: {
          _id: student._id,
          fullName: student.fullName,
          grade: student.grade,
          section: student.section,
          photoUrl: student.photoUrl,
        },
        timeOut: currentTime,
        status: existingAttendance.status,
      };
    }

    throw new ConvexError("Invalid scan mode");
  },
});

// Get attendance records with adviser info
export const getAttendanceRecords = query({
  args: {
    date: v.optional(v.string()),
    studentId: v.optional(v.id("students")),
  },
  handler: async (ctx, args) => {
    const records = args.date 
      ? await ctx.db
          .query("attendance")
          .withIndex("by_date", (q) => q.eq("date", args.date!))
          .collect()
      : await ctx.db.query("attendance").collect();

    // Get student and adviser info for each record
    const enrichedRecords = await Promise.all(
      records.map(async (record) => {
        const student = await ctx.db.get(record.studentId);
        const adviser = await ctx.db.get(record.adviserId);
        
        // Recalculate status if timeIn exists and status is missing or incorrect
        let status = record.status;
        if (record.timeIn && (!status || (record.isLate !== undefined && !status))) {
          status = calculateStatus(record.timeIn);
        }
        
        return {
          ...record,
          status,
          student: student ? {
            fullName: student.fullName,
            grade: student.grade,
            section: student.section,
            photoUrl: student.photoUrl,
          } : null,
          adviser: adviser ? {
            fullName: adviser.fullName,
            username: adviser.username,
          } : null,
        };
      })
    );

    if (args.studentId) {
      return enrichedRecords.filter(record => record.studentId === args.studentId);
    }

    return enrichedRecords;
  },
});

// Get today's attendance summary
export const getTodayAttendance = query({
  args: {},
  handler: async (ctx) => {
    // Get today's date in Philippine timezone
    const philippineOffset = 8 * 60 * 60 * 1000; // UTC+8
    const philippineDate = new Date(Date.now() + philippineOffset);
    const today = philippineDate.toISOString().split('T')[0];
    
    const records = await ctx.db
      .query("attendance")
      .withIndex("by_date", (q) => q.eq("date", today))
      .collect();

    const totalStudents = await ctx.db.query("students").collect();
    
    // Recalculate status for each record if needed
    const correctedRecords = records.map(record => {
      let status = record.status;
      if (record.timeIn && (!status || (record.isLate !== undefined && !status))) {
        status = calculateStatus(record.timeIn);
      }
      return { ...record, status };
    });
    
    const present = correctedRecords.filter(r => r.status === "P").length;
    const late = correctedRecords.filter(r => r.status === "L").length;
    const timedOut = correctedRecords.filter(r => r.timeOut).length;
    const absent = totalStudents.length - present - late;

    return {
      total: totalStudents.length,
      present,
      late,
      timedOut,
      absent,
    };
  },
});

// Migration function to fix all existing attendance records
export const fixAllAttendanceRecords = mutation({
  args: {},
  handler: async (ctx) => {
    const records = await ctx.db.query("attendance").collect();
    let fixed = 0;
    
    for (const record of records) {
      if (record.timeIn) {
        const correctStatus = calculateStatus(record.timeIn);
        
        // Update if status is missing or incorrect
        if (record.status !== correctStatus) {
          await ctx.db.patch(record._id, { 
            status: correctStatus,
            // Clear legacy isLate field if it exists
            isLate: undefined,
          });
          fixed++;
        }
      }
    }
    
    return { 
      fixed,
      message: `Fixed ${fixed} attendance records with correct status calculation`
    };
  },
});

// Delete today's attendance session
export const deleteTodayAttendanceSession = mutation({
  args: {},
  handler: async (ctx) => {
    // Get today's date in Philippine timezone
    const philippineOffset = 8 * 60 * 60 * 1000; // UTC+8
    const philippineDate = new Date(Date.now() + philippineOffset);
    const today = philippineDate.toISOString().split('T')[0];
    
    const records = await ctx.db
      .query("attendance")
      .withIndex("by_date", (q) => q.eq("date", today))
      .collect();

    let deleted = 0;
    for (const record of records) {
      await ctx.db.delete(record._id);
      deleted++;
    }
    
    return { 
      deleted,
      message: `Deleted ${deleted} attendance records for today (${today})`
    };
  },
});

// Archive today's session and start new one
export const archiveTodaySession = mutation({
  args: {},
  handler: async (ctx) => {
    // Get today's date in Philippine timezone
    const philippineOffset = 8 * 60 * 60 * 1000; // UTC+8
    const philippineDate = new Date(Date.now() + philippineOffset);
    const today = philippineDate.toISOString().split('T')[0];
    const archiveTimestamp = Date.now();
    
    const records = await ctx.db
      .query("attendance")
      .withIndex("by_date", (q) => q.eq("date", today))
      .collect();

    let archived = 0;
    for (const record of records) {
      // Update the record to mark it as archived
      await ctx.db.patch(record._id, {
        archived: true,
        archivedAt: archiveTimestamp,
      });
      archived++;
    }
    
    return { 
      archived,
      message: `Archived ${archived} attendance records for today. Ready for new session.`
    };
  },
});

// Legacy migration function (kept for backward compatibility)
export const migrateAttendanceRecords = mutation({
  args: {},
  handler: async (ctx) => {
    const records = await ctx.db.query("attendance").collect();
    let updated = 0;
    
    for (const record of records) {
      if (record.timeIn && !record.status) {
        const status = calculateStatus(record.timeIn);
        await ctx.db.patch(record._id, { status });
        updated++;
      }
    }
    
    return { updated };
  },
});

// Legacy fix function (kept for backward compatibility)
export const fixLateRecords = mutation({
  args: {},
  handler: async (ctx) => {
    const records = await ctx.db.query("attendance").collect();
    let fixed = 0;
    
    for (const record of records) {
      if (record.timeIn && record.status) {
        const correctStatus = calculateStatus(record.timeIn);
        
        if (record.status !== correctStatus) {
          await ctx.db.patch(record._id, { status: correctStatus });
          fixed++;
        }
      }
    }
    
    return { fixed };
  },
});

// Get dashboard data with alphabetical sorting and corrected status
export const getDashboardData = query({
  args: {},
  handler: async (ctx) => {
    // Get today's date in Philippine timezone
    const philippineOffset = 8 * 60 * 60 * 1000; // UTC+8
    const philippineDate = new Date(Date.now() + philippineOffset);
    const today = philippineDate.toISOString().split('T')[0];
    
    const attendanceRecords = await ctx.db
      .query("attendance")
      .withIndex("by_date", (q) => q.eq("date", today))
      .collect();

    // Filter out archived records for current session view
    const activeRecords = attendanceRecords.filter(record => !record.archived);

    const allStudents = await ctx.db.query("students").collect();

    // Create a map of student attendance records with corrected status
    const attendanceMap = new Map();
    for (const record of activeRecords) {
      let status = record.status;
      if (record.timeIn && (!status || (record.isLate !== undefined && !status))) {
        status = calculateStatus(record.timeIn);
      }
      attendanceMap.set(record.studentId, { ...record, status });
    }

    // Enrich all students with attendance info (including absent students)
    const enrichedLogs = await Promise.all(
      allStudents.map(async (student) => {
        const attendanceRecord = attendanceMap.get(student._id);
        
        if (attendanceRecord) {
          return {
            ...attendanceRecord,
            student: {
              fullName: student.fullName,
              grade: student.grade,
              section: student.section,
              photoUrl: student.photoUrl,
            },
          };
        } else {
          // Student is absent
          return {
            _id: `absent_${student._id}`,
            studentId: student._id,
            date: today,
            status: "A", // Absent
            student: {
              fullName: student.fullName,
              grade: student.grade,
              section: student.section,
              photoUrl: student.photoUrl,
            },
          };
        }
      })
    );

    // Sort alphabetically by student name
    enrichedLogs.sort((a, b) => 
      a.student?.fullName.localeCompare(b.student?.fullName || "") || 0
    );

    // Also sort students alphabetically
    const sortedStudents = [...allStudents].sort((a, b) => 
      a.fullName.localeCompare(b.fullName)
    );

    // Calculate summary with corrected records
    const correctedRecords = Array.from(attendanceMap.values());
    
    return {
      attendanceLogs: enrichedLogs,
      students: sortedStudents,
      summary: {
        total: allStudents.length,
        present: correctedRecords.filter(r => r.status === "P").length,
        late: correctedRecords.filter(r => r.status === "L").length,
        timedOut: correctedRecords.filter(r => r.timeOut).length,
        absent: allStudents.length - correctedRecords.length,
      },
    };
  },
});

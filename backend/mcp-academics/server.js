/**
 * MCP Academics Server — Port 4004
 * Handles: timetables, exam schedules, academic deadlines, handbook
 */

const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ── Mock Data ──────────────────────────────────────────────────────────────
const TIMETABLE = {
  "CSE-3A": {
    Monday: [
      { time: "9:00-10:00", subject: "Data Structures & Algorithms", faculty: "Dr. Sharma", room: "301" },
      { time: "10:00-11:00", subject: "Computer Networks", faculty: "Dr. Rao", room: "302" },
      { time: "11:00-12:00", subject: "Operating Systems", faculty: "Prof. Mehta", room: "301" },
      { time: "2:00-4:00", subject: "OS Lab", faculty: "Prof. Mehta", room: "Lab 101" },
    ],
    Tuesday: [
      { time: "9:00-10:00", subject: "Database Management Systems", faculty: "Dr. Verma", room: "303" },
      { time: "10:00-12:00", subject: "DSA Lab", faculty: "Dr. Sharma", room: "Lab 102" },
      { time: "2:00-3:00", subject: "Software Engineering", faculty: "Prof. Singh", room: "301" },
      { time: "3:00-4:00", subject: "Computer Networks", faculty: "Dr. Rao", room: "301" },
    ],
    Wednesday: [
      { time: "9:00-10:00", subject: "Operating Systems", faculty: "Prof. Mehta", room: "301" },
      { time: "10:00-11:00", subject: "Data Structures & Algorithms", faculty: "Dr. Sharma", room: "302" },
      { time: "11:00-12:00", subject: "DBMS", faculty: "Dr. Verma", room: "302" },
      { time: "2:00-4:00", subject: "Networks Lab", faculty: "Dr. Rao", room: "Lab 103" },
    ],
    Thursday: [
      { time: "9:00-10:00", subject: "Software Engineering", faculty: "Prof. Singh", room: "303" },
      { time: "10:00-11:00", subject: "DBMS", faculty: "Dr. Verma", room: "301" },
      { time: "11:00-12:00", subject: "Elective — Machine Learning", faculty: "Dr. Pillai", room: "304" },
    ],
    Friday: [
      { time: "9:00-10:00", subject: "Computer Networks", faculty: "Dr. Rao", room: "302" },
      { time: "10:00-11:00", subject: "Software Engineering", faculty: "Prof. Singh", room: "301" },
      { time: "11:00-12:00", subject: "Data Structures & Algorithms", faculty: "Dr. Sharma", room: "303" },
      { time: "2:00-4:00", subject: "Project Lab", faculty: "Prof. Singh", room: "Lab 201" },
    ],
  },
};

const now = new Date();
const examD = (daysOffset) => {
  const dt = new Date(now);
  dt.setDate(dt.getDate() + daysOffset);
  return dt.toISOString().split("T")[0];
};

const EXAMS = [
  { id: "X001", subject: "Data Structures & Algorithms", date: examD(14), time: "9:00 AM", duration: "3 hours", room: "Exam Hall A", type: "Mid-Semester" },
  { id: "X002", subject: "Computer Networks", date: examD(16), time: "2:00 PM", duration: "3 hours", room: "Exam Hall B", type: "Mid-Semester" },
  { id: "X003", subject: "Operating Systems", date: examD(18), time: "9:00 AM", duration: "3 hours", room: "Exam Hall A", type: "Mid-Semester" },
  { id: "X004", subject: "DBMS", date: examD(20), time: "2:00 PM", duration: "3 hours", room: "Exam Hall C", type: "Mid-Semester" },
  { id: "X005", subject: "Software Engineering", date: examD(22), time: "9:00 AM", duration: "3 hours", room: "Exam Hall B", type: "Mid-Semester" },
];

const DEADLINES = [
  { id: "D001", title: "DSA Assignment 3 Submission", due: examD(3), subject: "Data Structures & Algorithms", type: "assignment" },
  { id: "D002", title: "Networks Lab Report", due: examD(5), subject: "Computer Networks", type: "lab-report" },
  { id: "D003", title: "Software Engineering Project Proposal", due: examD(7), subject: "Software Engineering", type: "project" },
  { id: "D004", title: "DBMS Mini-Project Submission", due: examD(10), subject: "DBMS", type: "project" },
  { id: "D005", title: "ML Elective Quiz 2", due: examD(4), subject: "Machine Learning", type: "quiz" },
];

const HANDBOOK = {
  attendance: {
    minimum: "75%",
    penalty: "Students below 75% will be debarred from appearing in end-semester exams.",
    grace: "Medical leave of up to 10 days per semester is exempt with documentation.",
  },
  grading: {
    scale: "10-point CGPA scale",
    breakdown: {
      "Mid-Semester": "30%",
      "End-Semester": "50%",
      "Lab & Assignments": "20%",
    },
    passing: "Minimum 40% in each component individually.",
  },
  supplementary: "Students who fail a subject may appear for supplementary exams conducted in July.",
  backlog: "Maximum 4 backlogs permitted to be promoted to the next year.",
};

// ── MCP Tool Definitions ───────────────────────────────────────────────────
const TOOLS = [
  {
    name: "get_timetable",
    description: "Get the class timetable for a section and day.",
    parameters: {
      type: "object",
      properties: {
        section: { type: "string", description: "Section code e.g. CSE-3A" },
        day: { type: "string", description: "Day of week e.g. Monday" },
      },
    },
  },
  {
    name: "get_exam_schedule",
    description: "Get upcoming exam dates and details.",
    parameters: {
      type: "object",
      properties: {
        subject: { type: "string", description: "Filter by subject name" },
        exam_type: { type: "string", description: "Mid-Semester or End-Semester" },
      },
    },
  },
  {
    name: "get_deadlines",
    description: "Get upcoming assignment and project deadlines.",
    parameters: {
      type: "object",
      properties: {
        days_ahead: { type: "number", description: "Deadlines within next N days" },
        subject: { type: "string", description: "Filter by subject" },
      },
    },
  },
  {
    name: "get_handbook_info",
    description: "Get academic handbook information: attendance policy, grading, backlog rules.",
    parameters: {
      type: "object",
      properties: {
        topic: { type: "string", enum: ["attendance", "grading", "supplementary", "backlog", "all"] },
      },
    },
  },
];

// ── Tool Handlers ──────────────────────────────────────────────────────────
function executeTool(name, params) {
  switch (name) {
    case "get_timetable": {
      const section = params.section || "CSE-3A";
      const sectionData = TIMETABLE[section];
      if (!sectionData) return { error: `Section ${section} not found` };
      if (params.day) {
        const day = params.day.charAt(0).toUpperCase() + params.day.slice(1).toLowerCase();
        return { section, day, classes: sectionData[day] || [] };
      }
      return { section, timetable: sectionData };
    }
    case "get_exam_schedule": {
      let exams = [...EXAMS];
      if (params.subject) exams = exams.filter((e) => e.subject.toLowerCase().includes(params.subject.toLowerCase()));
      if (params.exam_type) exams = exams.filter((e) => e.type === params.exam_type);
      return { exams, total: exams.length };
    }
    case "get_deadlines": {
      let deadlines = [...DEADLINES];
      if (params.subject) deadlines = deadlines.filter((d) => d.subject.toLowerCase().includes(params.subject.toLowerCase()));
      if (params.days_ahead) {
        const cutoff = new Date(now);
        cutoff.setDate(cutoff.getDate() + params.days_ahead);
        deadlines = deadlines.filter((d) => new Date(d.due) <= cutoff);
      }
      return { deadlines: deadlines.sort((a, b) => new Date(a.due) - new Date(b.due)), total: deadlines.length };
    }
    case "get_handbook_info": {
      const topic = params.topic || "all";
      if (topic === "all") return HANDBOOK;
      return { [topic]: HANDBOOK[topic] || "Topic not found" };
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// ── Routes ─────────────────────────────────────────────────────────────────
app.get("/mcp", (req, res) => {
  res.json({
    name: "campus-academics",
    version: "1.0.0",
    description: "Academic data: timetables, exams, deadlines, handbook",
    tools: TOOLS,
  });
});

app.post("/mcp/execute", (req, res) => {
  const { tool, parameters } = req.body;
  if (!tool) return res.status(400).json({ error: "Missing tool name" });
  const result = executeTool(tool, parameters || {});
  res.json({ tool, result, timestamp: new Date().toISOString() });
});

app.get("/summary", (req, res) => {
  const upcomingExams = EXAMS.slice(0, 3);
  const urgentDeadlines = DEADLINES.filter((d) => {
    const diff = new Date(d.due) - now;
    return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000;
  });
  const todayDay = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][now.getDay()];
  const todayClasses = TIMETABLE["CSE-3A"][todayDay] || [];
  res.json({
    source: "academics",
    todayClasses: todayClasses.length,
    nextExam: upcomingExams[0] || null,
    urgentDeadlines: urgentDeadlines.length,
    upcomingDeadlines: urgentDeadlines.slice(0, 3),
    examsCount: EXAMS.length,
  });
});

const PORT = 4004;
app.listen(PORT, () => console.log(`📖 Academics MCP running on port ${PORT}`));

/**
 * MCP Events Server — Port 4003
 * Handles: club events, workshops, fests, seminars, deadlines
 */

const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ── Mock Data ──────────────────────────────────────────────────────────────
const now = new Date();
const d = (daysOffset, h = 10, m = 0) => {
  const dt = new Date(now);
  dt.setDate(dt.getDate() + daysOffset);
  dt.setHours(h, m, 0, 0);
  return dt.toISOString();
};

const EVENTS = [
  {
    id: "E001", title: "TechFest 2026 — Opening Ceremony", club: "MARS", category: "festival",
    startTime: d(1, 10, 0), endTime: d(1, 12, 0), venue: "Main Auditorium",
    description: "Grand opening of the annual technical festival with keynote by alumni from Google.",
    registrationRequired: true, registrationLink: "https://mars.example.com/techfest", seatsLeft: 120,
    tags: ["technical", "fest", "keynote"],
  },
  {
    id: "E002", title: "Machine Learning Workshop — Hands-on", club: "MARS", category: "workshop",
    startTime: d(2, 14, 0), endTime: d(2, 17, 0), venue: "CS Lab 302",
    description: "Practical session on building your first neural network using PyTorch. Bring your laptop.",
    registrationRequired: true, registrationLink: "https://mars.example.com/mlworkshop", seatsLeft: 8,
    tags: ["ML", "workshop", "technical", "hands-on"],
  },
  {
    id: "E003", title: "Photography Club Exhibition", club: "Shutter Society", category: "exhibition",
    startTime: d(1, 9, 0), endTime: d(5, 18, 0), venue: "Arts Gallery, Block C",
    description: "Annual photo exhibition featuring works by students on the theme 'Urban Solitude'.",
    registrationRequired: false, seatsLeft: null,
    tags: ["arts", "photography", "exhibition"],
  },
  {
    id: "E004", title: "Hackathon — Code for Good", club: "Coding Club", category: "hackathon",
    startTime: d(4, 8, 0), endTime: d(5, 20, 0), venue: "Innovation Hub, Floor 3",
    description: "36-hour hackathon focused on social impact solutions. Teams of 2-4. ₹50,000 prize pool.",
    registrationRequired: true, registrationLink: "https://codeforgood.example.com", seatsLeft: 45,
    tags: ["hackathon", "coding", "prize", "team"],
  },
  {
    id: "E005", title: "Robotics Demo Day", club: "MARS", category: "demo",
    startTime: d(3, 15, 0), endTime: d(3, 18, 0), venue: "Robotics Lab, Block A",
    description: "Watch live demos of robots built by MARS members: line-following, drone, and arm projects.",
    registrationRequired: false, seatsLeft: null,
    tags: ["robotics", "demo", "MARS"],
  },
  {
    id: "E006", title: "Career Talk — FAANG Interview Prep", club: "Placement Cell", category: "talk",
    startTime: d(6, 17, 0), endTime: d(6, 19, 0), venue: "Seminar Hall 1",
    description: "Senior students who got placed at top companies share their preparation strategies.",
    registrationRequired: false, seatsLeft: null,
    tags: ["career", "placement", "talk"],
  },
  {
    id: "E007", title: "Debate Competition — Tech Ethics", club: "Literary Society", category: "competition",
    startTime: d(7, 10, 0), endTime: d(7, 13, 0), venue: "Seminar Hall 2",
    description: "Inter-department debate on AI regulation, digital privacy, and automation. Prizes for top 3 teams.",
    registrationRequired: true, registrationLink: "https://litsoc.example.com/debate", seatsLeft: 20,
    tags: ["debate", "ethics", "competition"],
  },
];

// ── MCP Tool Definitions ───────────────────────────────────────────────────
const TOOLS = [
  {
    name: "get_upcoming_events",
    description: "Get upcoming campus events, optionally filtered by category or days ahead.",
    parameters: {
      type: "object",
      properties: {
        category: { type: "string", description: "Filter by category: festival, workshop, hackathon, talk, competition, exhibition, demo" },
        days_ahead: { type: "number", description: "Only show events within the next N days" },
        club: { type: "string", description: "Filter by club name" },
        has_seats: { type: "boolean", description: "Only show events with seats still available" },
      },
    },
  },
  {
    name: "get_event_details",
    description: "Get full details of a specific event by ID.",
    parameters: {
      type: "object",
      properties: { event_id: { type: "string" } },
      required: ["event_id"],
    },
  },
  {
    name: "search_events",
    description: "Search events by keyword in title, description, or tags.",
    parameters: {
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
    },
  },
];

// ── Tool Handlers ──────────────────────────────────────────────────────────
function executeTool(name, params) {
  switch (name) {
    case "get_upcoming_events": {
      let events = EVENTS.filter((e) => new Date(e.startTime) > now);
      if (params.category) events = events.filter((e) => e.category === params.category);
      if (params.club) events = events.filter((e) => e.club.toLowerCase().includes(params.club.toLowerCase()));
      if (params.days_ahead) {
        const cutoff = new Date(now);
        cutoff.setDate(cutoff.getDate() + params.days_ahead);
        events = events.filter((e) => new Date(e.startTime) <= cutoff);
      }
      if (params.has_seats) events = events.filter((e) => e.seatsLeft === null || e.seatsLeft > 0);
      return { events, total: events.length };
    }
    case "get_event_details":
      return EVENTS.find((e) => e.id === params.event_id) || { error: "Event not found" };
    case "search_events": {
      const q = (params.query || "").toLowerCase();
      const events = EVENTS.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.tags.some((t) => t.toLowerCase().includes(q))
      );
      return { events, total: events.length };
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// ── Routes ─────────────────────────────────────────────────────────────────
app.get("/mcp", (req, res) => {
  res.json({
    name: "campus-events",
    version: "1.0.0",
    description: "Campus events: clubs, workshops, fests, seminars",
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
  const upcoming = EVENTS.filter((e) => new Date(e.startTime) > now);
  const nextWeek = upcoming.filter((e) => {
    const diff = new Date(e.startTime) - now;
    return diff < 7 * 24 * 60 * 60 * 1000;
  });
  res.json({
    source: "events",
    upcomingTotal: upcoming.length,
    thisWeek: nextWeek.length,
    nextEvent: upcoming[0] || null,
    featured: upcoming.slice(0, 3),
  });
});

const PORT = 4003;
app.listen(PORT, () => console.log(`🎉 Events MCP running on port ${PORT}`));

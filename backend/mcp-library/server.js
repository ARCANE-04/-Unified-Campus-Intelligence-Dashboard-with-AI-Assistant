/**
 * MCP Library Server — Port 4001
 * Handles: book availability, study room bookings, library hours
 */

const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ── Mock Data ──────────────────────────────────────────────────────────────
const BOOKS = [
  { id: "B001", title: "Introduction to Algorithms", author: "CLRS", available: 3, total: 5, location: "Shelf A-12", genre: "Computer Science" },
  { id: "B002", title: "Clean Code", author: "Robert C. Martin", available: 0, total: 3, location: "Shelf A-14", genre: "Computer Science" },
  { id: "B003", title: "The Pragmatic Programmer", author: "Hunt & Thomas", available: 2, total: 4, location: "Shelf A-15", genre: "Computer Science" },
  { id: "B004", title: "Design Patterns", author: "Gang of Four", available: 1, total: 2, location: "Shelf B-03", genre: "Computer Science" },
  { id: "B005", title: "Sapiens", author: "Yuval Noah Harari", available: 4, total: 6, location: "Shelf C-07", genre: "History" },
  { id: "B006", title: "Atomic Habits", author: "James Clear", available: 2, total: 4, location: "Shelf D-01", genre: "Self-Help" },
  { id: "B007", title: "Deep Learning", author: "Goodfellow et al.", available: 1, total: 3, location: "Shelf A-20", genre: "AI/ML" },
  { id: "B008", title: "Pattern Recognition and Machine Learning", author: "Bishop", available: 0, total: 2, location: "Shelf A-21", genre: "AI/ML" },
  { id: "B009", title: "The Feynman Lectures", author: "Richard Feynman", available: 3, total: 3, location: "Shelf E-04", genre: "Physics" },
  { id: "B010", title: "Operating System Concepts", author: "Silberschatz", available: 2, total: 5, location: "Shelf A-08", genre: "Computer Science" },
];

const STUDY_ROOMS = [
  { id: "SR-01", name: "Collaboration Hub A", capacity: 8, floor: 2, hasProjector: true, hasWhiteboard: true, availableSlots: ["10:00", "14:00", "16:00"] },
  { id: "SR-02", name: "Quiet Study Room B", capacity: 4, floor: 1, hasProjector: false, hasWhiteboard: true, availableSlots: ["09:00", "11:00", "13:00", "15:00"] },
  { id: "SR-03", name: "Tech Lab C", capacity: 12, floor: 3, hasProjector: true, hasWhiteboard: true, availableSlots: ["10:00", "12:00"] },
  { id: "SR-04", name: "Discussion Pod D", capacity: 6, floor: 2, hasProjector: false, hasWhiteboard: false, availableSlots: ["09:00", "11:00", "14:00", "16:00", "17:00"] },
];

const HOURS = {
  weekdays: "7:30 AM – 11:00 PM",
  saturday: "9:00 AM – 8:00 PM",
  sunday: "10:00 AM – 6:00 PM",
  specialNote: "Extended hours during exam week: 24/7",
};

// ── MCP Tool Definitions ───────────────────────────────────────────────────
const TOOLS = [
  {
    name: "search_books",
    description: "Search for books by title, author, or genre. Returns availability and location.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search term (title, author, or genre)" },
        available_only: { type: "boolean", description: "If true, only return books currently available" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_study_rooms",
    description: "Get available study rooms with their capacity, features, and time slots.",
    parameters: {
      type: "object",
      properties: {
        min_capacity: { type: "number", description: "Minimum number of seats required" },
        needs_projector: { type: "boolean", description: "Filter rooms with projector" },
      },
    },
  },
  {
    name: "get_library_hours",
    description: "Get current library operating hours.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "get_book_by_id",
    description: "Get detailed info about a specific book by its ID.",
    parameters: {
      type: "object",
      properties: { book_id: { type: "string" } },
      required: ["book_id"],
    },
  },
];

// ── Tool Handlers ──────────────────────────────────────────────────────────
function executeTool(name, params) {
  switch (name) {
    case "search_books": {
      const q = (params.query || "").toLowerCase();
      let results = BOOKS.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.genre.toLowerCase().includes(q)
      );
      if (params.available_only) results = results.filter((b) => b.available > 0);
      return { books: results, total: results.length };
    }
    case "get_study_rooms": {
      let rooms = [...STUDY_ROOMS];
      if (params.min_capacity) rooms = rooms.filter((r) => r.capacity >= params.min_capacity);
      if (params.needs_projector) rooms = rooms.filter((r) => r.hasProjector);
      return { rooms, total: rooms.length };
    }
    case "get_library_hours":
      return HOURS;
    case "get_book_by_id":
      return BOOKS.find((b) => b.id === params.book_id) || { error: "Book not found" };
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// ── Routes ─────────────────────────────────────────────────────────────────
// MCP manifest
app.get("/mcp", (req, res) => {
  res.json({
    name: "campus-library",
    version: "1.0.0",
    description: "Campus library data: books, study rooms, and hours",
    tools: TOOLS,
  });
});

// Tool execution
app.post("/mcp/execute", (req, res) => {
  const { tool, parameters } = req.body;
  if (!tool) return res.status(400).json({ error: "Missing tool name" });
  const result = executeTool(tool, parameters || {});
  res.json({ tool, result, timestamp: new Date().toISOString() });
});

// Dashboard summary (quick widget data)
app.get("/summary", (req, res) => {
  const availableBooks = BOOKS.filter((b) => b.available > 0).length;
  const totalRoomSlots = STUDY_ROOMS.reduce((acc, r) => acc + r.availableSlots.length, 0);
  res.json({
    source: "library",
    availableBooks,
    totalBooks: BOOKS.length,
    availableRoomSlots: totalRoomSlots,
    hours: HOURS.weekdays,
    featuredBooks: BOOKS.filter((b) => b.available > 0).slice(0, 3),
  });
});

const PORT = 4001;
app.listen(PORT, () => console.log(`📚 Library MCP running on port ${PORT}`));

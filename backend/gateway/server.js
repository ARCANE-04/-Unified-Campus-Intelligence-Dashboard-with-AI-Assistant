/**
 * API Gateway — Port 4000
 * - Aggregates MCP server summaries for dashboard widgets
 * - Routes AI chat queries to Google Gemini with MCP tool definitions
 * - Streams AI responses back to frontend via SSE
 */

const express = require("express");
const cors = require("cors");
const fetch = (...args) => import("node-fetch").then(({ default: f }) => f(...args));
require("dotenv").config();

const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json());

// Gemini model — free-tier compatible models on the Generative Language API
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

// ── MCP Server Registry ────────────────────────────────────────────────────
const MCP_SERVERS = {
  library: { url: process.env.MCP_LIBRARY_URL || "http://localhost:4001", name: "campus-library" },
  cafeteria: { url: process.env.MCP_CAFETERIA_URL || "http://localhost:4002", name: "campus-cafeteria" },
  events: { url: process.env.MCP_EVENTS_URL || "http://localhost:4003", name: "campus-events" },
  academics: { url: process.env.MCP_ACADEMICS_URL || "http://localhost:4004", name: "campus-academics" },
};

// ── Helper: call an MCP server ─────────────────────────────────────────────
async function callMCP(serverKey, tool, parameters) {
  const server = MCP_SERVERS[serverKey];
  if (!server) throw new Error(`Unknown MCP server: ${serverKey}`);
  const res = await fetch(`${server.url}/mcp/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tool, parameters }),
  });
  const json = await res.json();
  return json.result;
}

async function getMCPSummary(serverKey) {
  try {
    const server = MCP_SERVERS[serverKey];
    const res = await fetch(`${server.url}/summary`);
    return await res.json();
  } catch {
    return { source: serverKey, error: "Server unavailable" };
  }
}

// ── Gemini Tool Definitions (combining all MCP tools) ──────────────────────
// Gemini function declarations use `parameters` (JSON Schema) instead of `input_schema`.
// A tool with an empty `properties: {}` object must omit `parameters` entirely or
// Gemini's API rejects it, so empty-arg tools get `parameters: { type: "object", properties: {} }`
// which Gemini does accept (unlike a fully-omitted parameters field combined with others).
const GEMINI_TOOLS = [
  {
    functionDeclarations: [
      // Library
      {
        name: "library__search_books",
        description: "Search campus library books by title, author, or genre. Returns availability and shelf location.",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "Title, author, or genre" },
            available_only: { type: "boolean", description: "Only return currently available books" },
          },
          required: ["query"],
        },
      },
      {
        name: "library__get_study_rooms",
        description: "Get available study rooms on campus with capacity, features (projector/whiteboard), and time slots.",
        parameters: {
          type: "object",
          properties: {
            min_capacity: { type: "number", description: "Minimum seat capacity needed" },
            needs_projector: { type: "boolean" },
          },
        },
      },
      {
        name: "library__get_library_hours",
        description: "Get campus library operating hours.",
        parameters: { type: "object", properties: {} },
      },
      // Cafeteria
      {
        name: "cafeteria__get_todays_menu",
        description: "Get today's cafeteria menu. Can filter by meal (breakfast/lunch/dinner) and dietary preference (veg/non-veg/egg/healthy).",
        parameters: {
          type: "object",
          properties: {
            meal: { type: "string", enum: ["breakfast", "lunch", "dinner", "all"] },
            dietary_filter: { type: "string", enum: ["veg", "non-veg", "egg", "healthy", "all"] },
          },
        },
      },
      {
        name: "cafeteria__get_cafeteria_hours",
        description: "Get cafeteria meal timings for breakfast, lunch, snacks, and dinner.",
        parameters: { type: "object", properties: {} },
      },
      {
        name: "cafeteria__get_weekly_specials",
        description: "Get information about weekly special dishes at the cafeteria.",
        parameters: { type: "object", properties: {} },
      },
      // Events
      {
        name: "events__get_upcoming_events",
        description: "Get upcoming campus events — clubs, workshops, fests, hackathons, talks. Can filter by category, club, or days ahead.",
        parameters: {
          type: "object",
          properties: {
            category: { type: "string", description: "festival, workshop, hackathon, talk, competition, exhibition, demo" },
            days_ahead: { type: "number", description: "Only events within next N days" },
            club: { type: "string" },
            has_seats: { type: "boolean", description: "Only events with open registrations" },
          },
        },
      },
      {
        name: "events__search_events",
        description: "Search campus events by keyword.",
        parameters: {
          type: "object",
          properties: { query: { type: "string" } },
          required: ["query"],
        },
      },
      // Academics
      {
        name: "academics__get_timetable",
        description: "Get the class timetable for a section. Default section is CSE-3A.",
        parameters: {
          type: "object",
          properties: {
            section: { type: "string", description: "Section code e.g. CSE-3A" },
            day: { type: "string", description: "Day of week e.g. Monday" },
          },
        },
      },
      {
        name: "academics__get_exam_schedule",
        description: "Get upcoming exam dates and venues.",
        parameters: {
          type: "object",
          properties: {
            subject: { type: "string" },
            exam_type: { type: "string", enum: ["Mid-Semester", "End-Semester"] },
          },
        },
      },
      {
        name: "academics__get_deadlines",
        description: "Get upcoming assignment and project submission deadlines.",
        parameters: {
          type: "object",
          properties: {
            days_ahead: { type: "number" },
            subject: { type: "string" },
          },
        },
      },
      {
        name: "academics__get_handbook_info",
        description: "Get academic handbook info: attendance policy, grading breakdown, supplementary exams, backlog rules.",
        parameters: {
          type: "object",
          properties: {
            topic: { type: "string", enum: ["attendance", "grading", "supplementary", "backlog", "all"] },
          },
        },
      },
    ],
  },
];

// ── Route tool name back to MCP server ────────────────────────────────────
async function executeMCPTool(toolName, toolInput) {
  const [serverKey, ...toolParts] = toolName.split("__");
  const mcpTool = toolParts.join("__");
  return await callMCP(serverKey, mcpTool, toolInput);
}

// ── Dashboard Summary ──────────────────────────────────────────────────────
app.get("/api/dashboard", async (req, res) => {
  const [library, cafeteria, events, academics] = await Promise.all([
    getMCPSummary("library"),
    getMCPSummary("cafeteria"),
    getMCPSummary("events"),
    getMCPSummary("academics"),
  ]);
  res.json({ library, cafeteria, events, academics, fetchedAt: new Date().toISOString() });
});

// ── AI Chat (streaming via SSE) ────────────────────────────────────────────
app.post("/api/chat", async (req, res) => {
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "messages array required" });
  }

  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: "GEMINI_API_KEY not configured" });
  }

  // ── Set up SSE ─────────────────────────────────────────────────────────
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("X-Accel-Buffering", "no"); // disable proxy buffering (nginx etc.)
  // BUG FIX: headers + the first bytes must be flushed immediately, otherwise
  // Node buffers the SSE stream and the frontend reader never receives any
  // chunks until res.end(), so the UI shows nothing until the whole reply is done.
  res.flushHeaders();

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    // Force the chunk out immediately instead of waiting for Node's internal buffer.
    if (typeof res.flush === "function") res.flush();
  };

  const systemPrompt = `You are CampusAI, the intelligent assistant for a university campus dashboard. 
You help students find information about:
- Library: book availability, study rooms, hours
- Cafeteria: today's menu, meal times, dietary preferences, weekly specials
- Events: upcoming club events, workshops, hackathons, fests, tech talks
- Academics: class timetable, exam schedules, assignment deadlines, handbook rules

Always use the available tools to fetch real-time data before answering. 
Be concise and student-friendly. Format your responses clearly.
When you fetch data from multiple sources, clearly label which source each piece of information comes from.
Today's date: ${new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}`;

  // ── Convert incoming {role: "user"|"assistant", content: string}[] history
  //    into Gemini's {role: "user"|"model", parts: [...]}[] format.
  //    BUG FIX: the previous code passed Anthropic-shaped roles/content straight
  //    to the model API, which Gemini rejects ("assistant" is not a valid role
  //    and plain `content` strings are not a valid `parts` array).
  const conversationContents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  // Agentic tool-use loop
  let iterations = 0;
  const MAX_ITERATIONS = 5;

  try {
    while (iterations < MAX_ITERATIONS) {
      iterations++;

      const apiBody = {
        contents: conversationContents,
        systemInstruction: { role: "system", parts: [{ text: systemPrompt }] },
        tools: GEMINI_TOOLS,
        generationConfig: { maxOutputTokens: 1024 },
      };

      const apiRes = await fetch(
        `${GEMINI_API_BASE}/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(apiBody),
        }
      );

      const data = await apiRes.json();

      if (!apiRes.ok) {
        sendEvent("error", { message: data.error?.message || "Gemini API error" });
        res.end();
        return;
      }

      const candidate = data.candidates?.[0];
      const parts = candidate?.content?.parts || [];

      // BUG FIX: Gemini can return an empty/blocked response (e.g. safety
      // filters, MAX_TOKENS with no parts). Previously this would silently
      // crash on `data.content` (undefined) and the UI would show nothing.
      if (parts.length === 0) {
        if (candidate?.finishReason && candidate.finishReason !== "STOP") {
          sendEvent("error", { message: `Gemini stopped early: ${candidate.finishReason}` });
        } else {
          sendEvent("text", { text: "Sorry, I couldn't generate a response. Please try again." });
        }
        break;
      }

      const functionCalls = [];
      let textOut = "";

      for (const part of parts) {
        if (part.text) {
          textOut += part.text;
        } else if (part.functionCall) {
          functionCalls.push(part.functionCall);
        }
      }

      if (textOut) {
        sendEvent("text", { text: textOut });
      }
      for (const fc of functionCalls) {
        sendEvent("tool_call", { tool: fc.name, input: fc.args || {} });
      }

      // If no function calls, the model has produced its final answer.
      if (functionCalls.length === 0) {
        break;
      }

      // Execute each tool call against the matching MCP server.
      const functionResponseParts = [];
      for (const fc of functionCalls) {
        try {
          const result = await executeMCPTool(fc.name, fc.args || {});
          sendEvent("tool_result", { tool: fc.name, result });
          functionResponseParts.push({
            functionResponse: {
              name: fc.name,
              response: { result },
            },
          });
        } catch (err) {
          functionResponseParts.push({
            functionResponse: {
              name: fc.name,
              response: { error: err.message },
            },
          });
        }
      }

      // Append the model's function-call turn and our function-response turn,
      // then loop back so Gemini can produce the final natural-language answer.
      conversationContents.push({
        role: "model",
        parts: parts.map((p) => (p.functionCall ? { functionCall: p.functionCall } : { text: p.text })),
      });
      conversationContents.push({ role: "user", parts: functionResponseParts });
    }

    sendEvent("done", { message: "Stream complete" });
    res.end();
  } catch (err) {
    console.error("Gateway error:", err);
    sendEvent("error", { message: err.message });
    res.end();
  }
});

// ── Direct MCP execution (for frontend debugging) ─────────────────────────
app.post("/api/mcp/:server/execute", async (req, res) => {
  const { server } = req.params;
  const { tool, parameters } = req.body;
  try {
    const result = await callMCP(server, tool, parameters);
    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", servers: Object.keys(MCP_SERVERS), timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Gateway running on port ${PORT}`);
  console.log(`   MCP servers: ${Object.keys(MCP_SERVERS).join(", ")}`);
});

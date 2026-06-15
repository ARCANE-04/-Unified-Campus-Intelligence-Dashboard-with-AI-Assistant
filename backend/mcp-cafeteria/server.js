/**
 * MCP Cafeteria Server — Port 4002
 * Handles: daily menu, dietary filters, meal times, specials
 */

const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ── Mock Data ──────────────────────────────────────────────────────────────
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const today = DAYS[new Date().getDay()];

const MENU = {
  Monday: {
    breakfast: [
      { id: "M001", name: "Masala Dosa", price: 35, tags: ["veg", "south-indian"], calories: 320 },
      { id: "M002", name: "Idli Sambar (4 pc)", price: 25, tags: ["veg", "south-indian", "healthy"], calories: 200 },
      { id: "M003", name: "Bread Omelette", price: 30, tags: ["egg", "protein"], calories: 280 },
    ],
    lunch: [
      { id: "M010", name: "Rajma Chawal", price: 60, tags: ["veg", "protein"], calories: 520 },
      { id: "M011", name: "Chicken Biryani", price: 90, tags: ["non-veg", "special"], calories: 650 },
      { id: "M012", name: "Paneer Butter Masala + Roti", price: 75, tags: ["veg", "protein"], calories: 580 },
      { id: "M013", name: "Dal Tadka + Rice", price: 50, tags: ["veg", "healthy"], calories: 420 },
    ],
    dinner: [
      { id: "M020", name: "Aloo Paratha + Curd", price: 40, tags: ["veg"], calories: 380 },
      { id: "M021", name: "Mixed Veg Curry + Chapati", price: 55, tags: ["veg", "healthy"], calories: 400 },
      { id: "M022", name: "Egg Curry + Rice", price: 65, tags: ["egg"], calories: 480 },
    ],
  },
  Tuesday: {
    breakfast: [
      { id: "T001", name: "Poha", price: 20, tags: ["veg", "light"], calories: 180 },
      { id: "T002", name: "Upma", price: 20, tags: ["veg", "light"], calories: 200 },
      { id: "T003", name: "Boiled Eggs (2)", price: 25, tags: ["egg", "protein", "healthy"], calories: 140 },
    ],
    lunch: [
      { id: "T010", name: "Chole Bhature", price: 55, tags: ["veg"], calories: 680 },
      { id: "T011", name: "Fish Curry + Rice", price: 85, tags: ["non-veg"], calories: 560 },
      { id: "T012", name: "Veg Thali (Full)", price: 80, tags: ["veg", "complete"], calories: 720 },
    ],
    dinner: [
      { id: "T020", name: "Fried Rice + Manchurian", price: 70, tags: ["veg", "indo-chinese"], calories: 620 },
      { id: "T021", name: "Chicken Noodles", price: 85, tags: ["non-veg", "indo-chinese"], calories: 580 },
    ],
  },
};

// Fill missing days with Monday's menu as default
for (const day of DAYS) {
  if (!MENU[day]) MENU[day] = MENU["Monday"];
}

const HOURS = {
  breakfast: "7:30 AM – 9:30 AM",
  lunch: "12:00 PM – 2:30 PM",
  snacks: "4:00 PM – 5:30 PM",
  dinner: "7:00 PM – 9:00 PM",
};

const SPECIALS = [
  { day: "Wednesday", item: "Hyderabadi Dum Biryani", price: 110, description: "Chef's special every Wednesday" },
  { day: "Friday", item: "Pizza + Cold Drink Combo", price: 120, description: "End-of-week treat" },
  { day: "Sunday", item: "South Indian Grand Brunch", price: 150, description: "Full spread: dosa, uttapam, vada, filter coffee" },
];

// ── MCP Tool Definitions ───────────────────────────────────────────────────
const TOOLS = [
  {
    name: "get_todays_menu",
    description: "Get today's cafeteria menu for breakfast, lunch, or dinner.",
    parameters: {
      type: "object",
      properties: {
        meal: { type: "string", enum: ["breakfast", "lunch", "dinner", "all"], description: "Which meal to fetch" },
        dietary_filter: { type: "string", enum: ["veg", "non-veg", "egg", "healthy", "all"], description: "Dietary preference filter" },
      },
    },
  },
  {
    name: "get_menu_for_day",
    description: "Get the full menu for a specific day of the week.",
    parameters: {
      type: "object",
      properties: {
        day: { type: "string", description: "Day name e.g. Monday, Tuesday" },
        meal: { type: "string", enum: ["breakfast", "lunch", "dinner", "all"] },
      },
      required: ["day"],
    },
  },
  {
    name: "get_cafeteria_hours",
    description: "Get cafeteria meal timings.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "get_weekly_specials",
    description: "Get information about weekly special dishes.",
    parameters: { type: "object", properties: {} },
  },
];

// ── Tool Handlers ──────────────────────────────────────────────────────────
function filterMenu(items, dietaryFilter) {
  if (!dietaryFilter || dietaryFilter === "all") return items;
  return items.filter((item) => item.tags.includes(dietaryFilter));
}

function getMenuForDay(day, meal, dietaryFilter) {
  const dayMenu = MENU[day] || MENU["Monday"];
  if (meal === "all" || !meal) {
    return {
      breakfast: filterMenu(dayMenu.breakfast, dietaryFilter),
      lunch: filterMenu(dayMenu.lunch, dietaryFilter),
      dinner: filterMenu(dayMenu.dinner, dietaryFilter),
    };
  }
  return { [meal]: filterMenu(dayMenu[meal] || [], dietaryFilter) };
}

function executeTool(name, params) {
  switch (name) {
    case "get_todays_menu":
      return { day: today, ...getMenuForDay(today, params.meal, params.dietary_filter) };
    case "get_menu_for_day":
      const day = params.day ? params.day.charAt(0).toUpperCase() + params.day.slice(1).toLowerCase() : today;
      return { day, ...getMenuForDay(day, params.meal, params.dietary_filter) };
    case "get_cafeteria_hours":
      return { hours: HOURS, note: "Snack counter open between lunch and dinner" };
    case "get_weekly_specials":
      return { specials: SPECIALS };
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// ── Routes ─────────────────────────────────────────────────────────────────
app.get("/mcp", (req, res) => {
  res.json({
    name: "campus-cafeteria",
    version: "1.0.0",
    description: "Campus cafeteria: daily menus, specials, and timings",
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
  const todayMenu = MENU[today];
  const todaySpecial = SPECIALS.find((s) => s.day === today);
  res.json({
    source: "cafeteria",
    today,
    hours: HOURS,
    lunchCount: todayMenu?.lunch?.length || 0,
    todaySpecial: todaySpecial || null,
    featuredItems: todayMenu?.lunch?.slice(0, 3) || [],
  });
});

const PORT = 4002;
app.listen(PORT, () => console.log(`🍽️  Cafeteria MCP running on port ${PORT}`));

"use client";

import { useState, useEffect } from "react";
import { Coffee, Star, Filter } from "lucide-react";
import clsx from "clsx";

const GATEWAY = process.env.NEXT_PUBLIC_GATEWAY_URL || "http://localhost:4000";

async function mcpExecute(server: string, tool: string, params: Record<string, unknown>) {
  const res = await fetch(`${GATEWAY}/api/mcp/${server}/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tool, parameters: params }),
  });
  return (await res.json()).result;
}

const DIETARY_FILTERS = ["all", "veg", "non-veg", "egg", "healthy"] as const;
const MEAL_TABS = ["all", "breakfast", "lunch", "dinner"] as const;

const TAG_COLORS: Record<string, string> = {
  veg: "bg-emerald-500/15 text-emerald-400",
  "non-veg": "bg-rose-500/15 text-rose-400",
  egg: "bg-amber-500/15 text-amber-400",
  healthy: "bg-teal-500/15 text-teal-400",
  protein: "bg-blue-500/15 text-blue-400",
  special: "bg-gold-500/15 text-gold-400",
  complete: "bg-violet-500/15 text-violet-400",
  light: "bg-sky-500/15 text-sky-400",
};

export default function CafeteriaView() {
  const [meal, setMeal] = useState<string>("all");
  const [diet, setDiet] = useState<string>("all");
  const [menuData, setMenuData] = useState<Record<string, unknown[]>>({});
  const [specials, setSpecials] = useState<unknown[]>([]);
  const [hours, setHours] = useState<Record<string, string> | null>(null);
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState("");

  const fetchMenu = async (m: string, d: string) => {
    setLoading(true);
    const result = await mcpExecute("cafeteria", "get_todays_menu", {
      meal: m,
      dietary_filter: d,
    });
    const { day, ...meals } = result as { day: string; [key: string]: unknown };
    setToday(day as string);
    setMenuData(meals as Record<string, unknown[]>);
    setLoading(false);
  };

  useEffect(() => {
    fetchMenu(meal, diet);
    Promise.all([
      mcpExecute("cafeteria", "get_weekly_specials", {}),
      mcpExecute("cafeteria", "get_cafeteria_hours", {}),
    ]).then(([s, h]) => {
      setSpecials((s as { specials: unknown[] }).specials);
      setHours((h as { hours: Record<string, string> }).hours);
    });
  }, []);

  const handleMealChange = (m: string) => { setMeal(m); fetchMenu(m, diet); };
  const handleDietChange = (d: string) => { setDiet(d); fetchMenu(meal, d); };

  const allItems = Object.values(menuData).flat() as {
    id: string; name: string; price: number; tags: string[]; calories: number;
  }[];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500/15 flex items-center justify-center">
              <Coffee size={16} className="text-orange-400" />
            </div>
            <div>
              <h2 className="font-semibold text-chalk-50">Today's Menu</h2>
              <p className="text-xs text-chalk-200/50">{today}</p>
            </div>
          </div>
          {hours && (
            <div className="text-right text-xs text-chalk-200/50">
              <p>Lunch: {hours.lunch}</p>
              <p>Dinner: {hours.dinner}</p>
            </div>
          )}
        </div>

        {/* Meal tabs */}
        <div className="flex gap-1 mb-3">
          {MEAL_TABS.map((m) => (
            <button
              key={m}
              onClick={() => handleMealChange(m)}
              className={clsx(
                "px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors",
                meal === m
                  ? "bg-gold-500/20 text-gold-400 border border-gold-500/30"
                  : "text-chalk-200/60 hover:text-chalk-200 hover:bg-navy-700/50"
              )}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Diet filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={12} className="text-chalk-200/40" />
          {DIETARY_FILTERS.map((d) => (
            <button
              key={d}
              onClick={() => handleDietChange(d)}
              className={clsx(
                "tag-pill capitalize cursor-pointer transition-colors",
                diet === d
                  ? TAG_COLORS[d] || "bg-navy-600 text-chalk-50"
                  : "bg-navy-700/50 text-chalk-200/50 hover:text-chalk-200"
              )}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Items */}
      <div className="glass-card p-5">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="shimmer-bg h-16 rounded-xl" />
            ))}
          </div>
        ) : allItems.length === 0 ? (
          <p className="text-sm text-chalk-200/40 py-4 text-center">No items found with this filter.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {allItems.map((item) => (
              <div key={item.id} className="p-3.5 rounded-xl bg-navy-700/40 border border-navy-600/30 hover:border-navy-500/50 transition-colors">
                <div className="flex justify-between items-start gap-2">
                  <p className="font-medium text-chalk-100 text-sm leading-tight">{item.name}</p>
                  <p className="text-base font-bold text-gold-400 shrink-0">₹{item.price}</p>
                </div>
                <p className="text-xs text-chalk-200/40 mt-1">{item.calories} kcal</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {item.tags.map((t) => (
                    <span key={t} className={clsx("tag-pill", TAG_COLORS[t] || "bg-navy-600/50 text-chalk-200/60")}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Weekly Specials */}
      {specials.length > 0 && (
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Star size={16} className="text-gold-400" />
            <h3 className="font-semibold text-chalk-50 text-sm">Weekly Specials</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {specials.map((s: unknown) => {
              const sp = s as { day: string; item: string; price: number; description: string };
              return (
                <div key={sp.day} className="p-3.5 rounded-xl bg-gold-500/8 border border-gold-500/20">
                  <p className="text-[10px] text-gold-400 font-bold uppercase tracking-wide mb-1">{sp.day}</p>
                  <p className="text-sm font-semibold text-chalk-50">{sp.item}</p>
                  <p className="text-xs text-chalk-200/60 mt-1">{sp.description}</p>
                  <p className="text-sm font-bold text-gold-400 mt-2">₹{sp.price}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

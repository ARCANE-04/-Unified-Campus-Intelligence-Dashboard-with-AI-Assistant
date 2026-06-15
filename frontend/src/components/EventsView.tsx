"use client";

import { useState, useEffect } from "react";
import { Calendar, MapPin, Users, ExternalLink, Search } from "lucide-react";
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

const CATEGORIES = ["all", "festival", "workshop", "hackathon", "talk", "competition", "exhibition", "demo"] as const;

const CATEGORY_COLORS: Record<string, string> = {
  festival: "bg-rose-500/15 text-rose-400",
  workshop: "bg-blue-500/15 text-blue-400",
  hackathon: "bg-orange-500/15 text-orange-400",
  talk: "bg-teal-500/15 text-teal-400",
  competition: "bg-violet-500/15 text-violet-400",
  exhibition: "bg-gold-500/15 text-gold-400",
  demo: "bg-emerald-500/15 text-emerald-400",
};

type CampusEvent = {
  id: string; title: string; club: string; category: string;
  startTime: string; endTime: string; venue: string; description: string;
  registrationRequired: boolean; registrationLink?: string;
  seatsLeft: number | null; tags: string[];
};

export default function EventsView() {
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const loadEvents = async (cat: string, query: string) => {
    setLoading(true);
    let result;
    if (query.trim()) {
      result = await mcpExecute("events", "search_events", { query });
    } else {
      result = await mcpExecute("events", "get_upcoming_events", {
        ...(cat !== "all" ? { category: cat } : {}),
      });
    }
    setEvents((result as { events: CampusEvent[] }).events || []);
    setLoading(false);
  };

  useEffect(() => { loadEvents("all", ""); }, []);

  const handleCategoryChange = (cat: string) => {
    setCategory(cat);
    setSearchQuery("");
    loadEvents(cat, "");
  };

  const handleSearch = () => { loadEvents(category, searchQuery); };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

  const daysUntil = (iso: string) => {
    const diff = Math.floor((new Date(iso).getTime() - Date.now()) / 86400000);
    if (diff === 0) return "Today";
    if (diff === 1) return "Tomorrow";
    return `In ${diff} days`;
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-violet-500/15 flex items-center justify-center">
            <Calendar size={16} className="text-violet-400" />
          </div>
          <h2 className="font-semibold text-chalk-50">Campus Events</h2>
        </div>

        <div className="flex gap-2 mb-4">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search events..."
            className="flex-1 bg-navy-900 border border-navy-600/50 rounded-xl px-4 py-2 text-sm text-chalk-100 placeholder-chalk-200/30 outline-none focus:border-gold-500/50"
          />
          <button
            onClick={handleSearch}
            className="px-3 py-2 rounded-xl bg-navy-700 hover:bg-navy-600 text-chalk-200 transition-colors"
          >
            <Search size={15} />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={clsx(
                "tag-pill capitalize cursor-pointer transition-colors",
                category === cat
                  ? CATEGORY_COLORS[cat] || "bg-navy-600 text-chalk-50"
                  : "bg-navy-700/50 text-chalk-200/60 hover:text-chalk-200"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Events List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="shimmer-bg h-28 rounded-2xl" />)}
        </div>
      ) : events.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <p className="text-chalk-200/40 text-sm">No events found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event) => (
            <div
              key={event.id}
              className="glass-card p-4 hover:border-navy-500/60 transition-all cursor-pointer"
              onClick={() => setExpanded(expanded === event.id ? null : event.id)}
            >
              <div className="flex items-start gap-3">
                {/* Date column */}
                <div className="text-center shrink-0 w-12">
                  <p className="text-[10px] text-chalk-200/40 uppercase">{formatDate(event.startTime).split(" ")[0]}</p>
                  <p className="text-lg font-bold text-gold-400 leading-tight">{new Date(event.startTime).getDate()}</p>
                  <p className="text-[10px] text-chalk-200/40">{new Date(event.startTime).toLocaleDateString("en-IN", { month: "short" })}</p>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-chalk-50 text-sm leading-snug">{event.title}</h3>
                      <p className="text-xs text-chalk-200/50 mt-0.5">{event.club}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={clsx("tag-pill", CATEGORY_COLORS[event.category] || "bg-navy-600 text-chalk-200")}>
                        {event.category}
                      </span>
                      <span className="text-[10px] text-chalk-200/40">{daysUntil(event.startTime)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-2 text-xs text-chalk-200/50">
                    <span className="flex items-center gap-1">
                      <Calendar size={10} />
                      {formatTime(event.startTime)}–{formatTime(event.endTime)}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={10} />
                      {event.venue}
                    </span>
                    {event.seatsLeft !== null && (
                      <span className={clsx("flex items-center gap-1", event.seatsLeft < 10 ? "text-amber-400" : "text-emerald-400")}>
                        <Users size={10} />
                        {event.seatsLeft} seats left
                      </span>
                    )}
                  </div>

                  {/* Expanded */}
                  {expanded === event.id && (
                    <div className="mt-3 pt-3 border-t border-navy-700/50 animate-fade-up">
                      <p className="text-sm text-chalk-200 leading-relaxed">{event.description}</p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {event.tags.map((t) => (
                          <span key={t} className="tag-pill bg-navy-700/60 text-chalk-200/60">{t}</span>
                        ))}
                      </div>
                      {event.registrationRequired && event.registrationLink && (
                        <a
                          href={event.registrationLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 text-xs font-semibold transition-colors"
                        >
                          <ExternalLink size={12} />
                          Register Now
                        </a>
                      )}
                      {event.registrationRequired && !event.registrationLink && (
                        <span className="mt-2 inline-block text-xs text-amber-400">Registration required — check notice board</span>
                      )}
                      {!event.registrationRequired && (
                        <span className="mt-2 inline-block text-xs text-emerald-400">✓ Open for all — no registration needed</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

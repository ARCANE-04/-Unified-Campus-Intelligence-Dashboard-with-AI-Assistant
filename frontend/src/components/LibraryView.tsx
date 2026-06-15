"use client";

import { useState, useEffect } from "react";
import { BookOpen, Search, DoorOpen, Clock, CheckCircle, XCircle } from "lucide-react";
import clsx from "clsx";

const GATEWAY = process.env.NEXT_PUBLIC_GATEWAY_URL || "http://localhost:4000";

async function mcpExecute(server: string, tool: string, params: Record<string, unknown>) {
  const res = await fetch(`${GATEWAY}/api/mcp/${server}/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tool, parameters: params }),
  });
  const json = await res.json();
  return json.result;
}

export default function LibraryView() {
  const [query, setQuery] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [books, setBooks] = useState<unknown[]>([]);
  const [rooms, setRooms] = useState<unknown[]>([]);
  const [hours, setHours] = useState<Record<string, string> | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    // Load rooms and hours on mount
    Promise.all([
      mcpExecute("library", "get_study_rooms", {}),
      mcpExecute("library", "get_library_hours", {}),
    ]).then(([roomsData, hoursData]) => {
      setRooms((roomsData as { rooms: unknown[] })?.rooms || []);
      setHours(hoursData as Record<string, string>);
    });
  }, []);

  const searchBooks = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    const result = await mcpExecute("library", "search_books", { query, available_only: availableOnly });
    setBooks((result as { books: unknown[] })?.books || []);
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
            <BookOpen size={16} className="text-blue-400" />
          </div>
          <h2 className="font-semibold text-chalk-50">Library Search</h2>
        </div>

        <div className="flex gap-2 mb-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && searchBooks()}
            placeholder="Search by title, author, or genre..."
            className="flex-1 bg-navy-900 border border-navy-600/50 rounded-xl px-4 py-2.5 text-sm text-chalk-100 placeholder-chalk-200/30 outline-none focus:border-gold-500/50"
          />
          <button
            onClick={searchBooks}
            className="px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 font-semibold text-sm transition-colors flex items-center gap-2"
          >
            <Search size={14} />
            Search
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm text-chalk-200 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
            className="w-4 h-4 accent-yellow-400"
          />
          Available books only
        </label>

        {loading && <div className="mt-4 text-sm text-chalk-200/50 animate-pulse">Searching...</div>}

        {searched && !loading && (
          <div className="mt-4 space-y-2">
            {books.length === 0 ? (
              <p className="text-sm text-chalk-200/40">No books found for "{query}"</p>
            ) : (
              books.map((b: unknown) => {
                const book = b as { id: string; title: string; author: string; genre: string; available: number; total: number; location: string };
                return (
                  <div key={book.id} className="p-3 rounded-xl bg-navy-700/50 border border-navy-600/30 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-chalk-50 text-sm">{book.title}</p>
                      <p className="text-xs text-chalk-200/60 mt-0.5">{book.author} · {book.genre}</p>
                      <p className="text-xs text-chalk-200/40 mt-0.5">{book.location}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      {book.available > 0 ? (
                        <span className="flex items-center gap-1 text-xs text-emerald-400">
                          <CheckCircle size={12} />
                          {book.available}/{book.total} available
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-rose-400">
                          <XCircle size={12} />
                          Checked out
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Study Rooms */}
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 flex items-center justify-center">
              <DoorOpen size={14} className="text-emerald-400" />
            </div>
            <h3 className="font-semibold text-chalk-50 text-sm">Study Rooms</h3>
          </div>
          <div className="space-y-3">
            {rooms.map((r: unknown) => {
              const room = r as { id: string; name: string; capacity: number; floor: number; hasProjector: boolean; hasWhiteboard: boolean; availableSlots: string[] };
              return (
                <div key={room.id} className="p-3 rounded-xl bg-navy-700/40 border border-navy-600/30">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-chalk-100">{room.name}</p>
                      <p className="text-xs text-chalk-200/50 mt-0.5">Floor {room.floor} · {room.capacity} seats</p>
                      <div className="flex gap-1 mt-1.5">
                        {room.hasProjector && <span className="tag-pill bg-blue-500/15 text-blue-400">Projector</span>}
                        {room.hasWhiteboard && <span className="tag-pill bg-teal-500/15 text-teal-400">Whiteboard</span>}
                      </div>
                    </div>
                    <span className="text-xs text-emerald-400 font-medium">{room.availableSlots.length} slots</span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {room.availableSlots.map((slot: string) => (
                      <span key={slot} className="tag-pill bg-navy-600/60 text-chalk-200/70">{slot}</span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hours */}
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-gold-500/15 flex items-center justify-center">
              <Clock size={14} className="text-gold-400" />
            </div>
            <h3 className="font-semibold text-chalk-50 text-sm">Library Hours</h3>
          </div>
          {hours && (
            <div className="space-y-3">
              {[
                { label: "Weekdays", value: hours.weekdays },
                { label: "Saturday", value: hours.saturday },
                { label: "Sunday", value: hours.sunday },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center py-2 border-b border-navy-700/40 last:border-0">
                  <span className="text-sm text-chalk-200">{label}</span>
                  <span className="text-sm font-medium text-gold-400">{value}</span>
                </div>
              ))}
              {hours.specialNote && (
                <div className="mt-3 p-3 rounded-xl bg-amber-500/8 border border-amber-500/20">
                  <p className="text-xs text-amber-400">📌 {hours.specialNote}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

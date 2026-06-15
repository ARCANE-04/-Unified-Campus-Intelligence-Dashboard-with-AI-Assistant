"use client";

import { useEffect, useState } from "react";
import { BookOpen, Coffee, Calendar, GraduationCap, AlertCircle, Clock, Loader2, Star } from "lucide-react";
import { fetchDashboard, DashboardData } from "@/lib/api";
import clsx from "clsx";

function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("shimmer-bg rounded-lg", className)} />;
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
  loading,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  loading?: boolean;
}) {
  return (
    <div className="glass-card p-4 flex items-start gap-3">
      <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", color)}>
        <Icon size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-chalk-200/60 mb-0.5">{label}</p>
        {loading ? (
          <Skeleton className="h-6 w-16 mb-1" />
        ) : (
          <p className="text-xl font-bold text-chalk-50">{value}</p>
        )}
        {sub && !loading && <p className="text-[11px] text-chalk-200/50 truncate">{sub}</p>}
        {loading && <Skeleton className="h-3 w-24 mt-1" />}
      </div>
    </div>
  );
}

function SectionCard({
  title,
  icon: Icon,
  color,
  children,
  loading,
}: {
  title: string;
  icon: React.ElementType;
  color: string;
  children: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className={clsx("w-7 h-7 rounded-lg flex items-center justify-center", color)}>
          <Icon size={14} />
        </div>
        <h2 className="text-sm font-semibold text-chalk-100">{title}</h2>
      </div>
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      ) : (
        children
      )}
    </div>
  );
}

function TagPill({ tag }: { tag: string }) {
  const colors: Record<string, string> = {
    veg: "bg-emerald-500/15 text-emerald-400",
    "non-veg": "bg-rose-500/15 text-rose-400",
    egg: "bg-amber-500/15 text-amber-400",
    healthy: "bg-teal-500/15 text-teal-400",
    technical: "bg-violet-500/15 text-violet-400",
    hackathon: "bg-orange-500/15 text-orange-400",
  };
  return (
    <span className={clsx("tag-pill", colors[tag] || "bg-navy-600/50 text-chalk-200/70")}>
      {tag}
    </span>
  );
}

export default function DashboardView({ onOpenChat }: { onOpenChat: () => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const lib = data?.library;
  const caf = data?.cafeteria;
  const evt = data?.events;
  const acad = data?.academics;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="glass-card p-6 flex items-center justify-between gap-4 bg-gradient-to-r from-navy-800/80 to-navy-700/40 border-gold-500/20">
        <div>
          <h1 className="text-2xl font-bold text-chalk-50 mb-1">
            Good{" "}
            {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"} 👋
          </h1>
          <p className="text-chalk-200/70 text-sm">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} ·{" "}
            All campus systems are live
          </p>
        </div>
        <button
          onClick={onOpenChat}
          className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 text-sm font-semibold transition-colors shadow-lg shadow-gold-500/20"
        >
          <Star size={14} />
          Ask AI
        </button>
      </div>

      {error && (
        <div className="glass-card p-4 border-rose-500/30 bg-rose-500/5 flex items-center gap-3 text-rose-400 text-sm">
          <AlertCircle size={16} />
          {error} — Make sure the backend servers are running.
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={BookOpen}
          label="Books Available"
          value={lib?.availableBooks ?? "—"}
          sub={`of ${lib?.totalBooks ?? "?"} total`}
          color="bg-blue-500/15 text-blue-400"
          loading={loading}
        />
        <StatCard
          icon={Coffee}
          label="Lunch Options"
          value={caf?.lunchCount ?? "—"}
          sub={caf?.today ? `Today · ${caf.today}` : undefined}
          color="bg-orange-500/15 text-orange-400"
          loading={loading}
        />
        <StatCard
          icon={Calendar}
          label="Upcoming Events"
          value={evt?.upcomingTotal ?? "—"}
          sub={`${evt?.thisWeek ?? "?"} this week`}
          color="bg-violet-500/15 text-violet-400"
          loading={loading}
        />
        <StatCard
          icon={GraduationCap}
          label="Today's Classes"
          value={acad?.todayClasses ?? "—"}
          sub={`${acad?.urgentDeadlines ?? "?"} urgent deadlines`}
          color="bg-teal-500/15 text-teal-400"
          loading={loading}
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Library */}
        <SectionCard title="Library Highlights" icon={BookOpen} color="bg-blue-500/15 text-blue-400" loading={loading}>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-chalk-200/60 mb-3">
              <Clock size={12} />
              Weekdays: {lib?.hours}
            </div>
            {lib?.featuredBooks?.map((b) => (
              <div key={b.id} className="flex items-start justify-between gap-2 py-2 border-b border-navy-700/40 last:border-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-chalk-100 truncate">{b.title}</p>
                  <p className="text-xs text-chalk-200/50">{b.author} · {b.genre}</p>
                </div>
                <span className={clsx(
                  "tag-pill shrink-0",
                  b.available > 0 ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"
                )}>
                  {b.available > 0 ? `${b.available} avail.` : "Checked out"}
                </span>
              </div>
            ))}
            {(!lib?.featuredBooks || lib.featuredBooks.length === 0) && !loading && (
              <p className="text-sm text-chalk-200/40">No data</p>
            )}
          </div>
        </SectionCard>

        {/* Cafeteria */}
        <SectionCard title="Today's Menu" icon={Coffee} color="bg-orange-500/15 text-orange-400" loading={loading}>
          {caf?.todaySpecial && (
            <div className="mb-3 p-3 rounded-xl bg-gold-500/10 border border-gold-500/20">
              <p className="text-[10px] text-gold-400 font-bold uppercase tracking-wide mb-0.5">Today's Special</p>
              <p className="text-sm font-semibold text-chalk-50">{caf.todaySpecial.item}</p>
              <p className="text-xs text-chalk-200/60">{caf.todaySpecial.description} · ₹{caf.todaySpecial.price}</p>
            </div>
          )}
          <div className="space-y-2">
            {caf?.featuredItems?.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 py-1.5 border-b border-navy-700/40 last:border-0">
                <div className="min-w-0">
                  <p className="text-sm text-chalk-100 truncate">{item.name}</p>
                  <div className="flex gap-1 mt-0.5 flex-wrap">
                    {item.tags.slice(0, 2).map((t) => <TagPill key={t} tag={t} />)}
                  </div>
                </div>
                <p className="text-sm font-semibold text-gold-400 shrink-0">₹{item.price}</p>
              </div>
            ))}
          </div>
          {caf?.hours && (
            <div className="mt-3 pt-3 border-t border-navy-700/40">
              <p className="text-[11px] text-chalk-200/50">Lunch: {caf.hours.lunch}</p>
            </div>
          )}
        </SectionCard>

        {/* Events */}
        <SectionCard title="Featured Events" icon={Calendar} color="bg-violet-500/15 text-violet-400" loading={loading}>
          <div className="space-y-3">
            {evt?.featured?.map((e) => (
              <div key={e.id} className="py-2 border-b border-navy-700/40 last:border-0">
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-chalk-100 leading-tight">{e.title}</p>
                    <p className="text-xs text-chalk-200/50 mt-0.5">
                      {new Date(e.startTime).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} ·{" "}
                      {new Date(e.startTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                    <p className="text-xs text-chalk-200/50">{e.venue}</p>
                  </div>
                  {e.seatsLeft !== null && (
                    <span className={clsx("tag-pill shrink-0", e.seatsLeft > 10 ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400")}>
                      {e.seatsLeft} left
                    </span>
                  )}
                </div>
              </div>
            ))}
            {(!evt?.featured || evt.featured.length === 0) && !loading && (
              <p className="text-sm text-chalk-200/40">No upcoming events</p>
            )}
          </div>
        </SectionCard>

        {/* Academics */}
        <SectionCard title="Academic Alerts" icon={GraduationCap} color="bg-teal-500/15 text-teal-400" loading={loading}>
          {acad?.nextExam && (
            <div className="mb-3 p-3 rounded-xl bg-rose-500/8 border border-rose-500/20">
              <p className="text-[10px] text-rose-400 font-bold uppercase tracking-wide mb-0.5">Next Exam</p>
              <p className="text-sm font-semibold text-chalk-50">{acad.nextExam.subject}</p>
              <p className="text-xs text-chalk-200/60">
                {new Date(acad.nextExam.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} ·{" "}
                {acad.nextExam.time} · {acad.nextExam.room}
              </p>
            </div>
          )}
          <div className="space-y-2">
            <p className="text-xs text-chalk-200/50 font-medium uppercase tracking-wide">Upcoming Deadlines</p>
            {acad?.upcomingDeadlines?.map((d) => (
              <div key={d.id} className="flex items-start justify-between gap-2 py-1.5 border-b border-navy-700/40 last:border-0">
                <div className="min-w-0">
                  <p className="text-sm text-chalk-100 truncate">{d.title}</p>
                  <p className="text-xs text-chalk-200/50">{d.subject}</p>
                </div>
                <p className="text-xs text-amber-400 shrink-0 font-medium">
                  {new Date(d.due).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </p>
              </div>
            ))}
            {(!acad?.upcomingDeadlines || acad.upcomingDeadlines.length === 0) && !loading && (
              <p className="text-sm text-chalk-200/40">No urgent deadlines this week</p>
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

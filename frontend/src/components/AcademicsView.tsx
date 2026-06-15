"use client";

import { useState, useEffect } from "react";
import { GraduationCap, Clock, AlertTriangle, BookOpen, FileText, Info } from "lucide-react";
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

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const today = DAYS[Math.min(new Date().getDay() - 1, 4)] || "Monday";

type TimetableClass = { time: string; subject: string; faculty: string; room: string };
type Exam = { id: string; subject: string; date: string; time: string; duration: string; room: string; type: string };
type Deadline = { id: string; title: string; due: string; subject: string; type: string };

export default function AcademicsView() {
  const [selectedDay, setSelectedDay] = useState(today);
  const [classes, setClasses] = useState<TimetableClass[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [handbook, setHandbook] = useState<Record<string, unknown> | null>(null);
  const [activeTab, setActiveTab] = useState<"timetable" | "exams" | "deadlines" | "handbook">("timetable");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      mcpExecute("academics", "get_timetable", { day: selectedDay }),
      mcpExecute("academics", "get_exam_schedule", {}),
      mcpExecute("academics", "get_deadlines", {}),
      mcpExecute("academics", "get_handbook_info", { topic: "all" }),
    ]).then(([tt, ex, dl, hb]) => {
      setClasses((tt as { classes: TimetableClass[] }).classes || []);
      setExams((ex as { exams: Exam[] }).exams || []);
      setDeadlines((dl as { deadlines: Deadline[] }).deadlines || []);
      setHandbook(hb as Record<string, unknown>);
      setLoading(false);
    });
  }, []);

  const loadDay = async (day: string) => {
    setSelectedDay(day);
    const result = await mcpExecute("academics", "get_timetable", { day });
    setClasses((result as { classes: TimetableClass[] }).classes || []);
  };

  const daysUntil = (dateStr: string) => {
    const diff = Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
    if (diff <= 0) return "Due today";
    if (diff === 1) return "Tomorrow";
    return `${diff} days left`;
  };

  const DEADLINE_TYPE_COLORS: Record<string, string> = {
    assignment: "bg-blue-500/15 text-blue-400",
    "lab-report": "bg-teal-500/15 text-teal-400",
    project: "bg-violet-500/15 text-violet-400",
    quiz: "bg-rose-500/15 text-rose-400",
  };

  const TABS = [
    { id: "timetable", label: "Timetable", icon: Clock },
    { id: "exams", label: "Exams", icon: BookOpen },
    { id: "deadlines", label: "Deadlines", icon: AlertTriangle },
    { id: "handbook", label: "Handbook", icon: Info },
  ] as const;

  return (
    <div className="space-y-5">
      {/* Header + Tabs */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-teal-500/15 flex items-center justify-center">
            <GraduationCap size={16} className="text-teal-400" />
          </div>
          <h2 className="font-semibold text-chalk-50">Academics · CSE-3A</h2>
        </div>
        <div className="flex gap-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={clsx(
                "flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors",
                activeTab === id
                  ? "bg-gold-500/20 text-gold-400 border border-gold-500/30"
                  : "text-chalk-200/60 hover:text-chalk-200 hover:bg-navy-700/50"
              )}
            >
              <Icon size={12} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="shimmer-bg h-20 rounded-2xl" />)}</div>
      ) : (
        <>
          {/* TIMETABLE */}
          {activeTab === "timetable" && (
            <div className="glass-card p-5">
              <div className="flex gap-1.5 mb-5 overflow-x-auto pb-1">
                {DAYS.map((day) => (
                  <button
                    key={day}
                    onClick={() => loadDay(day)}
                    className={clsx(
                      "shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                      selectedDay === day
                        ? "bg-teal-500/20 text-teal-400 border border-teal-500/30"
                        : day === today
                        ? "bg-navy-700 text-chalk-200 border border-gold-500/20"
                        : "text-chalk-200/60 hover:text-chalk-200 hover:bg-navy-700/50"
                    )}
                  >
                    {day.slice(0, 3)}
                    {day === today && <span className="ml-1 text-[9px] text-gold-400">•</span>}
                  </button>
                ))}
              </div>
              {classes.length === 0 ? (
                <p className="text-sm text-chalk-200/40 text-center py-4">No classes on {selectedDay}</p>
              ) : (
                <div className="space-y-3">
                  {classes.map((cls, i) => (
                    <div key={i} className="flex gap-4 items-start py-3 border-b border-navy-700/40 last:border-0">
                      <div className="shrink-0 text-right w-24">
                        <p className="text-xs font-mono text-gold-400">{cls.time.split("-")[0]}</p>
                        <p className="text-[10px] text-chalk-200/40">{cls.time.split("-")[1] || ""}</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-chalk-100">{cls.subject}</p>
                        <p className="text-xs text-chalk-200/50 mt-0.5">{cls.faculty}</p>
                      </div>
                      <span className="shrink-0 tag-pill bg-navy-700/60 text-chalk-200/60 font-mono">{cls.room}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* EXAMS */}
          {activeTab === "exams" && (
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold text-chalk-100 mb-4">Upcoming Exams</h3>
              <div className="space-y-3">
                {exams.map((exam) => {
                  const daysLeft = Math.ceil((new Date(exam.date).getTime() - Date.now()) / 86400000);
                  return (
                    <div key={exam.id} className={clsx(
                      "p-4 rounded-xl border",
                      daysLeft <= 5 ? "bg-rose-500/8 border-rose-500/25" : "bg-navy-700/40 border-navy-600/30"
                    )}>
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-semibold text-chalk-50 text-sm">{exam.subject}</p>
                          <p className="text-xs text-chalk-200/50 mt-0.5">{exam.type} · {exam.room}</p>
                          <p className="text-xs text-chalk-200/50">{exam.time} · {exam.duration}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-gold-400">
                            {new Date(exam.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                          </p>
                          <p className={clsx("text-[11px] mt-0.5", daysLeft <= 5 ? "text-rose-400" : "text-chalk-200/50")}>
                            {daysLeft <= 0 ? "Today!" : `${daysLeft} days`}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* DEADLINES */}
          {activeTab === "deadlines" && (
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold text-chalk-100 mb-4">Assignment & Project Deadlines</h3>
              <div className="space-y-3">
                {deadlines.map((d) => (
                  <div key={d.id} className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-navy-700/40 border border-navy-600/30">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-chalk-100 leading-tight">{d.title}</p>
                      <p className="text-xs text-chalk-200/50 mt-0.5">{d.subject}</p>
                      <span className={clsx("tag-pill mt-1.5 inline-block", DEADLINE_TYPE_COLORS[d.type] || "bg-navy-600/50 text-chalk-200")}>
                        {d.type}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-gold-400">
                        {new Date(d.due).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </p>
                      <p className="text-[11px] text-amber-400 mt-0.5">{daysUntil(d.due)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HANDBOOK */}
          {activeTab === "handbook" && handbook && (
            <div className="space-y-4">
              {/* Attendance */}
              <div className="glass-card p-5">
                <h3 className="text-sm font-semibold text-chalk-50 mb-3 flex items-center gap-2">
                  <FileText size={14} className="text-teal-400" />
                  Attendance Policy
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between py-1.5 border-b border-navy-700/40">
                    <span className="text-sm text-chalk-200">Minimum required</span>
                    <span className="text-sm font-bold text-rose-400">{(handbook.attendance as Record<string, string>).minimum}</span>
                  </div>
                  <p className="text-xs text-chalk-200/60 pt-1">{(handbook.attendance as Record<string, string>).penalty}</p>
                  <p className="text-xs text-teal-400 pt-1">✓ {(handbook.attendance as Record<string, string>).grace}</p>
                </div>
              </div>
              {/* Grading */}
              <div className="glass-card p-5">
                <h3 className="text-sm font-semibold text-chalk-50 mb-3 flex items-center gap-2">
                  <BookOpen size={14} className="text-blue-400" />
                  Grading System
                </h3>
                <p className="text-xs text-chalk-200/60 mb-3">{(handbook.grading as Record<string, unknown>).scale as string}</p>
                {Object.entries((handbook.grading as Record<string, Record<string, string>>).breakdown).map(([k, v]) => (
                  <div key={k} className="flex justify-between py-1.5 border-b border-navy-700/40 last:border-0">
                    <span className="text-sm text-chalk-200">{k}</span>
                    <span className="text-sm font-bold text-gold-400">{v}</span>
                  </div>
                ))}
                <p className="text-xs text-chalk-200/50 mt-3">{(handbook.grading as Record<string, string>).passing}</p>
              </div>
              {/* Rules */}
              <div className="glass-card p-5 space-y-3">
                <div className="p-3 rounded-xl bg-amber-500/8 border border-amber-500/20">
                  <p className="text-xs font-semibold text-amber-400 mb-1">Supplementary Exams</p>
                  <p className="text-xs text-chalk-200/70">{handbook.supplementary as string}</p>
                </div>
                <div className="p-3 rounded-xl bg-rose-500/8 border border-rose-500/20">
                  <p className="text-xs font-semibold text-rose-400 mb-1">Backlog Policy</p>
                  <p className="text-xs text-chalk-200/70">{handbook.backlog as string}</p>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

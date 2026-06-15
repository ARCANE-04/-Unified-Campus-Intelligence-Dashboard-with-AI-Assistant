"use client";

import { useState } from "react";
import Sidebar, { ActiveView } from "@/components/Sidebar";
import DashboardView from "@/components/DashboardView";
import ChatView from "@/components/ChatView";
import LibraryView from "@/components/LibraryView";
import CafeteriaView from "@/components/CafeteriaView";
import EventsView from "@/components/EventsView";
import AcademicsView from "@/components/AcademicsView";
import { BookOpen, Coffee, Calendar, GraduationCap, LayoutDashboard, MessageSquare, Menu, X } from "lucide-react";
import clsx from "clsx";

const PAGE_TITLES: Record<ActiveView, { title: string; sub: string; icon: React.ElementType; color: string }> = {
  dashboard: { title: "Overview", sub: "All campus systems at a glance", icon: LayoutDashboard, color: "text-gold-400" },
  chat: { title: "AI Assistant", sub: "Ask anything about campus in natural language", icon: MessageSquare, color: "text-gold-400" },
  library: { title: "Library", sub: "Books, study rooms & hours", icon: BookOpen, color: "text-blue-400" },
  cafeteria: { title: "Cafeteria", sub: "Today's menu, specials & timings", icon: Coffee, color: "text-orange-400" },
  events: { title: "Events", sub: "Club events, workshops & fests", icon: Calendar, color: "text-violet-400" },
  academics: { title: "Academics", sub: "Timetable, exams & deadlines", icon: GraduationCap, color: "text-teal-400" },
};

export default function Home() {
  const [active, setActive] = useState<ActiveView>("dashboard");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const page = PAGE_TITLES[active];
  const PageIcon = page.icon;

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex">
        <Sidebar active={active} onChange={(v) => { setActive(v); setMobileSidebarOpen(false); }} />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10">
            <Sidebar active={active} onChange={(v) => { setActive(v); setMobileSidebarOpen(false); }} />
          </div>
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-navy-800 flex items-center justify-center text-chalk-200"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-navy-950/80 backdrop-blur-sm border-b border-navy-700/40 px-6 py-4">
          <div className="flex items-center gap-3">
            {/* Mobile menu button */}
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden w-8 h-8 rounded-lg bg-navy-800 flex items-center justify-center text-chalk-200"
            >
              <Menu size={16} />
            </button>

            <div className="flex items-center gap-2.5 flex-1">
              <PageIcon size={18} className={page.color} />
              <div>
                <h1 className="text-base font-semibold text-chalk-50 leading-tight">{page.title}</h1>
                <p className="text-[11px] text-chalk-200/50 leading-tight hidden sm:block">{page.sub}</p>
              </div>
            </div>

            {/* Quick jump to chat */}
            {active !== "chat" && (
              <button
                onClick={() => setActive("chat")}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-gold-500/15 text-gold-400 border border-gold-500/20 hover:bg-gold-500/25 transition-colors"
              >
                <MessageSquare size={12} />
                Ask AI
              </button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 max-w-5xl mx-auto w-full">
          {active === "dashboard" && <DashboardView onOpenChat={() => setActive("chat")} />}
          {active === "chat" && <ChatView />}
          {active === "library" && <LibraryView />}
          {active === "cafeteria" && <CafeteriaView />}
          {active === "events" && <EventsView />}
          {active === "academics" && <AcademicsView />}
        </div>
      </main>
    </div>
  );
}

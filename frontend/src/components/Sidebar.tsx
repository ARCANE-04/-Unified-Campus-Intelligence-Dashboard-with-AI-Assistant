"use client";

import { BookOpen, Coffee, Calendar, GraduationCap, MessageSquare, LayoutDashboard, Zap } from "lucide-react";
import clsx from "clsx";

export type ActiveView = "dashboard" | "library" | "cafeteria" | "events" | "academics" | "chat";

interface SidebarProps {
  active: ActiveView;
  onChange: (v: ActiveView) => void;
}

const NAV = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "chat", label: "AI Assistant", icon: MessageSquare, badge: "AI" },
  { id: "library", label: "Library", icon: BookOpen },
  { id: "cafeteria", label: "Cafeteria", icon: Coffee },
  { id: "events", label: "Events", icon: Calendar },
  { id: "academics", label: "Academics", icon: GraduationCap },
] as const;

export default function Sidebar({ active, onChange }: SidebarProps) {
  return (
    <aside className="w-56 shrink-0 flex flex-col h-screen sticky top-0 bg-navy-900 border-r border-navy-700/50">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-navy-700/50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-lg">
            <Zap size={16} className="text-navy-950" />
          </div>
          <div>
            <p className="text-sm font-bold text-chalk-50 leading-tight">CampusAI</p>
            <p className="text-[10px] text-chalk-200/60 leading-tight">MARS · IIT Dashboard</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            onClick={() => onChange(id as ActiveView)}
            className={clsx(
              "nav-link w-full text-left",
              active === id && "active"
            )}
          >
            <Icon size={16} />
            <span className="flex-1">{label}</span>
            {badge && (
              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-gold-500/20 text-gold-400 font-bold border border-gold-500/30">
                {badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-navy-700/50">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-accent-violet to-accent-teal flex items-center justify-center text-xs font-bold text-white">
            S
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-chalk-100 truncate">Student</p>
            <p className="text-[10px] text-chalk-200/50 truncate">CSE · 3rd Year</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

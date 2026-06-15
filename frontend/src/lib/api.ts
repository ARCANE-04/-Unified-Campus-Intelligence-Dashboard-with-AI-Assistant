const GATEWAY = process.env.NEXT_PUBLIC_GATEWAY_URL || "http://localhost:4000";

export interface DashboardData {
  library: LibrarySummary;
  cafeteria: CafeteriaSummary;
  events: EventsSummary;
  academics: AcademicsSummary;
  fetchedAt: string;
}

export interface LibrarySummary {
  source: string;
  availableBooks: number;
  totalBooks: number;
  availableRoomSlots: number;
  hours: string;
  featuredBooks: Book[];
  error?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  available: number;
  total: number;
  location: string;
  genre: string;
}

export interface CafeteriaSummary {
  source: string;
  today: string;
  hours: { breakfast: string; lunch: string; snacks: string; dinner: string };
  lunchCount: number;
  todaySpecial: { day: string; item: string; price: number; description: string } | null;
  featuredItems: MenuItem[];
  error?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  tags: string[];
  calories: number;
}

export interface EventsSummary {
  source: string;
  upcomingTotal: number;
  thisWeek: number;
  nextEvent: CampusEvent | null;
  featured: CampusEvent[];
  error?: string;
}

export interface CampusEvent {
  id: string;
  title: string;
  club: string;
  category: string;
  startTime: string;
  endTime: string;
  venue: string;
  description: string;
  registrationRequired: boolean;
  registrationLink?: string;
  seatsLeft: number | null;
  tags: string[];
}

export interface AcademicsSummary {
  source: string;
  todayClasses: number;
  nextExam: Exam | null;
  urgentDeadlines: number;
  upcomingDeadlines: Deadline[];
  examsCount: number;
  error?: string;
}

export interface Exam {
  id: string;
  subject: string;
  date: string;
  time: string;
  duration: string;
  room: string;
  type: string;
}

export interface Deadline {
  id: string;
  title: string;
  due: string;
  subject: string;
  type: string;
}

export async function fetchDashboard(): Promise<DashboardData> {
  const res = await fetch(`${GATEWAY}/api/dashboard`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch dashboard data");
  return res.json();
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface StreamEvent {
  type: "text" | "tool_call" | "tool_result" | "done" | "error";
  data: Record<string, unknown>;
}

export async function streamChat(
  messages: ChatMessage[],
  onEvent: (event: StreamEvent) => void
): Promise<void> {
  const res = await fetch(`${GATEWAY}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });

  if (!res.ok) {
    throw new Error(`Gateway error: ${res.status}`);
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    let eventType = "";
    for (const line of lines) {
      if (line.startsWith("event: ")) {
        eventType = line.slice(7).trim();
      } else if (line.startsWith("data: ")) {
        try {
          const data = JSON.parse(line.slice(6));
          onEvent({ type: eventType as StreamEvent["type"], data });
        } catch {
          // skip malformed
        }
        eventType = "";
      }
    }
  }
}

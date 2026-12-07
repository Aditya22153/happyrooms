"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Moon,
  Sun,
  MapPin,
  ShieldCheck,
  Sparkles,
  Heart,
  MessageCircle,
  FileText,
  BadgeCheck,
  Search,
  SlidersHorizontal,
  Clock,
  BedDouble,
  Lightbulb,
  Volume2,
  Snowflake,
  UtensilsCrossed,
  Brush,
  Users,
  Bell,
  Wallet,
  ChevronRight,
  ChevronLeft,
  X,
  Check,
  Copy,
  Download,
  Send,
  AlarmClock,
  GraduationCap,
  Phone,
  AtSign,
  AlertTriangle,
  Timer,
  ArrowRight,
  PartyPopper,
  BookOpen,
  Flame,
  Star,
  Lock,
} from "lucide-react";
import { HUBS, STUDENTS, LABELS, HOBBY_OPTIONS, type StudentProfile } from "@/data/students";
import { computeMatch, DEFAULT_ANSWERS, type UserAnswers } from "@/lib/match";
import WireTerrain from "@/components/WireTerrain";

/* ---------- helpers ---------- */
// Background terrain colours, matched to the indigo / violet brand
const TERRAIN_THEME = {
  light: { background: "#F8FAFC", lineColor: "rgba(79, 70, 229, 0.22)", accent: "rgba(139, 92, 246, 0.35)" },
  dark: { background: "#020617", lineColor: "rgba(99, 102, 241, 0.55)", accent: "rgba(168, 85, 247, 0.8)" },
};

const ICEBREAKERS = [
  "Hey! Same sleep schedule — want to vibe-check rooms? 🛏️",
  "Yo! Saw we both love the same hobbies. PG hunt together?",
  "Hi! Your study hours match mine perfectly. Up for a call?",
  "Hey roomie-potential! Veg + early sleeper here too. Let's talk?",
  "Hello! Kota/DU grind is real — shall we compare timetables?",
];

const AUTO_REPLIES = [
  "Haha yes! Finally someone with same sleep time 😭 What's your college timing?",
  "Bro that's so relatable. Are you hunting near campus or already have a PG?",
  "Nice! I'm vegetarian too and I use desk lamp only. We might actually vibe!",
  "Let's hop on a quick call tonight? My parents also want to talk to my roomie lol",
  "I study 5–10 PM deep focus. If you're pin-drop too, we're sorted!",
  "Btw do you split AC bill? I'm cool with 24°C + timer to save money 💸",
  "My hometown is different but language won't be an issue — I speak Hindi + English!",
];

const COMPLAINT_REASONS = [
  "Sleep Schedule Clash",
  "Noise / Study Disturbance",
  "Cleanliness Issue",
  "Unagreed Guests",
  "AC / Bill Dispute",
  "Food / Smoking Issue",
  "Other",
];

type Tab = "discover" | "builder" | "matches" | "agreement";
type GenderLock = "boys" | "girls";
type StatusChoice = "have-room" | "hunting";

interface ChatMsg {
  id: string;
  from: "me" | "them";
  text: string;
  at: number;
}

interface Complaint {
  id: string;
  partnerName: string;
  reason: string;
  notes: string;
  filedAt: number;
  deadline: number;
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/* ---------- interview steps config ---------- */
interface StepDef {
  id: string;
  kicker: string;
  title: string;
  scenario: string;
  type: "basic" | "single" | "multi" | "slider";
  field?: keyof UserAnswers;
}

const STEPS: StepDef[] = [
  { id: "basic", kicker: "Step 1 of 13 • Intro", title: "Hey fresher! Who are you?", scenario: "No boring forms. Just tell us your name, college dream and where you're from — like you're texting a senior.", type: "basic" },
  { id: "wake", kicker: "Step 2 of 13 • Mornings", title: "When does your alarm actually win?", scenario: "It's Day 3 in your PG. Mess opens at 7:30 AM. Coaching at 8. When do you wake up?", type: "single", field: "wakeUp" },
  { id: "hours", kicker: "Step 3 of 13 • Day", title: "What do your college / coaching hours look like?", scenario: "Your roomie needs to know when the room is free vs. when you need it silent.", type: "single", field: "collegeHours" },
  { id: "peak", kicker: "Step 4 of 13 • Deep study", title: "When are you in BEAST mode?", scenario: "Peak study hours = do-not-disturb hours. When do you go full topper?", type: "single", field: "peakStudy" },
  { id: "sleep", kicker: "Step 5 of 13 • Nights", title: "When do you actually sleep?", scenario: "Mid-semester week. One roomie has a 6 AM class, other codes till 2 AM. Pick your truth.", type: "single", field: "sleepTime" },
  { id: "light", kicker: "Step 6 of 13 • 11:30 PM test", title: "It's 11:30 PM. Lights?", scenario: "You're sleepy. Your roomie has a physics DPP due tomorrow. What happens to the tube-light?", type: "single", field: "lighting" },
  { id: "noise", kicker: "Step 7 of 13 • Sound", title: "What does your study sound like?", scenario: "Hostel warden does a surprise check. What will he hear from your room?", type: "single", field: "noise" },
  { id: "hobbies", kicker: "Step 8 of 13 • Vibe", title: "Pick your free-time vibe (max 5)", scenario: "Sunday off. No classes. What are you actually doing? This finds your tribe.", type: "multi", field: "hobbies" },
  { id: "ac", kicker: "Step 9 of 13 • AC war", title: "The great Indian AC war ❄️", scenario: "May in Delhi. Electricity bill ₹3,200. Roomie wants 18°C all night. You?", type: "single", field: "ac" },
  { id: "food", kicker: "Step 10 of 13 • Food", title: "What flies in your room?", scenario: "Roomie orders chicken biryani. Room smells for 3 hours. Are you chill?", type: "single", field: "food" },
  { id: "clean", kicker: "Step 11 of 13 • Safai", title: "How clean is your side?", scenario: "Mom does a video call. She asks to see your bed. What's she gonna see?", type: "single", field: "cleanliness" },
  { id: "guests", kicker: "Step 12 of 13 • People", title: "Friends, calls & alarms?", scenario: "Three situations: friend crashes unannounced, 1-hour girlfriend call on speaker, 5 snoozed alarms. Your rule?", type: "single", field: "guests" },
  { id: "final", kicker: "Step 13 of 13 • Budget + Habits", title: "Last one: budget & lifestyle", scenario: "Be honest — money fights ruin more friendships than anything. What's your PG budget and party truth?", type: "slider" },
];

const OPTION_MAP: Record<string, { value: string; label: string; desc: string; emoji: string }[]> = {
  wakeUp: [
    { value: "5:30 AM", label: "5:30 AM", desc: "Brahma-muhurta topper", emoji: "🌅" },
    { value: "6:00 AM", label: "6:00 AM", desc: "Gym + chai + newspaper", emoji: "☀️" },
    { value: "6:30 AM", label: "6:30 AM", desc: "Balanced fresher", emoji: "⏰" },
    { value: "7:30 AM", label: "7:30 AM", desc: "Snooze enjoyer", emoji: "😴" },
    { value: "8:30 AM", label: "8:30 AM", desc: "Night owl survivor", emoji: "🦉" },
    { value: "9:00 AM", label: "9:00 AM", desc: "Online class bunk-mode", emoji: "🛌" },
  ],
  collegeHours: [
    { value: "7 AM – 1 PM Coaching + 3 – 9 PM Self-study", label: "Kota mode", desc: "7 AM–1 PM coaching + self-study", emoji: "📚" },
    { value: "8 AM – 2 PM Classes", label: "DU morning", desc: "8 AM–2 PM + societies", emoji: "🏛️" },
    { value: "9 AM – 4 PM College + Labs", label: "BTech grind", desc: "9 AM–4 PM labs + clubs", emoji: "💻" },
    { value: "8 AM – 8 PM Library", label: "UPSC library", desc: "8 AM–8 PM library life", emoji: "📖" },
    { value: "10 AM – 5 PM College", label: "Chill college", desc: "10 AM–5 PM, evenings free", emoji: "🎒" },
  ],
  peakStudy: [
    { value: "Early Morning 5 – 8 AM", label: "Early morning", desc: "5–8 AM, chai + revision", emoji: "🌄" },
    { value: "Daytime 10 AM – 4 PM", label: "Daytime", desc: "Between classes", emoji: "☀️" },
    { value: "Evening 5 – 10 PM", label: "Evening 5–10", desc: "Golden deep-work slot", emoji: "🌆" },
    { value: "Late Night 11 PM – 2 AM", label: "Late night", desc: "11 PM–2 AM beast mode", emoji: "🌙" },
  ],
  sleepTime: [
    { value: "10:30 PM", label: "10:30 PM", desc: "Grandma-approved", emoji: "😇" },
    { value: "11:00 PM", label: "11:00 PM", desc: "Disciplined sleeper", emoji: "🛏️" },
    { value: "11:30 PM", label: "11:30 PM", desc: "Balanced", emoji: "💤" },
    { value: "12:30 AM", label: "12:30 AM", desc: "One more episode…", emoji: "📱" },
    { value: "1:00 AM", label: "1:00 AM", desc: "Night coder", emoji: "💻" },
    { value: "2:00 AM", label: "2:00 AM", desc: "BGMI + assignments", emoji: "🎮" },
  ],
  lighting: [
    { value: "pitch-dark", label: "Pitch dark", desc: "Eye mask on, no light leak", emoji: "🌑" },
    { value: "desk-lamp", label: "Desk lamp only", desc: "My light stays on my desk", emoji: "💡" },
    { value: "full-light", label: "Full tube-light", desc: "I study best in full light", emoji: "💡" },
  ],
  noise: [
    { value: "pin-drop", label: "Pin-drop silence", desc: "Even fan noise annoys me", emoji: "🤫" },
    { value: "lofi-headphones", label: "Lo-fi / headphones", desc: "I'll wear buds, you chill", emoji: "🎧" },
    { value: "group-discussion", label: "Group study", desc: "Discussing = learning", emoji: "🗣️" },
  ],
  ac: [
    { value: "18C-split", label: "18°C all night", desc: "Happy to split high bill", emoji: "❄️" },
    { value: "24C-timer", label: "24°C + timer", desc: "Comfort + savings", emoji: "🌬️" },
    { value: "fan-cooler", label: "Fan / cooler only", desc: "Desi + budget friendly", emoji: "🌀" },
  ],
  food: [
    { value: "strict-veg", label: "Strict veg only", desc: "No non-veg in room, please", emoji: "🥗" },
    { value: "veg-nonveg-ok", label: "Veg & non-veg ok", desc: "Live and let eat", emoji: "🍗" },
    { value: "no-strong-smell", label: "No strong smells", desc: "Anything, but no tadka bomb", emoji: "🍲" },
  ],
  cleanliness: [
    { value: "spotless-daily", label: "Spotless daily", desc: "Bed made, floor mopped", emoji: "✨" },
    { value: "tidy-weekends", label: "Tidy weekends", desc: "Messy weekdays, clean Sunday", emoji: "🧹" },
    { value: "organized-chaos", label: "Organized chaos", desc: "I know where everything is!", emoji: "🌀" },
  ],
  guests: [
    { value: "no-guests-headphones", label: "No guests", desc: "Headphones mandatory, no entry", emoji: "🔇" },
    { value: "occasional-ok", label: "Occasional friends ok", desc: "With heads-up, weekends", emoji: "👋" },
    { value: "open-door", label: "Open-door chill", desc: "Friends, music, good vibes", emoji: "🎉" },
  ],
};

export default function HappyRooms() {
  const [dark, setDark] = useState(true);
  const [compare, setCompare] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [tab, setTab] = useState<Tab>("discover");
  const [onboarded, setOnboarded] = useState(() => load("hr_onboarded", false));
  const [hub, setHub] = useState<string>(() => load("hr_hub", "DU North Campus"));
  const [genderLock, setGenderLock] = useState<GenderLock>(() => load("hr_genderLock", "boys" as GenderLock));
  const [statusChoice, setStatusChoice] = useState<StatusChoice>(() => load("hr_status", "hunting" as StatusChoice));
  const [answers, setAnswers] = useState<UserAnswers>(() => load("hr_answers", DEFAULT_ANSWERS));
  const [profileDone, setProfileDone] = useState(() => load("hr_profileDone", false));
  const [interviewStep, setInterviewStep] = useState(0);
  const [isVerified, setIsVerified] = useState(() => load("hr_verified", false));
  const [saved, setSaved] = useState<string[]>(() => load("hr_saved", [] as string[]));
  const [requests, setRequests] = useState<Record<string, { status: "pending" | "accepted"; icebreaker: string; at: number }>>(() => load("hr_requests", {}));
  const [chats, setChats] = useState<Record<string, ChatMsg[]>>(() => load("hr_chats", {}));
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [selected, setSelected] = useState<StudentProfile | null>(null);
  const [showVerify, setShowVerify] = useState(false);
  const [showComplaint, setShowComplaint] = useState(false);
  const [showRequestPicker, setShowRequestPicker] = useState<string | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>(() => load("hr_complaints", [] as Complaint[]));
  const [complaintForm, setComplaintForm] = useState({ partner: "", reason: COMPLAINT_REASONS[0], notes: "" });
  const [agreementPartner, setAgreementPartner] = useState<string>(() => load("hr_agreementPartner", ""));
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState("");
  const [hubFilter, setHubFilter] = useState("All hubs");
  const [showFilters, setShowFilters] = useState(false);
  const [fVerifiedOnly, setFVerifiedOnly] = useState(false);
  const [fVegOnly, setFVegOnly] = useState(false);
  const [fNoSmoke, setFNoSmoke] = useState(false);
  const [fSameGoal, setFSameGoal] = useState(false);
  const [fSameState, setFSameState] = useState(false);
  const [sortBy, setSortBy] = useState<"match" | "budget-low" | "budget-high">("match");
  const [priorityMode, setPriorityMode] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [compareFeed, setCompareFeed] = useState(genderLock);
  if (compareFeed !== genderLock) {
    setCompareFeed(genderLock);
    setCompare([]);
  }

  // persist
  useEffect(() => {
    localStorage.setItem("hr_onboarded", JSON.stringify(onboarded));
    localStorage.setItem("hr_hub", JSON.stringify(hub));
    localStorage.setItem("hr_genderLock", JSON.stringify(genderLock));
    localStorage.setItem("hr_status", JSON.stringify(statusChoice));
    localStorage.setItem("hr_answers", JSON.stringify(answers));
    localStorage.setItem("hr_profileDone", JSON.stringify(profileDone));
    localStorage.setItem("hr_verified", JSON.stringify(isVerified));
    localStorage.setItem("hr_saved", JSON.stringify(saved));
    localStorage.setItem("hr_requests", JSON.stringify(requests));
    localStorage.setItem("hr_chats", JSON.stringify(chats));
    localStorage.setItem("hr_complaints", JSON.stringify(complaints));
    localStorage.setItem("hr_agreementPartner", JSON.stringify(agreementPartner));
  }, [onboarded, hub, genderLock, statusChoice, answers, profileDone, isVerified, saved, requests, chats, complaints, agreementPartner]);

  // restore the saved theme after mount, so server and client first render agree
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (localStorage.getItem("hr_theme") === "light") setDark(false);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Escape closes any open dialog
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSelected(null);
      setShowVerify(false);
      setShowComplaint(false);
      setShowRequestPicker(null);
      setShowCompare(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats, activeChat]);

  const filtered = useMemo(() => {
    let list = STUDENTS.filter((s) => {
      if (genderLock === "boys" && s.gender !== "male") return false;
      if (genderLock === "girls" && s.gender !== "female") return false;
      if (hubFilter !== "All hubs" && s.hub !== hubFilter) return false;
      if (search && !(`${s.name} ${s.college} ${s.goal} ${s.hub}`.toLowerCase().includes(search.toLowerCase()))) return false;
      if (fVerifiedOnly && !s.verified) return false;
      if (fVegOnly && s.food !== "strict-veg") return false;
      if (fNoSmoke && s.substance !== "clean") return false;
      if (fSameGoal && answers.goalTag && s.goalTag !== answers.goalTag) return false;
      if (fSameState && answers.homeState && s.homeState.toLowerCase() !== answers.homeState.toLowerCase()) return false;
      return true;
    });
    const withScore = list.map((s) => ({ s, m: computeMatch(answers, s) }));
    if (sortBy === "match") withScore.sort((a, b) => b.m.score - a.m.score);
    if (sortBy === "budget-low") withScore.sort((a, b) => a.s.budget - b.s.budget);
    if (sortBy === "budget-high") withScore.sort((a, b) => b.s.budget - a.s.budget);
    if (priorityMode) {
      // boost verified + high match in rematch window
      withScore.sort((a, b) => (b.m.score + (b.s.verified ? 3 : 0)) - (a.m.score + (a.s.verified ? 3 : 0)));
    }
    return withScore;
  }, [genderLock, hubFilter, search, fVerifiedOnly, fVegOnly, fNoSmoke, fSameGoal, fSameState, answers, sortBy, priorityMode]);

  const activeComplaint = complaints[complaints.length - 1];

  function daysLeft(c: Complaint) {
    const ms = c.deadline - Date.now();
    return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
  }

  function sendRequest(id: string, ice: string) {
    setRequests((p) => ({ ...p, [id]: { status: "pending", icebreaker: ice, at: Date.now() } }));
    const profile = STUDENTS.find((s) => s.id === id);
    const first: ChatMsg[] = [
      { id: uid(), from: "me", text: ice, at: Date.now() },
      { id: uid(), from: "them", text: `Hey ${answers.name || "there"}! I'm ${profile?.name.split(" ")[0]} — loved your vibe. ${AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)]}`, at: Date.now() + 1000 },
    ];
    setChats((p) => ({ ...p, [id]: [...(p[id] || []), ...first] }));
    setShowRequestPicker(null);
    // auto-accept after 2.5s to simulate real acceptance
    setTimeout(() => {
      setRequests((p) => (p[id] ? { ...p, [id]: { ...p[id], status: "accepted" } } : p));
      setChats((p) => ({
        ...p,
        [id]: [...(p[id] || []), { id: uid(), from: "them", text: "Accepted your roommate request ✅ Let's lock this! Check Agreement tab to draft our pact.", at: Date.now() }],
      }));
    }, 2500);
  }

  function sendChat() {
    if (!activeChat || !chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput("");
    setChats((p) => ({ ...p, [activeChat]: [...(p[activeChat] || []), { id: uid(), from: "me", text, at: Date.now() }] }));
    const profile = STUDENTS.find((s) => s.id === activeChat);
    setTimeout(() => {
      const replies = [
        `True that! Btw my ${profile?.peakStudy} slot is sacred — same for you?`,
        `Haha my mom will love that. Are your parents okay with ${profile?.hub}?`,
        `Okay so AC scene — I'm ${LABELS[profile?.ac || "24C-timer"]}. We can split, dw!`,
        `Let's meet near campus this weekend? I can show you 2 PGs I shortlisted.`,
        `Also I sleep at ${profile?.sleepTime} with ${LABELS[profile?.lighting || "desk-lamp"].toLowerCase()}. Workable?`,
      ];
      setChats((p) => ({
        ...p,
        [activeChat]: [...(p[activeChat] || []), { id: uid(), from: "them", text: replies[Math.floor(Math.random() * replies.length)], at: Date.now() }],
      }));
    }, 1400);
  }

  function toggleSave(id: string) {
    setSaved((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  function agreementText(): string {
    const partner = STUDENTS.find((s) => s.id === agreementPartner);
    const me = answers.name || "Roommate A";
    const them = partner?.name || "Roommate B";
    const myHub = hub;
    return `HAPPYROOMS — OFFICIAL ROOMMATE PACT
Created by Team OG APEX • happyrooms.in

This Roommate Agreement is made on ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
Between: ${me} (${answers.college || "College / Coaching"}) AND ${them} (${partner?.college || "College / Coaching"})
Hub: ${myHub} ${partner ? `• Partner hub: ${partner.hub}` : ""}
Monthly budget understanding: ₹${answers.budget.toLocaleString("en-IN")} / ₹${partner?.budget.toLocaleString("en-IN") || "—"} per month

1. QUIET HOURS: ${answers.peakStudy || partner?.peakStudy || "Evening 5–10 PM"} is sacred deep-study time. ${LABELS[answers.noise as string] || LABELS[partner?.noise || "lofi-headphones"]} rule applies.
2. LIGHTS-OUT: Sleep by ${answers.sleepTime || partner?.sleepTime || "11:30 PM"}. Lighting: ${LABELS[answers.lighting as string] || (partner ? LABELS[partner.lighting] : "Desk lamp only")} after 11:30 PM.
3. AC & BILLS: ${LABELS[answers.ac as string] || (partner ? LABELS[partner.ac] : "24°C + Timer")}. Electricity + WiFi split 50-50. Screenshot bills on the 5th of every month.
4. CLEANLINESS: ${LABELS[answers.cleanliness as string] || (partner ? LABELS[partner.cleanliness] : "Tidy on weekends")}. Dustbin rotation weekly. Mom video-call ready on Sundays.
5. FOOD: ${LABELS[answers.food as string] || (partner ? LABELS[partner.food] : "Strict Veg only")}. No surprise strong smells without heads-up.
6. GUESTS & CALLS: ${LABELS[answers.guests as string] || (partner ? LABELS[partner.guests] : "Occasional friends ok")}. No overnight guests without 24-hr consent. Calls on headphones after 10 PM.
7. ALARMS: ${LABELS[answers.alarms as string] || "Single alarm"}. Snooze limit respected.
8. SUBSTANCE: ${LABELS[answers.substance as string] || "No smoking / drinking"} — zero tolerance if either marks clean.

⭐ 4-MONTH PEACE-OF-MIND SWITCH CLAUSE (Official HAPPYROOMS Policy):
"If either roommate feels incompatible or unhappy with their partner after moving in, they can submit an official Complaint / Switch Request on HAPPYROOMS. Once filed, both roommates are granted a fair 4-month transition period to search, match, and select a new roommate smoothly — preventing sudden mid-semester stress, arguments, or unexpected rent burdens."

Signed digitally via HAPPYROOMS ✅
${me} ___________    ${them} ___________
Witness: HAPPYROOMS by Team OG APEX`;
  }

  const matchList = Object.keys(requests);
  const chatProfiles = STUDENTS.filter((s) => matchList.includes(s.id) || (chats[s.id] && chats[s.id].length > 0));

  /* ---------- UI pieces ---------- */
  return (
    <div className="relative isolate min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* BACKGROUND — fixed behind all content, never takes clicks */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <WireTerrain {...TERRAIN_THEME[dark ? "dark" : "light"]} density={64} speed={30} relief={90} sunSize={70} hover={60} />
      </div>

      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl dark:bg-slate-950/85 dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3">
          <button onClick={() => setTab("discover")} className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" width={40} height={40} className="h-10 w-10 rounded-xl shadow-lg shadow-indigo-600/25" />
            <span className="text-left leading-none">
              <span className="block text-[19px] font-extrabold tracking-tight">
                HAPPY<span className="text-indigo-600 dark:text-indigo-400">ROOMS</span>
              </span>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                <Sparkles className="h-3 w-3" /> by Team OG APEX
              </span>
            </span>
          </button>
          <nav className="hidden items-center gap-1 lg:flex">
            {([
              { k: "discover", label: "Discover", icon: Search },
              { k: "builder", label: "Build My Profile", icon: GraduationCap },
              { k: "matches", label: "Matches & Chat", icon: MessageCircle },
              { k: "agreement", label: "Agreement & Switch Policy", icon: FileText },
            ] as const).map((n) => (
              <button
                key={n.k}
                onClick={() => setTab(n.k)}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${tab === n.k ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
              >
                <n.icon className="h-4 w-4" /> {n.label}
                {n.k === "matches" && matchList.length > 0 && (
                  <span className="ml-1 grid h-5 w-5 place-items-center rounded-full bg-rose-500 text-[11px] text-white">{matchList.length}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={() => { setDark(!dark); localStorage.setItem("hr_theme", dark ? "light" : "dark"); }} aria-label="toggle theme" className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button onClick={() => setShowVerify(true)} className="hidden items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 sm:flex dark:bg-white dark:text-slate-900">
              {isVerified ? <BadgeCheck className="h-4 w-4 text-sky-400" /> : <ShieldCheck className="h-4 w-4" />}
              {isVerified ? "Verified" : "Get Verified"}
            </button>
          </div>
        </div>
        {/* mobile nav */}
        <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 lg:hidden dark:border-slate-800">
          {([
            { k: "discover", label: "Discover", icon: Search },
            { k: "builder", label: "Build Profile", icon: GraduationCap },
            { k: "matches", label: "Chat", icon: MessageCircle },
            { k: "agreement", label: "Agreement", icon: FileText },
          ] as const).map((n) => (
            <button key={n.k} onClick={() => setTab(n.k)} className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-bold ${tab === n.k ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"}`}>
              <n.icon className="h-4 w-4" /> {n.label}
            </button>
          ))}
        </div>
      </header>

      {/* HERO — only on discover & not onboarded? Always show compact hero on discover */}
      {tab === "discover" && !onboarded && (
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/90 via-violet-600/80 to-fuchsia-600/70" />
          <div className="absolute inset-0 opacity-20 [background:radial-gradient(circle_at_20%_20%,white,transparent_40%),radial-gradient(circle_at_80%_10%,white,transparent_30%),radial-gradient(circle_at_50%_90%,white,transparent_40%)]" />
          <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
            <div className="text-white">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold backdrop-blur">
                <PartyPopper className="h-4 w-4" /> Created by Team OG APEX • For Indian freshers & aspirants
              </div>
              <h1 className="mt-4 text-[clamp(2rem,5vw,3.6rem)] font-black leading-[1.02] tracking-tight">
                HAPPYROOMS — Find a roommate who won&apos;t ruin your semester.
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/85">
                Lifestyle-first matching for DU, Kota, Pune, Bengaluru & South Delhi. No brokers. No fake listings. Just 11:30 PM lights, AC bills, mess food & vibes — matched honestly.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 text-[12px] font-semibold">
                {["JEE • NEET • UPSC", "Gender-locked safety", "Verified students", "4-month switch promise"].map((t) => (
                  <span key={t} className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">{t}</span>
                ))}
              </div>
            </div>
            {/* onboarding card */}
            <div className="rounded-3xl bg-white p-5 text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-white sm:p-6">
              <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-600">Step 0 • Campus-first onboarding</p>
              <h3 className="mt-1 text-xl font-extrabold">Where are you headed?</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Pick hub, safety feed & stay status. You can change later.</p>
              <label className="mt-4 block text-xs font-bold uppercase tracking-wide text-slate-500">Target hub / campus</label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {HUBS.map((h) => (
                  <button key={h} onClick={() => setHub(h)} className={`rounded-2xl border p-3 text-left text-[13px] font-bold leading-tight transition ${hub === h ? "border-indigo-600 bg-indigo-50 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-100" : "border-slate-200 hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"}`}>
                    <MapPin className="mb-1 h-4 w-4 text-indigo-600" /> {h}
                  </button>
                ))}
              </div>
              <label className="mt-4 block text-xs font-bold uppercase tracking-wide text-slate-500">Gender-locked feed 🔒</label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button onClick={() => setGenderLock("boys")} className={`rounded-2xl border p-3 text-left transition ${genderLock === "boys" ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 dark:border-slate-700"}`}>
                  <p className="text-sm font-extrabold">♂ Boys-Only</p>
                  <p className={`text-xs ${genderLock === "boys" ? "text-white/80" : "text-slate-500"}`}>Strict male feed</p>
                </button>
                <button onClick={() => setGenderLock("girls")} className={`rounded-2xl border p-3 text-left transition ${genderLock === "girls" ? "border-pink-600 bg-pink-600 text-white" : "border-slate-200 dark:border-slate-700"}`}>
                  <p className="text-sm font-extrabold">♀ Girls-Only</p>
                  <p className={`text-xs ${genderLock === "girls" ? "text-white/80" : "text-slate-500"}`}>Strict female feed</p>
                </button>
              </div>
              <label className="mt-4 block text-xs font-bold uppercase tracking-wide text-slate-500">Your status</label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button onClick={() => setStatusChoice("have-room")} className={`rounded-2xl border p-3 text-left text-[13px] font-bold transition ${statusChoice === "have-room" ? "border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "border-slate-200 dark:border-slate-700"}`}>🏠 Already have PG / Room<span className="block text-xs font-normal opacity-70">Need +1 roomie</span></button>
                <button onClick={() => setStatusChoice("hunting")} className={`rounded-2xl border p-3 text-left text-[13px] font-bold transition ${statusChoice === "hunting" ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100" : "border-slate-200 dark:border-slate-700"}`}>🔍 Hunting together<span className="block text-xs font-normal opacity-70">Find + shortlist PG</span></button>
              </div>
              <button
                onClick={() => {
                  setOnboarded(true);
                  setTab("builder");
                }}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-[15px] font-extrabold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-700"
              >
                Start my vibe interview <ArrowRight className="h-4 w-4" />
              </button>
              <button onClick={() => setOnboarded(true)} className="mt-2 w-full py-2 text-center text-[13px] font-semibold text-slate-500 hover:underline">Skip for now, just explore →</button>
            </div>
          </div>
          {/* trust strip */}
          <div className="relative border-t border-white/15 bg-black/15 backdrop-blur">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 text-[13px] font-semibold text-white/90">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> {STUDENTS.filter((s) => s.verified).length} verified mock profiles live</span>
              <span className="flex items-center gap-1.5"><Star className="h-4 w-4" /> Brutally honest match %</span>
              <span className="flex items-center gap-1.5"><FileText className="h-4 w-4" /> Official agreement + 4-month switch</span>
              <span className="ml-auto hidden sm:block">Parent-approved • Broker-free • Gen-Z friendly</span>
            </div>
          </div>
        </section>
      )}

      {/* compact onboarding bar when onboarded */}
      {tab === "discover" && onboarded && (
        <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 text-[13px]">
            <span className="flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200"><MapPin className="h-3.5 w-3.5" /> {hub}</span>
            <button onClick={() => setGenderLock(genderLock === "boys" ? "girls" : "boys")} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold ${genderLock === "boys" ? "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200" : "bg-pink-50 text-pink-700 dark:bg-pink-950 dark:text-pink-200"}`}>
              <Lock className="h-3.5 w-3.5" /> {genderLock === "boys" ? "Boys-Only 🔒" : "Girls-Only 🔒"} <span className="opacity-60">(tap to switch)</span>
            </button>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">{statusChoice === "have-room" ? "🏠 Have room" : "🔍 Hunting together"}</span>
            {!profileDone && (
              <button onClick={() => setTab("builder")} className="ml-auto flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 font-bold text-amber-800 hover:bg-amber-200">⚡ Complete vibe interview to unlock true match %</button>
            )}
            {profileDone && (
              <span className="ml-auto flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"><BadgeCheck className="h-4 w-4" /> {answers.name || "Profile"} • {answers.goalTag || "Aspirant"} • ₹{answers.budget.toLocaleString("en-IN")}</span>
            )}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 pb-20">
        {/* DISCOVER */}
        {tab === "discover" && (
          <section className="pt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Discover roomies {priorityMode ? "⚡ Priority Rematch" : ""}</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{filtered.length} students • {genderLock === "boys" ? "Boys-only" : "Girls-only"} feed • Sorted by compatibility {profileDone ? "from your interview" : "(complete interview for true scores)"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, college, JEE…" className="w-40 bg-transparent text-sm outline-none placeholder:text-slate-400 sm:w-52" />
                </div>
                <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold ${showFilters ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"}`}>
                  <SlidersHorizontal className="h-4 w-4" /> Filters
                </button>
              </div>
            </div>

            {showFilters && (
              <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="text-sm font-semibold">Hub
                    <select value={hubFilter} onChange={(e) => setHubFilter(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2.5 text-sm dark:border-slate-700">
                      <option>All hubs</option>{HUBS.map((h) => <option key={h}>{h}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">Sort
                    <select value={sortBy} onChange={(e) => setSortBy(e.target.value as never)} className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2.5 text-sm dark:border-slate-700">
                      <option value="match">Best match %</option>
                      <option value="budget-low">Budget: low → high</option>
                      <option value="budget-high">Budget: high → low</option>
                    </select>
                  </label>
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-2 pt-5">
                    {[
                      { k: "verified", v: fVerifiedOnly, s: setFVerifiedOnly, label: "Verified ID only" },
                      { k: "veg", v: fVegOnly, s: setFVegOnly, label: "Strict Veg only" },
                      { k: "nosmoke", v: fNoSmoke, s: setFNoSmoke, label: "Non-smoker only" },
                      { k: "goal", v: fSameGoal, s: setFSameGoal, label: `Same goal${answers.goalTag ? ` (${answers.goalTag})` : ""}` },
                      { k: "state", v: fSameState, s: setFSameState, label: `Same state${answers.homeState ? ` (${answers.homeState})` : ""}` },
                    ].map((f) => (
                      <button key={f.k} onClick={() => f.s(!f.v)} className={`rounded-full px-3 py-1.5 text-[13px] font-bold transition ${f.v ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>{f.v ? "✓ " : ""}{f.label}</button>
                    ))}
                    {(fVerifiedOnly || fVegOnly || fNoSmoke || fSameGoal || fSameState) && (
                      <button onClick={() => { setFVerifiedOnly(false); setFVegOnly(false); setFNoSmoke(false); setFSameGoal(false); setFSameState(false); setHubFilter("All hubs"); setSearch(""); }} className="text-[13px] font-bold text-rose-600 hover:underline">Clear all</button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {!profileDone && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-600 p-4 text-white sm:p-5">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/20"><Flame className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold">Your match scores are previews right now</p>
                  <p className="text-[13px] text-white/80">Take the 2-min vibe interview — no boring checkboxes, just real PG scenarios — to unlock brutal-honesty breakdowns.</p>
                </div>
                <button onClick={() => setTab("builder")} className="rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-indigo-700 hover:bg-indigo-50">Build my profile →</button>
              </div>
            )}

            {filtered.length === 0 ? (
              <div className="mt-8 grid place-items-center rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-slate-100 dark:bg-slate-800">😅</div>
                <h3 className="mt-3 text-lg font-extrabold">No roomies pass those filters</h3>
                <p className="mt-1 max-w-sm text-sm text-slate-500">Filters too strict — Kota + strict veg + same state is rare! Try clearing one filter.</p>
                <button onClick={() => { setFVerifiedOnly(false); setFVegOnly(false); setFNoSmoke(false); setFSameGoal(false); setFSameState(false); setHubFilter("All hubs"); setSearch(""); }} className="mt-4 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">Clear filters</button>
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map(({ s, m }) => (
                  <article key={s.id} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`); }} className="spotlight group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_8px_30px_rgba(0,0,0,0.04)] transition hover:-translate-y-1 hover:shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className={`relative bg-gradient-to-br ${s.color} p-4 text-white`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20 text-lg font-black backdrop-blur">{initials(s.name)}</span>
                          <div>
                            <p className="flex items-center gap-1 font-extrabold leading-tight">{s.name}, {s.age} {s.verified && <BadgeCheck className="h-4 w-4 text-sky-200" />}</p>
                            <p className="text-[12px] text-white/85">{s.college}</p>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-black shadow ${m.score >= 85 ? "bg-emerald-400 text-emerald-950" : m.score >= 70 ? "bg-amber-300 text-amber-950" : "bg-white/20 text-white"}`}>{m.score}% match</span>
                      </div>
                      <p className="mt-3 rounded-2xl bg-black/20 p-2.5 text-[13px] italic backdrop-blur">“{s.tagline}”</p>
                    </div>
                    <div className="p-4">
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">📍 {s.hub}</span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">🎯 {s.goalTag}</span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">💰 ₹{s.budget.toLocaleString("en-IN")}/mo</span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">{s.hasRoom ? "🏠 Has room" : "🔍 Hunting"}</span>
                      </div>
                      <div className="mt-3 flex items-center gap-3 text-[12px] text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {s.sleepTime} sleep</span>
                        <span className="flex items-center gap-1"><Lightbulb className="h-3.5 w-3.5" /> {LABELS[s.lighting]}</span>
                      </div>
                      {m.vibes.length > 0 && (
                        <div className="mt-3">
                          <p className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-600">Why you&apos;ll vibe</p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {m.vibes.slice(0, 3).map((v) => <span key={v} className="rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">✓ {v}</span>)}
                          </div>
                        </div>
                      )}
                      {m.frictions.length > 0 && (
                        <div className="mt-2">
                          <div className="flex flex-wrap gap-1.5">
                            {m.frictions.slice(0, 1).map((f) => <span key={f} className="rounded-full bg-amber-50 px-2.5 py-1 text-[12px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">⚠ {f}</span>)}
                          </div>
                        </div>
                      )}
                      <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                        <button onClick={() => setSelected(s)} className="rounded-2xl border border-slate-200 py-2.5 text-sm font-bold hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700">View Complete Profile</button>
                        <button onClick={() => toggleSave(s.id)} aria-label="save" className={`grid w-11 place-items-center rounded-2xl border transition ${saved.includes(s.id) ? "border-rose-300 bg-rose-50 text-rose-600" : "border-slate-200 dark:border-slate-700"}`}>
                          <Heart className={`h-4 w-4 ${saved.includes(s.id) ? "fill-rose-500 text-rose-500" : ""}`} />
                        </button>
                      </div>
                      <button
                        onClick={() => setCompare((c) => (c.includes(s.id) ? c.filter((x) => x !== s.id) : [...c, s.id]))}
                        disabled={!compare.includes(s.id) && compare.length >= 3}
                        aria-pressed={compare.includes(s.id)}
                        className={`mt-2 w-full rounded-2xl border py-2 text-[13px] font-bold transition active:scale-[0.98] disabled:opacity-40 ${compare.includes(s.id) ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200" : "border-dashed border-slate-300 hover:border-indigo-400 dark:border-slate-700"}`}
                      >
                        {compare.includes(s.id) ? "✓ Added to compare" : "+ Compare"}
                      </button>
                      {requests[s.id] ? (
                        <button onClick={() => { setTab("matches"); setActiveChat(s.id); }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700">
                          <MessageCircle className="h-4 w-4" /> {requests[s.id].status === "accepted" ? "Accepted — Chat now" : "Requested — Check chat"} →
                        </button>
                      ) : (
                        <button onClick={() => setShowRequestPicker(s.id)} className="mt-2 w-full rounded-2xl bg-indigo-600 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-700">Send Roommate Request</button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* BUILDER */}
        {tab === "builder" && (
          <section className="mx-auto max-w-3xl pt-6">
            {!profileDone ? (
              <InterviewFlow
                step={interviewStep}
                setStep={setInterviewStep}
                answers={answers}
                setAnswers={setAnswers}
                onDone={() => { setProfileDone(true); setTab("discover"); }}
              />
            ) : (
              <div>
                <div className="overflow-hidden rounded-3xl border border-emerald-200 bg-white dark:border-emerald-900 dark:bg-slate-900">
                  <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-6 text-white">
                    <p className="flex items-center gap-2 text-sm font-bold"><PartyPopper className="h-4 w-4" /> Verified honest profile compiled</p>
                    <h2 className="mt-1 text-2xl font-black">{answers.name || "Your"} — Complete Roommate Profile {isVerified && "✓"}</h2>
                    <p className="text-white/85 text-sm">{answers.college || "College"} • {answers.goalTag || "Aspirant"} • {answers.homeState || "India"} • ₹{answers.budget.toLocaleString("en-IN")}/mo</p>
                  </div>
                  <div className="p-5">
                    <MiniTimeline answers={answers} />
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 text-[13px]">
                      {[
                        ["🌙 Lighting", LABELS[answers.lighting] || "—"],
                        ["🔇 Noise", LABELS[answers.noise] || "—"],
                        ["❄️ AC", LABELS[answers.ac] || "—"],
                        ["🥗 Food", LABELS[answers.food] || "—"],
                        ["🧹 Cleanliness", LABELS[answers.cleanliness] || "—"],
                        ["👋 Guests", LABELS[answers.guests] || "—"],
                        ["⏰ Alarms", LABELS[answers.alarms] || "—"],
                        ["🚭 Lifestyle", LABELS[answers.substance] || "—"],
                      ].map(([k, v]) => (
                        <div key={k} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800"><p className="font-bold">{k}</p><p className="text-slate-600 dark:text-slate-300">{v}</p></div>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">{answers.hobbies.map((h) => <span key={h} className="rounded-full bg-indigo-50 px-3 py-1 text-[13px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">{h}</span>)}</div>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button onClick={() => { setProfileDone(false); setInterviewStep(0); }} className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-bold dark:border-slate-700">↻ Retake interview</button>
                      <button onClick={() => setTab("discover")} className="rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white">See my matches →</button>
                      {!isVerified && <button onClick={() => setShowVerify(true)} className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-slate-900">Get Verified ✓</button>}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* MATCHES */}
        {tab === "matches" && (
          <section className="pt-6">
            <h2 className="text-2xl font-black">Matches & Chat</h2>
            <p className="text-sm text-slate-500">Requests, saved roomies & live chat. Unlock WhatsApp / Instagram once you vibe.</p>
            {chatProfiles.length === 0 && saved.length === 0 ? (
              <div className="mt-6 grid place-items-center rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
                <MessageCircle className="h-10 w-10 text-slate-300" />
                <h3 className="mt-3 font-extrabold">No matches yet</h3>
                <p className="text-sm text-slate-500">Send a roommate request from Discover with an icebreaker — chats appear here instantly.</p>
                <button onClick={() => setTab("discover")} className="mt-4 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">Go to Discover →</button>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 lg:grid-cols-[320px_1fr]">
                <div className="space-y-2">
                  {saved.length > 0 && (
                    <div className="rounded-3xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                      <p className="px-1 pb-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">❤️ Saved ({saved.length})</p>
                      {saved.map((id) => {
                        const s = STUDENTS.find((x) => x.id === id);
                        if (!s) return null;
                        return (
                          <div key={id} className="flex items-center gap-2 rounded-2xl p-2 hover:bg-slate-50 dark:hover:bg-slate-800">
                            <span className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ${s.color} text-xs font-black text-white`}>{initials(s.name)}</span>
                            <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{s.name}</p><p className="text-xs text-slate-500">{s.hub}</p></div>
                            {!requests[id] && <button onClick={() => setShowRequestPicker(id)} className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950">Request</button>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="rounded-3xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <p className="px-1 pb-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">💬 Chats ({chatProfiles.length})</p>
                    {chatProfiles.map((s) => {
                      const last = chats[s.id]?.[chats[s.id].length - 1];
                      const st = requests[s.id]?.status;
                      return (
                        <button key={s.id} onClick={() => setActiveChat(s.id)} className={`flex w-full items-center gap-2 rounded-2xl p-2 text-left transition ${activeChat === s.id ? "bg-indigo-50 dark:bg-indigo-950" : "hover:bg-slate-50 dark:hover:bg-slate-800"}`}>
                          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${s.color} text-xs font-black text-white`}>{initials(s.name)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1 text-sm font-bold">{s.name} {s.verified && <BadgeCheck className="h-3.5 w-3.5 text-sky-500" />} {st === "pending" && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">pending</span>} {st === "accepted" && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-800">accepted</span>}</span>
                            <span className="block truncate text-xs text-slate-500">{last ? `${last.from === "me" ? "You: " : ""}${last.text}` : "Tap to chat"}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                  {!activeChat ? (
                    <div className="grid h-96 place-items-center p-8 text-center">
                      <div><p className="text-4xl">💭</p><p className="mt-2 font-extrabold">Pick a chat to start talking</p><p className="text-sm text-slate-500">Simulated real-time replies — try sending “AC scene?”</p></div>
                    </div>
                  ) : (() => {
                    const s = STUDENTS.find((x) => x.id === activeChat)!;
                    const msgs = chats[s.id] || [];
                    const unlocked = msgs.length >= 4 || requests[s.id]?.status === "accepted";
                    return (
                      <div className="flex h-[560px] flex-col">
                        <div className={`flex items-center gap-3 bg-gradient-to-r ${s.color} p-4 text-white`}>
                          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/20 font-black">{initials(s.name)}</span>
                          <div className="flex-1"><p className="flex items-center gap-1 font-extrabold">{s.name} {s.verified && <BadgeCheck className="h-4 w-4" />}</p><p className="text-xs text-white/80">● online • {s.college}</p></div>
                          <button onClick={() => setSelected(s)} className="rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold backdrop-blur hover:bg-white/30">Profile</button>
                        </div>
                        <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950">
                          {msgs.map((m) => (
                            <div key={m.id} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
                              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed shadow-sm ${m.from === "me" ? "rounded-br-md bg-indigo-600 text-white" : "rounded-bl-md border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"}`}>{m.text}</div>
                            </div>
                          ))}
                          <div ref={chatEndRef} />
                        </div>
                        <div className="border-t border-slate-200 p-3 dark:border-slate-700">
                          {unlocked ? (
                            <div className="mb-2 flex flex-wrap gap-2 text-[12px] font-bold">
                              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"><Phone className="h-3.5 w-3.5" /> {s.whatsapp}</span>
                              <span className="flex items-center gap-1 rounded-full bg-pink-50 px-3 py-1.5 text-pink-700 dark:bg-pink-950 dark:text-pink-200"><AtSign className="h-3.5 w-3.5" /> {s.instagram}</span>
                              <button onClick={() => { setAgreementPartner(s.id); setTab("agreement"); }} className="flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1.5 text-white"><FileText className="h-3.5 w-3.5" /> Draft pact</button>
                            </div>
                          ) : (
                            <p className="mb-2 flex items-center gap-1 text-[12px] font-semibold text-slate-500"><Lock className="h-3.5 w-3.5" /> Chat a little more to unlock WhatsApp / Instagram</p>
                          )}
                          <div className="flex gap-2">
                            <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()} placeholder={`Message ${s.name.split(" ")[0]}…`} className="flex-1 rounded-full border border-slate-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-indigo-400 dark:border-slate-700" />
                            <button onClick={sendChat} className="grid h-10 w-10 place-items-center rounded-full bg-indigo-600 text-white hover:bg-indigo-700"><Send className="h-4 w-4" /></button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </section>
        )}

        {/* AGREEMENT */}
        {tab === "agreement" && (
          <section className="pt-6">
            <div className="rounded-3xl bg-gradient-to-r from-slate-900 to-indigo-900 p-6 text-white sm:p-8">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold"><ShieldCheck className="h-3.5 w-3.5" /> HAPPYROOMS by Team OG APEX • Official protection</p>
              <h2 className="mt-3 text-2xl font-black sm:text-3xl">Roommate Agreement & 4-Month Switch Policy</h2>
              <p className="mt-2 max-w-2xl text-sm text-white/80">Auto-drafted from both roommates&apos; interview answers. No broker fights, no sudden ghosting mid-semester. Parent-approved on paper.</p>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-[380px_1fr]">
              <div className="space-y-4">
                <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
                  <p className="text-sm font-extrabold">1️⃣ Choose your roomie for the pact</p>
                  <select value={agreementPartner} onChange={(e) => setAgreementPartner(e.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-transparent p-3 text-sm font-semibold dark:border-slate-700">
                    <option value="">Select a student…</option>
                    {STUDENTS.filter((s) => (genderLock === "boys" ? s.gender === "male" : s.gender === "female")).map((s) => <option key={s.id} value={s.id}>{s.name} • {s.hub} • ₹{s.budget.toLocaleString("en-IN")}</option>)}
                  </select>
                  {!profileDone && <p className="mt-2 rounded-2xl bg-amber-50 p-3 text-[13px] font-semibold text-amber-800">⚠ Complete your vibe interview first — the pact uses your answers for quiet hours, AC, food etc.</p>}
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(agreementText());
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 py-2.5 text-sm font-bold dark:border-slate-700"
                    ><Copy className="h-4 w-4" /> {copied ? "Copied!" : "Copy"}</button>
                    <button
                      onClick={() => {
                        const blob = new Blob([agreementText()], { type: "text/plain" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "HAPPYROOMS-roommate-pact.txt";
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 py-2.5 text-sm font-bold text-white"
                    ><Download className="h-4 w-4" /> Download</button>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
                  <p className="flex items-center gap-2 font-extrabold"><AlertTriangle className="h-4 w-4 text-amber-500" /> Facing issues?</p>
                  <p className="mt-1 text-[13px] text-slate-500">File an official complaint. Both get a fair 120-day rematch window — no sudden rent burden.</p>
                  <button onClick={() => setShowComplaint(true)} className="mt-3 w-full rounded-2xl bg-rose-600 py-2.5 text-sm font-extrabold text-white hover:bg-rose-700">File a Complaint / Request Switch</button>
                  {activeComplaint && (
                    <div className="mt-4 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800">
                      <p className="flex items-center gap-1.5 text-[13px] font-extrabold"><Timer className="h-4 w-4 text-indigo-600" /> Active 4-Month Rematch Window</p>
                      <p className="mt-1 text-[13px]"><b>{activeComplaint.partnerName}</b> • {activeComplaint.reason}</p>
                      <p className="text-xs text-slate-500">Filed {new Date(activeComplaint.filedAt).toLocaleDateString("en-IN")} • {daysLeft(activeComplaint)} days left of 120</p>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500" style={{ width: `${Math.max(4, Math.min(100, ((Date.now() - activeComplaint.filedAt) / (activeComplaint.deadline - activeComplaint.filedAt)) * 100))}%` }} />
                      </div>
                      <button onClick={() => { setPriorityMode(true); setTab("discover"); }} className="mt-2 w-full rounded-xl bg-indigo-600 py-2 text-[13px] font-bold text-white">⚡ Jump to Discover with priority matching</button>
                    </div>
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 dark:border-slate-800">
                  <p className="flex items-center gap-2 text-sm font-extrabold"><FileText className="h-4 w-4 text-indigo-600" /> LIVE PREVIEW • HAPPYROOMS pact</p>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">by Team OG APEX</span>
                </div>
                <pre className="max-h-[640px] overflow-auto whitespace-pre-wrap p-5 font-mono text-[12.5px] leading-relaxed">{agreementText()}</pre>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-3">
          <div>
            <p className="text-lg font-black">HAPPY<span className="text-indigo-600">ROOMS</span> <span className="ml-1 rounded-full bg-indigo-50 px-2 py-0.5 align-middle text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">by Team OG APEX</span></p>
            <p className="mt-2 text-sm text-slate-500">Lifestyle-first roommate compatibility for Indian freshers & aspirants. Not a broker site. Parent-approved, Gen-Z loved.</p>
          </div>
          <div className="text-sm">
            <p className="font-extrabold">Hubs we serve</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{HUBS.map((h) => <span key={h} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold dark:bg-slate-800">{h}</span>)}</div>
          </div>
          <div className="text-sm">
            <p className="font-extrabold">Our promise</p>
            <p className="mt-2 rounded-2xl bg-slate-50 p-3 text-[13px] leading-relaxed dark:bg-slate-800">4-month peace-of-mind switch: if you&apos;re unhappy after moving in, file a switch request and get 120 days to rematch — no stress, no fights.</p>
          </div>
        </div>
        <div className="border-t border-slate-100 py-4 text-center text-[13px] font-semibold text-slate-500 dark:border-slate-800">HAPPYROOMS — Created by Team OG APEX • Made with ❤️ for India&apos;s students</div>
      </footer>

      {/* COMPARE BAR */}
      {tab === "discover" && compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-full border border-slate-200 bg-white/95 py-2 pl-5 pr-2 shadow-2xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
          <span className="text-sm font-bold">{compare.length} of 3 selected</span>
          <button onClick={() => setCompare([])} className="text-[13px] font-semibold text-slate-500 hover:underline">Clear</button>
          <button onClick={() => setShowCompare(true)} disabled={compare.length < 2} className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-extrabold text-white disabled:opacity-40">Compare</button>
        </div>
      )}

      {/* COMPARE MODAL */}
      {showCompare && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setShowCompare(false)}>
          <div role="dialog" aria-modal="true" aria-label="Compare roommates" className="max-h-[85vh] w-full max-w-3xl overflow-auto rounded-3xl bg-white p-5 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h3 className="text-lg font-black">Side-by-side compare</h3><button onClick={() => setShowCompare(false)} aria-label="close"><X className="h-5 w-5" /></button></div>
            <table className="mt-3 w-full min-w-[480px] text-left text-[13px]">
              <thead>
                <tr>
                  <th />
                  {compare.map((id) => <th key={id} className="p-2 font-extrabold">{STUDENTS.find((s) => s.id === id)?.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {([
                  ["Match", (s: StudentProfile) => (profileDone ? `${computeMatch(answers, s).score}%` : `${computeMatch(answers, s).score}% (preview)`)],
                  ["Verified", (s: StudentProfile) => (s.verified ? "Yes" : "Not yet")],
                  ["Hub", (s: StudentProfile) => s.hub],
                  ["Budget", (s: StudentProfile) => `₹${s.budget.toLocaleString("en-IN")}/mo`],
                  ["Sleep", (s: StudentProfile) => s.sleepTime],
                  ["Wake-up", (s: StudentProfile) => s.wakeUp],
                  ["Lighting", (s: StudentProfile) => LABELS[s.lighting]],
                  ["Noise", (s: StudentProfile) => LABELS[s.noise]],
                  ["AC", (s: StudentProfile) => LABELS[s.ac]],
                  ["Food", (s: StudentProfile) => LABELS[s.food]],
                  ["Cleanliness", (s: StudentProfile) => LABELS[s.cleanliness]],
                  ["Guests", (s: StudentProfile) => LABELS[s.guests]],
                  ["Lifestyle", (s: StudentProfile) => LABELS[s.substance]],
                ] as const).map(([label, value]) => (
                  <tr key={label} className="border-t border-slate-200 dark:border-slate-700">
                    <th className="p-2 font-bold text-slate-500">{label}</th>
                    {compare.map((id) => {
                      const s = STUDENTS.find((x) => x.id === id);
                      return <td key={id} className="p-2">{s ? value(s) : "—"}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PROFILE MODAL */}
      {selected && (
        <ProfileModal
          s={selected}
          user={answers}
          onClose={() => setSelected(null)}
          onRequest={() => { setSelected(null); setShowRequestPicker(selected.id); }}
          saved={saved.includes(selected.id)}
          onSave={() => toggleSave(selected.id)}
          requested={!!requests[selected.id]}
        />
      )}

      {/* REQUEST PICKER */}
      {showRequestPicker && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm" onClick={() => setShowRequestPicker(null)}>
          <div className="w-full max-w-md rounded-3xl bg-white p-6 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h3 className="text-lg font-black">Pick an icebreaker 🧊</h3><button onClick={() => setShowRequestPicker(null)}><X className="h-5 w-5" /></button></div>
            <p className="text-sm text-slate-500">Low-friction first hello — no awkward “hi”.</p>
            <div className="mt-3 space-y-2">
              {ICEBREAKERS.map((b) => (
                <button key={b} onClick={() => sendRequest(showRequestPicker, b)} className="w-full rounded-2xl border border-slate-200 p-3 text-left text-sm font-semibold hover:border-indigo-400 hover:bg-indigo-50 dark:border-slate-700 dark:hover:bg-indigo-950">{b}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VERIFY MODAL */}
      {showVerify && (
        <VerifyModal
          onClose={() => setShowVerify(false)}
          onDone={() => { setIsVerified(true); setShowVerify(false); }}
          already={isVerified}
        />
      )}

      {/* COMPLAINT MODAL */}
      {showComplaint && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm" onClick={() => setShowComplaint(false)}>
          <div className="w-full max-w-md rounded-3xl bg-white p-6 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h3 className="text-lg font-black">File complaint / Switch request</h3><button onClick={() => setShowComplaint(false)}><X className="h-5 w-5" /></button></div>
            <label className="mt-3 block text-xs font-bold uppercase text-slate-500">Roommate</label>
            <select value={complaintForm.partner} onChange={(e) => setComplaintForm({ ...complaintForm, partner: e.target.value })} className="mt-1 w-full rounded-2xl border border-slate-200 bg-transparent p-3 text-sm dark:border-slate-700">
              <option value="">Select…</option>
              {STUDENTS.map((s) => <option key={s.id} value={s.name}>{s.name} • {s.hub}</option>)}
              <option value="Current roommate (outside app)">Current roommate (outside app)</option>
            </select>
            <label className="mt-3 block text-xs font-bold uppercase text-slate-500">Reason</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {COMPLAINT_REASONS.map((r) => (
                <button key={r} onClick={() => setComplaintForm({ ...complaintForm, reason: r })} className={`rounded-2xl border p-2.5 text-[13px] font-bold ${complaintForm.reason === r ? "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-200" : "border-slate-200 dark:border-slate-700"}`}>{r}</button>
              ))}
            </div>
            <label className="mt-3 block text-xs font-bold uppercase text-slate-500">Notes (optional)</label>
            <textarea value={complaintForm.notes} onChange={(e) => setComplaintForm({ ...complaintForm, notes: e.target.value })} rows={3} placeholder="e.g., Plays BGMI on speaker till 2 AM during my NEET revision…" className="mt-1 w-full rounded-2xl border border-slate-200 bg-transparent p-3 text-sm dark:border-slate-700" />
            <button
              disabled={!complaintForm.partner}
              onClick={() => {
                const now = Date.now();
                setComplaints((p) => [...p, { id: uid(), partnerName: complaintForm.partner, reason: complaintForm.reason, notes: complaintForm.notes, filedAt: now, deadline: now + 120 * 24 * 60 * 60 * 1000 }]);
                setShowComplaint(false);
                setPriorityMode(true);
                setTab("agreement");
              }}
              className="mt-4 w-full rounded-2xl bg-rose-600 py-3 text-sm font-extrabold text-white disabled:opacity-40"
            >Submit & activate 120-day tracker</button>
            <p className="mt-2 text-center text-xs text-slate-500">Fair for both partners • No instant eviction • Priority rematch unlocked</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- interview ---------- */
function InterviewFlow({ step, setStep, answers, setAnswers, onDone }: { step: number; setStep: (n: number) => void; answers: UserAnswers; setAnswers: (a: UserAnswers) => void; onDone: () => void }) {
  const def = STEPS[step];
  const progress = ((step + 1) / STEPS.length) * 100;

  function canNext(): boolean {
    if (def.type === "basic") return answers.name.trim().length >= 2 && answers.goalTag !== "";
    if (def.type === "multi") return answers.hobbies.length > 0;
    if (def.type === "slider") return answers.substance !== "" && answers.guests !== "" && answers.alarms !== "";
    if (def.field) return (answers[def.field] as string) !== "";
    return true;
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-5 text-white sm:p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-white/80">{def.kicker}</p>
        <h2 className="mt-1 text-xl font-black sm:text-2xl">{def.title}</h2>
        <p className="mt-1 text-sm text-white/85">{def.scenario}</p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-white transition-all" style={{ width: `${progress}%` }} /></div>
        <p className="mt-1 text-right text-xs font-bold">{step + 1} / {STEPS.length}</p>
      </div>
      <div className="p-5 sm:p-6">
        {def.type === "basic" && (
          <div className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-bold">Your name<input value={answers.name} onChange={(e) => setAnswers({ ...answers, name: e.target.value })} placeholder="e.g., Aarav Gupta" className="mt-1 w-full rounded-2xl border border-slate-200 bg-transparent p-3 text-sm outline-none focus:border-indigo-400 dark:border-slate-700" /></label>
              <label className="text-sm font-bold">Age<input value={answers.age} onChange={(e) => setAnswers({ ...answers, age: e.target.value })} placeholder="18" className="mt-1 w-full rounded-2xl border border-slate-200 bg-transparent p-3 text-sm outline-none focus:border-indigo-400 dark:border-slate-700" /></label>
            </div>
            <label className="text-sm font-bold">College / Coaching<input value={answers.college} onChange={(e) => setAnswers({ ...answers, college: e.target.value })} placeholder="e.g., Hindu College / Allen Kota" className="mt-1 w-full rounded-2xl border border-slate-200 bg-transparent p-3 text-sm outline-none focus:border-indigo-400 dark:border-slate-700" /></label>
            <div>
              <p className="text-sm font-bold">Study goal</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {["JEE", "NEET", "UPSC", "Engineering", "Commerce", "Design", "Psychology"].map((g) => (
                  <button key={g} onClick={() => setAnswers({ ...answers, goalTag: g })} className={`rounded-full px-4 py-2 text-sm font-bold ${answers.goalTag === g ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-slate-800"}`}>{g}</button>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-bold">Home state<input value={answers.homeState} onChange={(e) => setAnswers({ ...answers, homeState: e.target.value })} placeholder="e.g., Rajasthan" className="mt-1 w-full rounded-2xl border border-slate-200 bg-transparent p-3 text-sm outline-none focus:border-indigo-400 dark:border-slate-700" /></label>
              <label className="text-sm font-bold">Language<input value={answers.language} onChange={(e) => setAnswers({ ...answers, language: e.target.value })} placeholder="e.g., Hindi" className="mt-1 w-full rounded-2xl border border-slate-200 bg-transparent p-3 text-sm outline-none focus:border-indigo-400 dark:border-slate-700" /></label>
            </div>
          </div>
        )}

        {def.type === "single" && def.field && (
          <div className="grid gap-2">
            {(OPTION_MAP[def.field] || []).map((o) => {
              const active = (answers[def.field!] as string) === o.value;
              return (
                <button key={o.value} onClick={() => { setAnswers({ ...answers, [def.field!]: o.value }); setTimeout(() => setStep(Math.min(step + 1, STEPS.length - 1)), 250); }} className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${active ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950" : "border-slate-200 hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"}`}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-xl dark:bg-slate-800">{o.emoji}</span>
                  <span className="flex-1"><span className="block text-sm font-extrabold">{o.label}</span><span className="block text-xs text-slate-500">{o.desc}</span></span>
                  {active && <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-600 text-white"><Check className="h-4 w-4" /></span>}
                </button>
              );
            })}
          </div>
        )}

        {def.type === "multi" && (
          <div>
            <div className="flex flex-wrap gap-2">
              {HOBBY_OPTIONS.map((h) => {
                const on = answers.hobbies.includes(h);
                return <button key={h} onClick={() => setAnswers({ ...answers, hobbies: on ? answers.hobbies.filter((x) => x !== h) : [...answers.hobbies, h].slice(0, 5) })} className={`rounded-full px-4 py-2 text-sm font-bold transition ${on ? "bg-indigo-600 text-white shadow" : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800"}`}>{on ? "✓ " : ""}{h}</button>;
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500">{answers.hobbies.length}/5 selected {answers.hobbies.length >= 5 && "— max reached, deselect to change"}</p>
          </div>
        )}

        {def.type === "slider" && (
          <div className="space-y-5">
            <div>
              <p className="flex items-center gap-2 text-sm font-extrabold"><Wallet className="h-4 w-4 text-indigo-600" /> PG budget: ₹{answers.budget.toLocaleString("en-IN")}/month</p>
              <input type="range" min={5000} max={20000} step={500} value={answers.budget} onChange={(e) => setAnswers({ ...answers, budget: parseInt(e.target.value, 10) })} className="mt-2 w-full accent-indigo-600" />
              <div className="flex justify-between text-xs text-slate-500"><span>₹5k (hostel)</span><span>₹12k (avg PG)</span><span>₹20k (flat)</span></div>
            </div>
            <div>
              <p className="text-sm font-extrabold">🚭 Smoking / drinking truth?</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {[["clean", "Clean", "No smoke/drink"], ["occasional-party", "Occasional", "Party only"], ["regular", "Regular", "Daily habit"]].map(([v, l, d]) => (
                  <button key={v} onClick={() => setAnswers({ ...answers, substance: v })} className={`rounded-2xl border p-3 text-left ${answers.substance === v ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950" : "border-slate-200 dark:border-slate-700"}`}><span className="block text-sm font-extrabold">{l}</span><span className="text-xs text-slate-500">{d}</span></button>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-sm font-extrabold">📞 Guests rule (confirm)</p>
                <div className="mt-2 space-y-2">
                  {[["no-guests-headphones", "No guests"], ["occasional-ok", "Occasional ok"], ["open-door", "Open-door"]].map(([v, l]) => (
                    <button key={v} onClick={() => setAnswers({ ...answers, guests: v })} className={`w-full rounded-2xl border p-2.5 text-sm font-bold ${answers.guests === v ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950" : "border-slate-200 dark:border-slate-700"}`}>{l}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-extrabold">⏰ Alarm habit</p>
                <div className="mt-2 space-y-2">
                  {[["single-no-snooze", "Single, no snooze"], ["2-3-snoozes", "2-3 snoozes"], ["heavy-sleeper", "Heavy snoozer"]].map(([v, l]) => (
                    <button key={v} onClick={() => setAnswers({ ...answers, alarms: v })} className={`w-full rounded-2xl border p-2.5 text-sm font-bold ${answers.alarms === v ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950" : "border-slate-200 dark:border-slate-700"}`}>{l}</button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-2">
          <button disabled={step === 0} onClick={() => setStep(step - 1)} className="flex items-center gap-1 rounded-full border border-slate-200 px-4 py-2.5 text-sm font-bold disabled:opacity-40 dark:border-slate-700"><ChevronLeft className="h-4 w-4" /> Back</button>
          {step < STEPS.length - 1 ? (
            <button disabled={!canNext()} onClick={() => setStep(step + 1)} className="flex items-center gap-1 rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-extrabold text-white disabled:opacity-40">Next <ChevronRight className="h-4 w-4" /></button>
          ) : (
            <button disabled={!canNext()} onClick={onDone} className="flex items-center gap-1.5 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-extrabold text-white disabled:opacity-40"><PartyPopper className="h-4 w-4" /> Compile my profile</button>
          )}
        </div>
        {!canNext() && <p className="mt-2 text-center text-xs font-semibold text-amber-600">Answer to continue — honesty = better matches 😉</p>}
      </div>
    </div>
  );
}

function MiniTimeline({ answers }: { answers: UserAnswers }) {
  const items = [
    [answers.wakeUp || "—", "Wake up", BedDouble],
    [answers.collegeHours || "—", "Classes", BookOpen],
    [answers.peakStudy || "—", "Deep study", Flame],
    [answers.sleepTime || "—", "Sleep", Moon],
  ] as const;
  return (
    <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
      <p className="text-xs font-extrabold uppercase tracking-wide text-slate-500">Visual daily schedule</p>
      <div className="mt-3 flex items-center justify-between gap-1 overflow-x-auto">
        {items.map(([v, l, Icon], i) => (
          <div key={l} className="flex min-w-0 flex-1 items-center gap-1">
            <div className="min-w-0 flex-1 rounded-2xl bg-white p-2.5 text-center shadow-sm dark:bg-slate-900">
              <Icon className="mx-auto h-4 w-4 text-indigo-600" />
              <p className="mt-1 truncate text-[12px] font-extrabold">{v}</p>
              <p className="text-[11px] text-slate-500">{l}</p>
            </div>
            {i < items.length - 1 && <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />}
          </div>
        ))}
      </div>
    </div>
  );
}

function ProfileModal({ s, user, onClose, onRequest, saved, onSave, requested }: { s: StudentProfile; user: UserAnswers; onClose: () => void; onRequest: () => void; saved: boolean; onSave: () => void; requested: boolean }) {
  const m = computeMatch(user, s);
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="mx-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
        <div className={`relative bg-gradient-to-br ${s.color} p-6 text-white`}>
          <button onClick={onClose} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-black/20 hover:bg-black/30"><X className="h-4 w-4" /></button>
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 place-items-center rounded-3xl bg-white/20 text-2xl font-black backdrop-blur">{initials(s.name)}</span>
            <div>
              <p className="flex items-center gap-1.5 text-xl font-black">{s.name}, {s.age} {s.verified ? <span className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold"><BadgeCheck className="h-3.5 w-3.5" /> Verified Student</span> : <span className="rounded-full bg-black/20 px-2 py-0.5 text-[11px] font-bold">Unverified</span>}</p>
              <p className="text-sm text-white/85">{s.college} • {s.hub}</p>
              <p className="mt-1 inline-block rounded-full bg-black/25 px-3 py-1 text-[13px] font-black">{m.score}% compatible {m.score >= 85 ? "🟢" : m.score >= 70 ? "🟡" : "🔴"}</p>
            </div>
          </div>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-5">
          <p className="rounded-2xl bg-slate-50 p-3 text-sm italic leading-relaxed dark:bg-slate-800">“{s.bio}”</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-4">
            <div className="rounded-2xl border p-2.5 text-center dark:border-slate-700"><p className="font-bold">🏠 Hometown</p><p>{s.homeState}</p></div>
            <div className="rounded-2xl border p-2.5 text-center dark:border-slate-700"><p className="font-bold">🗣 Language</p><p>{s.language}</p></div>
            <div className="rounded-2xl border p-2.5 text-center dark:border-slate-700"><p className="font-bold">💰 Budget</p><p>₹{s.budget.toLocaleString("en-IN")}</p></div>
            <div className="rounded-2xl border p-2.5 text-center dark:border-slate-700"><p className="font-bold">🎯 Goal</p><p>{s.goalTag}</p></div>
          </div>
          <p className="mt-4 text-sm font-extrabold">🕒 Daily schedule timeline</p>
          <div className="mt-2 space-y-0">
            {[
              [`${s.wakeUp} — Wake Up`, "Alarm + chai / gym"],
              [`${s.collegeHours}`, "College / coaching block"],
              [`${s.peakStudy} — Deep Study`, "Do-not-disturb"],
              [`${s.sleepTime} — Sleep`, `${LABELS[s.lighting]} • ${LABELS[s.noise].split(" /")[0]}`],
            ].map(([t, d], i) => (
              <div key={t} className="flex gap-3">
                <div className="flex flex-col items-center"><span className="grid h-7 w-7 place-items-center rounded-full bg-indigo-600 text-[12px] font-black text-white">{i + 1}</span>{i < 3 && <span className="w-0.5 flex-1 bg-indigo-100 dark:bg-indigo-950" />}</div>
                <div className="pb-4"><p className="text-sm font-bold">{t}</p><p className="text-xs text-slate-500">{d}</p></div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-sm font-extrabold">✨ Hobbies & interests</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{s.hobbies.map((h) => <span key={h} className={`rounded-full px-3 py-1 text-[13px] font-bold ${user.hobbies.includes(h) ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "bg-slate-100 dark:bg-slate-800"}`}>{user.hobbies.includes(h) ? "✓ " : ""}{h}</span>)}</div>
          <p className="mt-4 text-sm font-extrabold">🏠 All roommate-impact habits</p>
          <div className="mt-2 grid gap-2 text-[13px] sm:grid-cols-2">
            {[
              ["💡 Lighting", LABELS[s.lighting]],
              ["🔇 Noise", LABELS[s.noise]],
              ["❄️ AC", LABELS[s.ac]],
              ["🥗 Food", LABELS[s.food]],
              ["🧹 Cleanliness", LABELS[s.cleanliness]],
              ["👋 Guests", LABELS[s.guests]],
              ["⏰ Alarms", LABELS[s.alarms]],
              ["🚭 Substance", LABELS[s.substance]],
            ].map(([k, v]) => <div key={k} className="rounded-2xl bg-slate-50 p-2.5 dark:bg-slate-800"><span className="font-bold">{k}:</span> {v}</div>)}
          </div>
          {m.breakdown.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-extrabold">📊 Brutal honesty breakdown</p>
              <div className="mt-2 space-y-1.5">
                {m.breakdown.slice(0, 6).map((b) => (
                  <div key={b.label} className="flex items-center gap-2 text-[12px]">
                    <span className="w-28 shrink-0 font-bold">{b.label}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><span className={`block h-full rounded-full ${b.points / b.max > 0.7 ? "bg-emerald-500" : b.points / b.max > 0.4 ? "bg-amber-400" : "bg-rose-400"}`} style={{ width: `${(b.points / b.max) * 100}%` }} /></span>
                    <span className="w-10 text-right font-bold">{b.points}/{b.max}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">{m.vibes.map((v) => <span key={v} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200">✓ {v}</span>)}{m.frictions.map((f) => <span key={f} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">⚠ {f}</span>)}</div>
            </div>
          )}
          <div className="sticky bottom-0 mt-4 flex gap-2 bg-white pt-2 dark:bg-slate-900">
            <button onClick={onSave} className={`rounded-2xl border px-4 py-3 text-sm font-bold dark:border-slate-700 ${saved ? "border-rose-300 bg-rose-50 text-rose-600" : ""}`}><Heart className={`h-4 w-4 ${saved ? "fill-rose-500 text-rose-500" : ""}`} /></button>
            <button onClick={onRequest} disabled={requested} className="flex-1 rounded-2xl bg-indigo-600 py-3 text-sm font-extrabold text-white disabled:bg-emerald-600">{requested ? "✓ Requested — check Matches & Chat" : "Send Roommate Request"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function VerifyModal({ onClose, onDone, already }: { onClose: () => void; onDone: () => void; already: boolean }) {
  const [fileName, setFileName] = useState("");
  const [idType, setIdType] = useState("College ID card");
  const [loading, setLoading] = useState(false);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl bg-white p-6 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h3 className="flex items-center gap-2 text-lg font-black"><ShieldCheck className="h-5 w-5 text-indigo-600" /> Get Verified</h3><button onClick={onClose}><X className="h-5 w-5" /></button></div>
        {already ? (
          <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-center dark:bg-emerald-950"><BadgeCheck className="mx-auto h-10 w-10 text-emerald-600" /><p className="mt-2 font-extrabold text-emerald-700 dark:text-emerald-200">You&apos;re verified! Blue tick unlocked ✓</p><p className="text-sm text-emerald-600">Parents & roomies trust you more now.</p></div>
        ) : (
          <>
            <p className="mt-1 text-sm text-slate-500">Simulate uploading your College ID or Admission Letter. We&apos;d OCR-check it in production — here it&apos;s instant.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {["College ID card", "Admission Letter"].map((t) => (
                <button key={t} onClick={() => setIdType(t)} className={`rounded-2xl border p-3 text-sm font-bold ${idType === t ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950" : "border-slate-200 dark:border-slate-700"}`}>{t}</button>
              ))}
            </div>
            <label className="mt-3 grid cursor-pointer place-items-center rounded-3xl border-2 border-dashed border-slate-300 p-8 text-center hover:border-indigo-400 dark:border-slate-700">
              <input type="file" className="hidden" accept="image/*,.pdf" onChange={(e) => setFileName(e.target.files?.[0]?.name || "id-card.jpg")} />
              <div><p className="text-3xl">🪪</p><p className="mt-1 text-sm font-bold">{fileName || `Tap to upload ${idType}`}</p><p className="text-xs text-slate-500">JPG / PNG / PDF • Demo only, nothing leaves browser</p></div>
            </label>
            <button
              disabled={!fileName || loading}
              onClick={() => { setLoading(true); setTimeout(onDone, 1500); }}
              className="mt-4 w-full rounded-2xl bg-indigo-600 py-3 text-sm font-extrabold text-white disabled:opacity-40"
            >{loading ? "Verifying with Team OG APEX… ✓✓" : "Verify me → Earn blue tick"}</button>
          </>
        )}
      </div>
    </div>
  );
}

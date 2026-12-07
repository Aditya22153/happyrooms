import { LABELS, type StudentProfile } from "@/data/students";

export interface UserAnswers {
  name: string;
  age: string;
  college: string;
  goalTag: string;
  homeState: string;
  language: string;
  wakeUp: string;
  collegeHours: string;
  peakStudy: string;
  sleepTime: string;
  lighting: string;
  noise: string;
  hobbies: string[];
  ac: string;
  food: string;
  cleanliness: string;
  guests: string;
  alarms: string;
  substance: string;
  budget: number;
}

export const DEFAULT_ANSWERS: UserAnswers = {
  name: "",
  age: "",
  college: "",
  goalTag: "",
  homeState: "",
  language: "",
  wakeUp: "",
  collegeHours: "",
  peakStudy: "",
  sleepTime: "",
  lighting: "",
  noise: "",
  hobbies: [],
  ac: "",
  food: "",
  cleanliness: "",
  guests: "",
  alarms: "",
  substance: "",
  budget: 12000,
};

function sleepToMinutes(t: string): number {
  // handles "10:30 PM", "1:00 AM", "2 AM" etc
  try {
    const m = t.match(/(\d+)(?::(\d+))?\s*(AM|PM)/i);
    if (!m) return 23 * 60;
    let h = parseInt(m[1], 10);
    const min = m[2] ? parseInt(m[2], 10) : 0;
    const ap = m[3].toUpperCase();
    if (ap === "PM" && h !== 12) h += 12;
    if (ap === "AM" && h === 12) h = 0;
    return h * 60 + min;
  } catch {
    return 23 * 60;
  }
}

function wakeToMinutes(t: string): number {
  try {
    const m = t.match(/(\d+)(?::(\d+))?\s*(AM|PM)/i);
    if (!m) return 6 * 60 + 30;
    let h = parseInt(m[1], 10);
    const min = m[2] ? parseInt(m[2], 10) : 0;
    const ap = m[3].toUpperCase();
    if (ap === "PM" && h !== 12) h += 12;
    if (ap === "AM" && h === 12) h = 0;
    return h * 60 + min;
  } catch {
    return 6 * 60 + 30;
  }
}

export interface MatchResult {
  score: number;
  vibes: string[];
  frictions: string[];
  breakdown: { label: string; points: number; max: number; detail: string }[];
}

export function computeMatch(user: UserAnswers, s: StudentProfile): MatchResult {
  const vibes: string[] = [];
  const frictions: string[] = [];
  const breakdown: MatchResult["breakdown"] = [];
  let total = 0;
  let maxTotal = 0;

  const hasProfile = user.sleepTime !== "" && user.wakeUp !== "";

  function add(label: string, points: number, max: number, detail: string, vibe?: string, friction?: string) {
    total += points;
    maxTotal += max;
    breakdown.push({ label, points, max, detail });
    if (vibe) vibes.push(vibe);
    if (friction) frictions.push(friction);
  }

  // Sleep (15)
  if (user.sleepTime && s.sleepTime) {
    const diff = Math.abs(sleepToMinutes(user.sleepTime) - sleepToMinutes(s.sleepTime));
    // handle wrap around midnight (e.g., 1 AM vs 11 PM = 120)
    const circ = Math.min(diff, 1440 - diff);
    let pts = 15;
    if (circ <= 30) pts = 15;
    else if (circ <= 60) pts = 12;
    else if (circ <= 120) pts = 8;
    else if (circ <= 180) pts = 4;
    else pts = 1;
    if (circ <= 60) add("Sleep schedule", pts, 15, `You: ${user.sleepTime} • ${s.name.split(" ")[0]}: ${s.sleepTime}`, `Both ~${s.sleepTime} sleepers`);
    else add("Sleep schedule", pts, 15, `You: ${user.sleepTime} • ${s.name.split(" ")[0]}: ${s.sleepTime}`, undefined, `Sleep clash: you ${user.sleepTime} vs ${s.sleepTime}`);
  }

  // Wake (8)
  if (user.wakeUp && s.wakeUp) {
    const diff = Math.abs(wakeToMinutes(user.wakeUp) - wakeToMinutes(s.wakeUp));
    let pts = diff <= 30 ? 8 : diff <= 60 ? 6 : diff <= 120 ? 3 : 1;
    if (diff <= 60) add("Wake-up", pts, 8, `${user.wakeUp} vs ${s.wakeUp}`, `Both early risers ~${s.wakeUp}`);
    else add("Wake-up", pts, 8, `${user.wakeUp} vs ${s.wakeUp}`, undefined, `Wake-up gap: ${user.wakeUp} vs ${s.wakeUp}`);
  }

  // Lighting (14)
  if (user.lighting && s.lighting) {
    if (user.lighting === s.lighting) add("11:30 PM Lighting", 14, 14, `Both: ${LABELS[s.lighting]}`, `Both prefer ${LABELS[s.lighting].toLowerCase()}`);
    else if ((user.lighting === "pitch-dark" && s.lighting === "desk-lamp") || (user.lighting === "desk-lamp" && s.lighting === "pitch-dark"))
      add("11:30 PM Lighting", 9, 14, `You: ${LABELS[user.lighting]} • ${LABELS[s.lighting]}`, `Lighting adjustable (lamp vs dark)`, undefined);
    else add("11:30 PM Lighting", 3, 14, `You: ${LABELS[user.lighting]} • ${LABELS[s.lighting]}`, undefined, `Prefers ${LABELS[s.lighting].toLowerCase()} while you prefer ${LABELS[user.lighting].toLowerCase()}`);
  }

  // Noise (12)
  if (user.noise && s.noise) {
    if (user.noise === s.noise) add("Study noise", 12, 12, `Both: ${LABELS[s.noise]}`, user.noise === "pin-drop" ? "Both need pin-drop silence" : user.noise === "lofi-headphones" ? "Both lo-fi + headphones" : "Both love group study");
    else if (user.noise === "pin-drop" || s.noise === "group-discussion") add("Study noise", 3, 12, `${LABELS[user.lighting] ? "" : ""}You: ${LABELS[user.noise]} • ${LABELS[s.noise]}`, undefined, `Noise mismatch: ${LABELS[s.noise]} vs your ${LABELS[user.noise]}`);
    else add("Study noise", 7, 12, `You: ${LABELS[user.noise]} • ${LABELS[s.noise]}`, undefined, `Slight noise gap`);
  }

  // Peak study overlap (7)
  if (user.peakStudy && s.peakStudy) {
    if (user.peakStudy === s.peakStudy) add("Peak study hours", 7, 7, `Both: ${s.peakStudy}`, `Same deep-study slot (${s.peakStudy.split(" ")[0]} ${s.peakStudy.includes("Morning") ? "mornings" : s.peakStudy.includes("Late") ? "nights" : "evenings"})`);
    else {
      const bothNight = user.peakStudy.includes("Late") && s.peakStudy.includes("Late");
      const bothMorning = user.peakStudy.includes("Morning") && s.peakStudy.includes("Morning");
      if (bothNight || bothMorning) add("Peak study hours", 5, 7, `${user.peakStudy} vs ${s.peakStudy}`, `Overlapping study rhythm`);
      else add("Peak study hours", 2, 7, `${user.peakStudy} vs ${s.peakStudy}`, undefined, `Different peak hours`);
    }
  }

  // Cleanliness (10)
  if (user.cleanliness && s.cleanliness) {
    if (user.cleanliness === s.cleanliness) add("Cleanliness", 10, 10, `Both: ${LABELS[s.cleanliness]}`, user.cleanliness === "spotless-daily" ? "Both spotless freaks" : user.cleanliness === "tidy-weekends" ? "Both weekend cleaners" : "Both organized chaos");
    else if ((user.cleanliness === "spotless-daily" && s.cleanliness === "organized-chaos") || (user.cleanliness === "organized-chaos" && s.cleanliness === "spotless-daily"))
      add("Cleanliness", 2, 10, `You: ${LABELS[user.cleanliness]} • ${LABELS[s.cleanliness]}`, undefined, `Cleanliness clash: ${LABELS[s.cleanliness]} vs your ${LABELS[user.cleanliness]}`);
    else add("Cleanliness", 6, 10, `You: ${LABELS[user.cleanliness]} • ${LABELS[s.cleanliness]}`, undefined, `Slight tidiness gap`);
  }

  // AC (10)
  if (user.ac && s.ac) {
    if (user.ac === s.ac) add("AC & bill", 10, 10, `Both: ${LABELS[s.ac]}`, s.ac === "18C-split" ? "Both 18°C gang (split bill)" : s.ac === "24C-timer" ? "Both 24°C + timer savers" : "Both fan/cooler savers");
    else if ((user.ac === "18C-split" && s.ac === "fan-cooler") || (user.ac === "fan-cooler" && s.ac === "18C-split"))
      add("AC & bill", 2, 10, `You: ${LABELS[user.ac]} • ${LABELS[s.ac]}`, undefined, `Prefers ${LABELS[s.ac].split(" ")[0]} ${s.ac === "18C-split" ? "18°C AC" : "fan"} while you prefer ${s.ac === "18C-split" ? "fan" : "AC"}`);
    else add("AC & bill", 6, 10, `You: ${LABELS[user.ac]} • ${LABELS[s.ac]}`, undefined, `AC habit gap`);
  }

  // Food (8)
  if (user.food && s.food) {
    if (user.food === s.food) add("Food", 8, 8, `Both: ${LABELS[s.food]}`, s.food === "strict-veg" ? "Both strict veg" : "Food habits aligned");
    else if (user.food === "strict-veg" && s.food !== "strict-veg") add("Food", 2, 8, `You: Strict Veg • ${LABELS[s.food]}`, undefined, `Non-veg in room may bother you`);
    else add("Food", 5, 8, `You: ${LABELS[user.food]} • ${LABELS[s.food]}`, undefined, `Food preference gap`);
  }

  // Guests (7)
  if (user.guests && s.guests) {
    if (user.guests === s.guests) add("Guests & calls", 7, 7, `Both: ${LABELS[s.guests]}`, s.guests === "open-door" ? "Both open-door chill" : s.guests === "occasional-ok" ? "Both ok with occasional friends" : "Both no-guest policy");
    else if ((user.guests === "no-guests-headphones" && s.guests === "open-door") || (user.guests === "open-door" && s.guests === "no-guests-headphones"))
      add("Guests & calls", 2, 7, `You: ${LABELS[user.guests]} • ${LABELS[s.guests]}`, undefined, `Guest policy clash`);
    else add("Guests & calls", 4, 7, `You: ${LABELS[user.guests]} • ${LABELS[s.guests]}`, undefined, `Guest vibe differs`);
  }

  // Substance / smoking (hard)
  if (user.substance && s.substance) {
    if (user.substance === s.substance) add("Lifestyle", 5, 5, `Both: ${LABELS[s.substance]}`, s.substance === "clean" ? "Both clean (no smoke/drink)" : "Same party vibe");
    else if (user.substance === "clean" && s.substance !== "clean") add("Lifestyle", 1, 5, `You: Clean • ${LABELS[s.substance]}`, undefined, s.substance === "regular" ? "Smoking/drinking habit clash" : "Occasional partying vs your clean lifestyle");
    else add("Lifestyle", 3, 5, `You: ${LABELS[user.substance]} • ${LABELS[s.substance]}`, undefined, `Lifestyle gap`);
  }

  // Hobbies (5)
  if (user.hobbies.length && s.hobbies.length) {
    const overlap = user.hobbies.filter((h) => s.hobbies.includes(h));
    if (overlap.length >= 2) add("Hobbies", 5, 5, `Shared: ${overlap.slice(0, 3).join(", ")}`, `Both ${overlap.slice(0, 2).join(" & ")} fans`);
    else if (overlap.length === 1) add("Hobbies", 3, 5, `Shared: ${overlap[0]}`, `Both love ${overlap[0]}`);
    else add("Hobbies", 1, 5, `You: ${user.hobbies.slice(0, 3).join(", ")} • ${s.hobbies.slice(0, 3).join(", ")}`, undefined, `No common hobbies yet`);
  }

  // Budget (6)
  if (user.budget && s.budget) {
    const diff = Math.abs(user.budget - s.budget);
    let pts = diff <= 1000 ? 6 : diff <= 2500 ? 5 : diff <= 4000 ? 3 : 1;
    if (diff <= 2500) add("Budget", pts, 6, `You ₹${user.budget.toLocaleString("en-IN")} • ${s.budget.toLocaleString("en-IN")}`, `Budget aligned ~₹${s.budget.toLocaleString("en-IN")}`);
    else add("Budget", pts, 6, `You ₹${user.budget.toLocaleString("en-IN")} • ₹${s.budget.toLocaleString("en-IN")}`, undefined, `₹${diff.toLocaleString("en-IN")} budget gap`);
  }

  // Goal (5)
  if (user.goalTag && s.goalTag) {
    if (user.goalTag === s.goalTag) add("Study goal", 5, 5, `Both: ${s.goalTag}`, `Same goal: ${s.goalTag}`);
    else {
      const stem = ["JEE", "NEET", "Engineering"].includes(user.goalTag) && ["JEE", "NEET", "Engineering"].includes(s.goalTag);
      if (stem) add("Study goal", 3, 5, `${user.goalTag} vs ${s.goalTag}`, `Both STEM grinders`);
      else add("Study goal", 2, 5, `${user.goalTag} vs ${s.goalTag}`, undefined, `Different goals: ${s.goalTag} vs ${user.goalTag}`);
    }
  }

  // Alarms (3)
  if (user.alarms && s.alarms) {
    if (user.alarms === s.alarms) add("Alarms", 3, 3, `Both: ${LABELS[s.alarms]}`, undefined);
    else if (user.alarms === "single-no-snooze" && s.alarms === "heavy-sleeper") add("Alarms", 0, 3, `You: single alarm • Heavy snoozer`, undefined, `Heavy snoozer — 5+ alarms!`);
    else add("Alarms", 1, 3, `Alarm habits differ`, undefined, `Alarm habits differ`);
  }

  if (maxTotal === 0) {
    return { score: 50, vibes: [], frictions: [], breakdown: [] };
  }

  let score = Math.round((total / maxTotal) * 100);
  // small deterministic jitter by id to avoid ties, only if hasProfile
  if (hasProfile) {
    const hash = s.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    score = Math.max(38, Math.min(97, score + ((hash % 5) - 2)));
  } else {
    // no profile: pseudo score for preview based on popularity
    const hash = s.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    score = 72 + (hash % 20);
  }

  // cap vibes/frictions
  return {
    score,
    vibes: vibes.slice(0, 4),
    frictions: frictions.slice(0, 2),
    breakdown,
  };
}

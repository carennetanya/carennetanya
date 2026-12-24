/** The skills shown on the laptop screen. Edit these to your own. */
export type SkillLevel = "EXPERT" | "ADVANCED" | "GROWING";
export const SKILL_CARDS: { cls: "lime" | "" | "blue"; eyebrow: string; title: string; rows: [string, SkillLevel][] }[] = [
  { cls: "lime", eyebrow: "01 · Data & insight", title: "Data analysis", rows: [["Spreadsheets & SQL", "EXPERT"], ["Dashboards", "ADVANCED"], ["Research", "ADVANCED"]] },
  { cls: "", eyebrow: "02 · Visual", title: "Design", rows: [["Posters & branding", "EXPERT"], ["Web & UI", "ADVANCED"], ["Motion", "GROWING"]] },
  { cls: "blue", eyebrow: "03 · Workflow", title: "AI tools", rows: [["Prompting", "ADVANCED"], ["Vibe coding", "ADVANCED"], ["Automation", "GROWING"]] },
];
export const LEVEL: Record<SkillLevel, number> = { EXPERT: 0.95, ADVANCED: 0.75, GROWING: 0.45 };

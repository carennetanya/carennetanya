/**
 * "Proof" shown when a card on the Work & Competition page is tapped.
 * Photos live in /public/proof and are named  <slug>-1, <slug>-2 ...  (.jpg .jpeg .png or .webp).
 * Drop a file in with the right name and it appears; a slot with no file is simply hidden.
 * Edit the captions below freely.
 */
export type Proof = { title: string; meta: string; slots: number; captions: string[]; note?: string };

export const PROOF: Record<string, Proof> = {
  oeidjaja: {
    title: "Company Profile Web Development",
    meta: "PT Oeidjaja Sukses Abadi (Logistics) · Jan 2025 – Feb 2025",
    slots: 2,
    captions: ["The company profile website I built for PT Oeidjaja Sukses Abadi, a transport and logistics service company. This is the landing page, with the hero, the navigation and the call to action."],
  },
  sarana: {
    title: "Company Profile Web Development",
    meta: "CV Sarana Mitra Manunggal (Construction) · Jun 2025 – Jul 2025",
    slots: 4,
    captions: ["The company profile website for CV Sarana Mitra Manunggal, an industrial machinery manufacturer. The address, email and phone number are blurred for privacy."],
  },
  kuku: {
    title: "Kuku Crochet",
    meta: "Founder & Artisan · 2018 – Present",
    slots: 4,
    captions: [
      "Back in high school, Kuku Crochet was featured in Jawa Pos in August 2023. What started as a small handmade hobby suddenly had a real audience, and it was the moment I realised this could be a proper business and not just a side project.",
      "Our first open booth, in 2023. Talking to customers face to face, explaining every piece and watching people pick out their favourites taught me more about product and pricing than any plan on paper.",
      "Open booth number two, in 2025. By now the products, the display and the way I handle stock and customers were all a lot more polished than the first time.",
      "Open booth number three, in 2026. Three booths across three years, each one bigger and better prepared than the last.",
    ],
  },
  teep: {
    title: "Research Intern / TEEP Researcher",
    meta: "Yuan Ze University, Taiwan · September 2026 – November 2026",
    slots: 4,
    captions: [
      "Research at Yuan Ze University, Taiwan, as part of the TEEP programme.",
      "The research question: how do data mining approaches compare with reinforcement learning models for warehouse slotting optimization?",
      "Benchmarking the different approaches against each other.",
      "Life and work around the lab in Taiwan.",
    ],
  },
  bizignition: {
    title: "Business Ignition Season 5",
    meta: "Finalist · February 22, 2025 · Universitas Katolik Widya Mandala Surabaya (LPPM)",
    slots: 2,
    captions: ["Finalist certificate and moments from the finals."],
  },
  moody: {
    title: "Moody Study",
    meta: "1st Place Winner · April 2026",
    slots: 2,
    captions: ["Certificate and trophy for 1st place.", "Our cross-platform solution (Vue/Vite and Flutter) with AI-automated study summaries."],
  },
  wcc: {
    title: "National Web Creation Competition (WCC 2026)",
    meta: "2nd Place Winner · June 2026",
    slots: 2,
    captions: ["Certificate for 2nd place.", "Moments from the competition."],
  },
  bytesfest: {
    title: "SDGs Creative Web Competition BYTESFEST 2026",
    meta: "2nd Place Winner · July 2026",
    slots: 2,
    captions: ["Certificate for 2nd place.", "Moments from the competition."],
  },
  codelab: {
    title: "Machine Learning Summer Camp 2026",
    meta: "Best Group · CODELAB INDONESIA · July 1 – 30, 2026",
    slots: 2,
    captions: ["Best Group certificate.", "Moments from the summer camp."],
  },
};

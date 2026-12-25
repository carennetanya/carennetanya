"use client";

import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { ME } from "@/lib/me";
import { SKILL_CARDS } from "@/lib/skills";
import { PROOF } from "@/lib/proof";
import type { SectionKey } from "@/lib/types";

export type WorkSub = "folders" | "wins" | "projects" | "campus" | "certs";

/** Fades a panel in/out while keeping it out of the layout when closed. */
function usePanel(active: boolean) {
  const [open, setOpen] = useState(false);
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (active) {
      setOpen(true);
      if (ref.current) ref.current.scrollTop = 0;
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShow(true)));
      return () => cancelAnimationFrame(id);
    }
    setShow(false);
    const t = setTimeout(() => setOpen(false), 580);
    return () => clearTimeout(t);
  }, [active]);
  return { ref, className: "panel" + (open ? " open" : "") + (show ? " show" : "") };
}

/* ---------------- About ---------------- */
function Stars() {
  const pts: [number, number, number][] = [[4, 8, 5], [92, 6, 6], [47, 3, 3.5], [96, 52, 4.5], [3, 62, 4], [60, 88, 4], [35, 92, 3]];
  return <>{pts.map(([x, y, z], i) => <i key={i} className="star" style={{ left: x + "%", top: y + "%", fontSize: z + "cqw" }}>✦</i>)}</>;
}

function About({ active }: { active: boolean }) {
  const p = usePanel(active);
  const [back, setBack] = useState(false);
  useEffect(() => { if (!active) setBack(false); }, [active]);
  const flip = () => setBack((v) => !v);
  return (
    <section ref={p.ref} className={p.className} id="p-about" aria-label="About">
      <div className="wrap"><div className="idstage">
        <button className={"idflip" + (back ? " back" : "")} onClick={flip} aria-label={back ? "Flip the card to the front" : "Flip the card to the back"}>
          <div className="idin">
            {/* ---------- front ---------- */}
            <div className="side front">
              <Stars />
              <div className="wm" aria-hidden="true">CAREN</div>
              <div className="photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ME.photo} alt="" />
              </div>
              <div className="tagpx">build + code</div>
              <div className="head">
                <b>STUDENT ID</b><i>PASS</i>
                <span>think<br />build<br />create.</span>
                <em>#NCH26</em>
              </div>
              <svg className="stamp" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="46" fill="none" stroke="#3c4ea8" strokeWidth="3" />
                <circle cx="50" cy="50" r="32" fill="none" stroke="#3c4ea8" strokeWidth="1.5" />
                <defs><path id="stc" d="M50 50 m-39 0 a39 39 0 1 1 78 0 a39 39 0 1 1 -78 0" /></defs>
                <text fontSize="10.5" fontWeight="700" fill="#3c4ea8" letterSpacing="1.4"><textPath href="#stc">MADE IN SURABAYA · APPROVED ·</textPath></text>
                <text x="50" y="56" textAnchor="middle" fontSize="18" fontWeight="700" fill="#3c4ea8">✓</text>
              </svg>
              <div className="col">
              <div className="grid">
                <div className="c c1"><small>name</small><b>{ME.name}</b></div>
                <div className="c c2"><small>university &amp; year</small><b>{ME.role} · Widya Mandala Surabaya Catholic University (UKWMS)</b></div>
                <div className="c c3"><small>based in</small><b>{ME.city}</b><small className="em">email</small><span>{ME.email}</span></div>
                <div className="c c4"><small>focus</small><b>{ME.focus}</b></div>
              </div>
              </div>
              <div className="bars2" aria-hidden="true" />
            </div>
            {/* ---------- back ---------- */}
            <div className="side backs">
              <Stars />
              <div className="wm" aria-hidden="true">CAREN</div>
              <div className="bk">
                <small>(a little about me)</small>
                <h3>Hi, I&rsquo;m Caren!</h3>
                <p>{ME.bio.replace(/^Hi, I'm Caren! ?/, "")}</p>
                <div className="chips"><span>software</span><span>web</span><span>hardware / IoT</span><span>machine learning</span></div>
              </div>
            </div>
          </div>
        </button>
        <div className="fliphint">Tap the card to flip it</div>
      </div></div>
    </section>
  );
}

/* ---------------- Skills ---------------- */
const WORDS: [string, number, number][] = [["DATA", 1, 1], ["DESIGN", 3, 0], ["TOOLS", 6, 3]];
const CARDS = SKILL_CARDS;
const TAB_NAMES = ["Data", "Design", "AI tools"];

function Skills({ active }: { active: boolean }) {
  const p = usePanel(active);
  const [i, setI] = useState(0);
  const grid = useMemo(() => {
    const g: string[][] = Array.from({ length: 9 }, () => Array(9).fill(""));
    WORDS.forEach(([w, r, c]) => [...w].forEach((ch, k) => (g[r][c + k] = ch)));
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const letters = "ABCDEFGHIKLMNOPRSTUVWY";
    return g.map((row) => row.map((ch) => ch || letters[Math.floor(rnd() * letters.length)]));
  }, []);
  const [w, wr, wc] = WORDS[i];
  return (
    <section ref={p.ref} className={p.className} id="p-skills" aria-label="Skills">
      <div className="wrap"><div className="sk">
        <div>
          <div className="eyebrow">Skills</div>
          <h2>Things I<br />do well</h2>
          <div className="ws" aria-hidden="true">
            {grid.map((row, r) => row.map((ch, c) => (
              <span key={r + "-" + c} className={r === wr && c >= wc && c < wc + w.length ? "on" : ""}>{ch}</span>
            )))}
          </div>
        </div>
        <div>
          <div className="cards">
            {CARDS.map((card, n) => (
              <article key={n} className={"card " + card.cls} data-pos={(n - i + 3) % 3} onClick={() => setI(n)}>
                <div className="eyebrow">{card.eyebrow}</div>
                <h3>{card.title}</h3>
                <ul>{card.rows.map(([a, b]) => <li key={a}>{a}<b>{b}</b></li>)}</ul>
              </article>
            ))}
          </div>
          <div className="tabs">
            {TAB_NAMES.map((t, n) => (
              <button key={t} aria-pressed={n === i} onClick={() => setI(n)}>{t}</button>
            ))}
          </div>
          </div>
      </div></div>
    </section>
  );
}

/* ---------------- Work ---------------- */
const TILE_COLORS = [["#e8c4a0", "#a8744a"], ["#c9d6e8", "#6f8fb8"], ["#f2b8b0", "#c75a52"], ["#cfe3c4", "#6aa05a"], ["#f4e2a4", "#d3a627"], ["#d9c6ea", "#8a62b3"], ["#b9e1e6", "#3f9fae"], ["#f0c9d8", "#c8628a"]];

const CAMPUS: string[][] = [
  ["August 2025", "Designova", "Master of Ceremonies (MC) and Publication & Documentation (August 23, 2025).", "designova"],
  ["September – December 2025", "Teaching Assistant (Lab Assistant)", "Taught Python programming as a lab assistant at Universitas Katolik Widya Mandala Surabaya.", "ta"],
  ["February 2026", "UNCOE", "Publication & Documentation (February 22, 2026).", "uncoe"],
  ["February 2026", "Guest Lecture on Tech Startups", "Master of Ceremonies (MC).", "startups"],
  ["April 2026", "Professional Engineer Inauguration Ceremony", "Guest Registration & Secretariat Officer.", "inaug"],
  ["April 2026", "Guest Lecture on Cyber Security", "Master of Ceremonies (MC).", "cyber"],
];

function CampusList() {
  const [newest, setNewest] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const list = newest ? [...CAMPUS].reverse() : CAMPUS;
  return (
    <>
      <div className="sortbar" role="group" aria-label="Sort">
        <button type="button" className={!newest ? "on" : ""} onClick={() => setNewest(false)}>Oldest first</button>
        <button type="button" className={newest ? "on" : ""} onClick={() => setNewest(true)}>Newest first</button>
      </div>
      <div className="writ" key={String(newest)}>
        {list.map(([e, t, b, slug], i) => <ProofCard key={t} e={e} t={t} b={b} slug={slug} i={i} onOpen={setOpen} />)}
      </div>
      {open && <ProofView id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

const WINS: { head: string; items: string[][] }[] = [
  { head: "Freelance projects", items: [
    ["Jan 2025 – Feb 2025", "Company Profile Web Development", "PT Oeidjaja Sukses Abadi (Logistics).", "oeidjaja"],
    ["Jun 2025 – Jul 2025", "Company Profile Web Development", "CV Sarana Mitra Manunggal (Construction).", "sarana"],
  ] },
  { head: "Work experience", items: [
    ["2018 – Present", "Founder & Artisan, Kuku Crochet", "Managed end-to-end business operations, including product design, pricing strategy, inventory management, and hands-on crafting of handmade crochet products.", "kuku"],
    ["February 2026 – August 2026", "Odoo Developer Intern", "Confidential (Software House). Developing and customizing Odoo E-commerce modules to integrate storefront functionality with backend sales and inventory management.", "odoo"],
    ["Self-Employed / Personal Business", "Cross-Border Logistics & Import Coordinator", "Coordinated end-to-end cross-border logistics and freight forwarding operations for goods imported from China to Indonesia.", "crossborder"],
    ["September 2026 – November 2026", "Research Intern / TEEP Researcher", "Yuan Ze University, Taiwan. Researched and benchmarked data mining approaches versus reinforcement learning models for warehouse slotting optimization.", "teep"],
  ] },
  { head: "Honors & awards", items: [
    ["February 22, 2025", "Business Ignition Season 5 | Finalist", "Held by Universitas Katolik Widya Mandala Surabaya (LPPM).", "bizignition"],
    ["April 2026", "Moody Study | 1st Place Winner", "Developed a cross-platform solution (Vue/Vite & Flutter) integrated with AI-automated study summaries.", "moody"],
    ["June 2026", "National Web Creation Competition (WCC 2026) | 2nd Place Winner", "", "wcc"],
    ["July 2026", "SDGs Creative Web Competition BYTESFEST 2026 | 2nd Place Winner", "", "bytesfest"],
    ["July 1 – 30, 2026", "Best Group, Machine Learning Summer Camp 2026", "CODELAB INDONESIA.", "codelab"],
  ] },
];

const EXTS = ["jpg", "jpeg", "png", "webp"];
function ProofFigure({ src, alt, caption, i, onZoom, onBad }: { src: string; alt: string; caption?: string; i: number; onZoom: (u: string) => void; onBad: () => void }) {
  const [k, setK] = useState(0);
  const [bad, setBad] = useState(false);
  if (bad) return null;
  const url = `/proof/${src}.${EXTS[k]}`;
  return (
    <figure style={{ ["--i" as string]: i } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} loading="lazy" onClick={() => onZoom(url)}
        onError={() => { if (k < EXTS.length - 1) setK(k + 1); else { setBad(true); onBad(); } }} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function ProofView({ id, onClose }: { id: string; onClose: () => void }) {
  const p = PROOF[id];
  const [zoom, setZoom] = useState<string | null>(null);
  const [missing, setMissing] = useState(0);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { if (zoom) setZoom(null); else onClose(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [zoom, onClose]);
  return createPortal(
    <div className="proof" role="dialog" aria-modal="true" aria-label={p.title} onClick={onClose}>
      <div className="proof-sheet" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="proof-back" onClick={onClose}>&larr; Back</button>
        <small className="proof-kick">EVIDENCE FILE</small>
        <h3>{p.title}</h3>
        <p className="proof-meta">{p.meta}</p>
        <div className="proof-grid">
          {Array.from({ length: p.slots }, (_, i) => (
            <ProofFigure key={i} i={i} src={`${id}-${i + 1}`} alt={`${p.title}, photo ${i + 1}`} caption={p.captions[i]} onZoom={setZoom} onBad={() => setMissing((m) => m + 1)} />
          ))}
        </div>
        {missing >= p.slots && <p className="proof-soon">Photos coming soon.</p>}
        {zoom && (
          // eslint-disable-next-line @next/next/no-img-element
          <div className="proof-zoom" onClick={() => setZoom(null)}><img src={zoom} alt="" /></div>
        )}
      </div>
    </div>,
    document.body,
  );
}

function ProofCard({ e, t, b, slug, i, onOpen }: { e: string; t: string; b?: string; slug?: string; i: number; onOpen: (s: string) => void }) {
  const has = !!slug && !!PROOF[slug];
  return (
    <article style={{ ["--i" as string]: i } as React.CSSProperties}
      className={has ? "has-proof" : undefined}
      {...(has ? { role: "button", tabIndex: 0, onClick: () => onOpen(slug as string), onKeyDown: (ev: React.KeyboardEvent) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onOpen(slug as string); } } } : {})}>
      <div className="eyebrow">{e}</div><h3>{t}</h3>{b && <p>{b}</p>}
      {has && <span className="proof-hint">View proof &rarr;</span>}
    </article>
  );
}

function WinsList() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      {WINS.map((g) => (
        <section key={g.head} className="wins-sec">
          <h4 className="wins-h">{g.head}</h4>
          <div className="writ">
            {g.items.map(([e, t, b, slug], i) => <ProofCard key={t + i} e={e} t={t} b={b} slug={slug} i={i} onOpen={setOpen} />)}
          </div>
        </section>
      ))}
      {open && <ProofView id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** One page of work: a kraft envelope to spin and open, then the content it holds. */
function WorkPage({ on, mounted, num, cfg, back, children }: {
  on: boolean; mounted: boolean; num: string; cfg: { kicker: string; title: string; sub: string; colors: [string, string, string] };
  back: React.ReactNode; children: React.ReactNode;
}) {
  const [flip, setFlip] = useState(false);
  useEffect(() => { if (!mounted) setFlip(false); }, [mounted]);
  return (
    <div className={"sub" + (on ? " on" : "")}>
      {back}
      <p className="num">{num}</p>
      <div className="workstack">
      {mounted && (
        <div className={"kraft" + (flip ? " open" : "")}>
          <div className="kr-tab" aria-hidden="true"><b>{cfg.title}</b></div>
          <div className="kr-in">
            {children}
          </div>
          <div className="kr-cover" role="button" tabIndex={flip ? -1 : 0} aria-label={"Open " + cfg.title} onClick={() => setFlip(true)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setFlip(true); }}>
            <i className="kr-clip" aria-hidden="true" />
            <div className="kr-label"><small>PORTFOLIO · 2026</small><b>CAREN</b><span>{cfg.title} · {cfg.sub}</span></div>
            <div className="kr-strip"><b>TAP TO OPEN</b><span>Come on in, take a look around</span></div>
            <i className="kr-pin" aria-hidden="true" />
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

function Work({ active, sub, setSub }: { active: boolean; sub: WorkSub; setSub: (s: WorkSub) => void }) {
  const p = usePanel(active);
  const back = <button className="back" onClick={() => setSub("folders")}>&larr; Back to folders</button>;
  return (
    <section ref={p.ref} className={p.className} id="p-work" aria-label="Selected work">
      <WorkPage on={sub === "wins"} mounted={active && sub === "wins"} num="01 / 04" back={back}
        cfg={{ kicker: "NO. 01", title: "WINS", sub: "Work & Competition", colors: ["#fbf8f0", "#c6f432", "#1f3fe0"] }}>
        <h2>Work &amp; Competition</h2>
        <WinsList />
      </WorkPage>

      <WorkPage on={sub === "projects"} mounted={active && sub === "projects"} num="02 / 04" back={back}
        cfg={{ kicker: "NO. 02", title: "PROJECTS", sub: "Everything I built", colors: ["#fbf8f0", "#ffd24a", "#14182b"] }}>
        <h2>Projects</h2>
        <div className="vids">
          {[["Project one", "Web · Next.js"], ["Project two", "IoT · ESP32 + sensors"], ["Project three", "Machine learning · Python"]].map(([t, m]) => (
            <div className="vid" key={t}><div className="scr" /><div className="t"><b>{t}</b><span className="m">{m}</span></div></div>
          ))}
        </div>
        <div className="sample">Sample entries &middot; swap in your own</div>
      </WorkPage>

      <WorkPage on={sub === "campus"} mounted={active && sub === "campus"} num="03 / 04" back={back}
        cfg={{ kicker: "NO. 03", title: "CAMPUS", sub: "Campus experiences", colors: ["#fbf8f0", "#c6f432", "#d9281f"] }}>
        <h2>Campus experiences</h2>
        <CampusList />
      </WorkPage>

      <WorkPage on={sub === "certs"} mounted={active && sub === "certs"} num="04 / 04" back={back}
        cfg={{ kicker: "NO. 04", title: "CERTS", sub: "All my certificates", colors: ["#fbf8f0", "#1f3fe0", "#ffd24a"] }}>
        <h2>Certificates</h2>
        <div className="gal"><div className="gal-in">
          {Array.from({ length: 8 }, (_, n) => {
            const c = TILE_COLORS[n % TILE_COLORS.length];
            return (
              <div key={n} style={{ background: `linear-gradient(${120 + n * 25}deg,${c[0]},${c[1]})`, display: "grid", placeItems: "center", textAlign: "center", padding: 10, fontFamily: "var(--mono)", fontSize: 11, color: "#14182b" }}>
                Certificate {n + 1}
              </div>
            );
          })}
        </div></div>
        <div className="sample">Sample tiles &middot; swap in your own certificates</div>
      </WorkPage>
    </section>
  );
}

/* ---------------- Contact ---------------- */
function Contact({ active }: { active: boolean }) {
  const p = usePanel(active);
  const [from, setFrom] = useState("");
  const [msg, setMsg] = useState("");
  const [res, setRes] = useState<{ href: string } | "empty" | null>(null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msg.trim()) return setRes("empty");
    const href = `mailto:${ME.email}?subject=${encodeURIComponent("Hello from " + (from.trim() || "your portfolio"))}&body=${encodeURIComponent(msg.trim())}`;
    setRes({ href });
  };
  return (
    <section ref={p.ref} className={p.className} id="p-contact" aria-label="Contact">
      <div className="wrap"><div className="cork">
        <div className="note n1">Email<b>say hello</b><span>{ME.email}</span></div>
        <div className="note n2">Instagram<b>follow along</b><span>{ME.instagram}</span></div>
        <div className="note n3">Location<b>currently in</b><span>{ME.city}</span></div>
        <form className="paper" onSubmit={submit} noValidate>
          <h2>Write to me</h2>
          <label htmlFor="from">Your name</label>
          <input id="from" autoComplete="name" value={from} onChange={(e) => setFrom(e.target.value)} />
          <label htmlFor="msg">Message</label>
          <textarea id="msg" value={msg} onChange={(e) => setMsg(e.target.value)} />
          <button className="send" type="submit">Send note</button>
          <div className="res" role="status">
            {res === "empty" && "Type a message first."}
            {res && res !== "empty" && (<>Draft ready. <a href={res.href}>Open it in your email app</a>, or write to {ME.email} directly.</>)}
          </div>
        </form>
        <div className="keys" aria-hidden="true" />
        <div className="sample" style={{ color: "#2b2a22" }}>Sample contact details</div>
      </div></div>
    </section>
  );
}

export default function Panels({ shown, sub, setSub }: { shown: SectionKey | null; sub: WorkSub; setSub: (s: WorkSub) => void }) {
  return (
    <>
      <About active={shown === "about"} />
      <Skills active={shown === "skills"} />
      <Work active={shown === "work"} sub={sub} setSub={setSub} />
      <Contact active={shown === "contact"} />
    </>
  );
}
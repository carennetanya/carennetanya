"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ME } from "@/lib/me";
import type { SectionKey } from "@/lib/types";

export type WorkSub = "folders" | "design" | "photo" | "video" | "write";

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
    const t = setTimeout(() => setOpen(false), 350);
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
                <div className="c c3"><small>based in</small><b>{ME.city}</b></div>
                <div className="c c4"><small>focus</small><b>{ME.focus}</b></div>
                <div className="c c5"><small>email</small><span>{ME.email}</span></div>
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
const CARDS = [
  { cls: "lime", eyebrow: "01 · Data & insight", title: "Data analysis", rows: [["Spreadsheets & SQL", "EXPERT"], ["Dashboards", "ADVANCED"], ["Research", "ADVANCED"]] },
  { cls: "", eyebrow: "02 · Visual", title: "Design", rows: [["Posters & branding", "EXPERT"], ["Web & UI", "ADVANCED"], ["Motion", "GROWING"]] },
  { cls: "blue", eyebrow: "03 · Workflow", title: "AI tools", rows: [["Prompting", "ADVANCED"], ["Vibe coding", "ADVANCED"], ["Automation", "GROWING"]] },
];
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

function Work({ active, sub, setSub }: { active: boolean; sub: WorkSub; setSub: (s: WorkSub) => void }) {
  const p = usePanel(active);
  const back = <button className="back" onClick={() => setSub("folders")}>&larr; Back to folders</button>;
  return (
    <section ref={p.ref} className={p.className} id="p-work" aria-label="Selected work">
      <div className={"sub" + (sub === "folders" ? " on" : "")}>
        <div className="wrap" style={{ paddingTop: 20 }}><div>
          <div className="eyebrow" style={{ textAlign: "center", marginBottom: 10 }}>Selected work &middot; choose a folder</div>
          <div className="folders">
            <div className="burst" aria-hidden="true" />
            <button className="fold f-video" onClick={() => setSub("video")}><span>VIDEO<i>Film &amp; motion</i></span></button>
            <button className="fold f-photo" onClick={() => setSub("photo")}><span>PHOTO<br />GRAPH<i>Photography</i></span></button>
            <button className="fold f-design" onClick={() => setSub("design")}><span>DESIGN<i>Posters &amp; branding</i></span></button>
            <button className="fold f-write" onClick={() => setSub("write")}><span>WRITING<i>Essays &amp; notes</i></span></button>
          </div>
          </div></div>
      </div>

      <div className={"sub" + (sub === "design" ? " on" : "")}>
        {back}
        <p className="num">01 / 04</p><h2>POSTERS</h2>
        <div className="posters">
          <div className="poster pa">Green<br />Apple</div>
          <div className="poster pb"><small>Happy New Year</small>Happy New Year</div>
          <div className="poster pc">Stream<br />Now</div>
        </div>
        <div className="sample">Sample artwork &middot; swap in your own images</div>
      </div>

      <div className={"sub" + (sub === "photo" ? " on" : "")}>
        {back}
        <p className="num">02 / 04</p><h2>GALLERY</h2>
        <div className="gal"><div className="gal-in">
          {Array.from({ length: 10 }, (_, n) => {
            const c = TILE_COLORS[n % TILE_COLORS.length];
            return <div key={n} className={n === 3 ? "big" : ""} style={{ background: `linear-gradient(${120 + n * 25}deg,${c[0]},${c[1]})` }} />;
          })}
        </div></div>
        <div className="sample">Sample colour tiles &middot; swap in your own photos</div>
      </div>

      <div className={"sub" + (sub === "video" ? " on" : "")}>
        {back}
        <p className="num">03 / 04</p><h2>FILMS</h2>
        <div className="vids">
          {[["Night Market", "02:14 · short film"], ["Signal Lost", "00:45 · character promo"], ["Morning Brew", "01:30 · brand film"]].map(([t, m]) => (
            <div className="vid" key={t}><div className="scr" /><div className="t"><b>{t}</b><span className="m">{m}</span></div></div>
          ))}
        </div>
        <div className="sample">Sample entries</div>
      </div>

      <div className={"sub glow" + (sub === "write" ? " on" : "")}>
        {back}
        <p className="num" style={{ color: "#e65a1f" }}>04 / 04</p>
        <h2 style={{ color: "#e65a1f" }}>WRITING</h2>
        <div className="writ">
          {[
            ["Essay · 6 min", "Notes on slow mornings", "A short piece on why the first hour of the day shapes everything after it, with a few small rituals worth stealing."],
            ["Case study · 9 min", "Rebuilding a brand in a week", "How a tiny cafe went from three logos to one system, and what I would do differently next time."],
            ["Column · 4 min", "Tools I stopped using", "A list of apps I deleted this year and the single habit that replaced each one."],
          ].map(([e, t, b]) => (
            <article key={t}><div className="eyebrow">{e}</div><h3>{t}</h3><p>{b}</p></article>
          ))}
        </div>
        <div className="sample">Sample entries</div>
      </div>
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
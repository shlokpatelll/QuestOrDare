import React, { useEffect, useRef, useState, useCallback } from "react";
import axios from "axios";
import { ArrowUpRight, Check, Menu, X, Asterisk, Circle, Triangle } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// ====== Reveal-on-scroll hook =====================================================
const useReveal = () => {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
};

// ====== Nav =======================================================================
const Nav = ({ onJoin }) => {
  const [open, setOpen] = useState(false);
  const links = [
    { label: "How it Works", id: "how" },
    { label: "Mechanics", id: "mechanics" },
    { label: "Quests", id: "quests" },
    { label: "Join", id: "join" },
  ];

  const go = (id) => {
    setOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header
      data-testid="site-nav"
      className="fixed top-0 left-0 right-0 z-50 px-5 md:px-10 py-5 flex items-center justify-between"
      style={{ backdropFilter: "blur(12px)", background: "rgba(6,4,10,0.35)" }}
    >
      <div className="flex items-center gap-2" data-testid="brand-mark">
        <Asterisk className="w-4 h-4 text-[var(--rust)]" strokeWidth={2.5} />
        <span className="font-display tracking-tight text-[15px]">questordare</span>
      </div>

      <nav className="hidden md:flex items-center gap-9 text-[13px] text-white/70">
        {links.map((l) => (
          <button
            key={l.id}
            data-testid={`nav-link-${l.id}`}
            onClick={() => go(l.id)}
            className="hover:text-white transition-colors"
          >
            {l.label}
          </button>
        ))}
      </nav>

      <div className="hidden md:flex items-center gap-2">
        <button
          data-testid="nav-cta-join"
          className="pill pill-solid"
          onClick={onJoin}
        >
          Join Waitlist
          <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>

      <button
        data-testid="mobile-menu-toggle"
        className="md:hidden w-9 h-9 grid place-items-center border border-white/15 rounded-full"
        onClick={() => setOpen(!open)}
        aria-label="menu"
      >
        {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
      </button>

      {open && (
        <div
          data-testid="mobile-menu"
          className="absolute top-full left-0 right-0 mt-2 mx-5 p-6 border border-white/10 bg-[#0a0810] rounded-2xl flex flex-col gap-4 md:hidden"
        >
          {links.map((l) => (
            <button
              key={l.id}
              data-testid={`mobile-nav-link-${l.id}`}
              onClick={() => go(l.id)}
              className="text-left text-base text-white/80"
            >
              {l.label}
            </button>
          ))}
          <button
            data-testid="mobile-nav-cta"
            className="pill pill-solid mt-2 justify-center"
            onClick={() => { setOpen(false); onJoin(); }}
          >
            Join Waitlist
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </header>
  );
};

// ====== Scroll-controlled Hero ====================================================
const Hero = ({ onJoin }) => {
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const [duration, setDuration] = useState(0);
  const [stage, setStage] = useState(0); // 0,1,2 for text states

  // Ensure iOS Safari can scrub
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    const onMeta = () => setDuration(v.duration || 0);
    const onError = () => { /* silently ignore unsupported codec on screenshot envs */ };
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("error", onError);
    // tiny play+pause to unlock the video frame buffer on some browsers
    const p = v.play();
    if (p && typeof p.then === "function") {
      p.then(() => v.pause()).catch(() => {});
    }
    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("error", onError);
    };
  }, []);

  // Scroll → currentTime
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = 0;
      const wrap = wrapRef.current;
      const v = videoRef.current;
      if (!wrap || !v) return;
      const rect = wrap.getBoundingClientRect();
      const total = wrap.offsetHeight - window.innerHeight;
      const progress = Math.min(1, Math.max(0, -rect.top / total));
      const d = v.duration || duration;
      if (d > 0 && !Number.isNaN(d) && v.readyState >= 1) {
        const target = Math.min(d - 0.05, progress * d);
        if (Math.abs((v.currentTime || 0) - target) > 0.03) {
          try {
            v.currentTime = target;
          } catch (err) {
            // Video may not be seekable yet on some browsers; ignore intentionally.
            if (process.env.NODE_ENV !== "production") {
              // eslint-disable-next-line no-console
              console.debug("hero video seek skipped:", err?.message || err);
            }
          }
        }
      }
      if (progress < 0.33) setStage(0);
      else if (progress < 0.7) setStage(1);
      else setStage(2);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    tick();
    return () => window.removeEventListener("scroll", onScroll);
  }, [duration]);

  const stages = [
    {
      eyebrow: "/ The 2-Hour Game",
      title: "One quest. Two hours. No mercy.",
      sub: "Your group chat just became a real-world game. Post proof in time — or face the dare.",
    },
    {
      eyebrow: "/ The Timer Runs",
      title: "Everyone sees the same clock.",
      sub: "When the host taps start, a synced two-hour countdown begins. The quest drops. The group moves.",
    },
    {
      eyebrow: "/ The Reckoning",
      title: "Don't post? You owe a dare.",
      sub: "Anyone who misses the buzzer gets a dare voted on by the squad. Receipts on video, naturally.",
    },
  ];

  return (
    <section
      ref={wrapRef}
      className="hero-pin relative"
      data-testid="hero-section"
    >
      <div className="hero-sticky">
        <video
          ref={videoRef}
          className="hero-video"
          muted
          playsInline
          preload="auto"
          data-testid="hero-video"
          onError={() => {}}
        >
          <source src="/media/hero.webm" type="video/webm" />
          <source src="/media/hero.mp4" type="video/mp4" />
        </video>
        <div className="hero-veil" />

        {/* Top side meta */}
        <div className="absolute top-24 md:top-28 left-5 md:left-10 right-5 md:right-10 flex items-start justify-between text-[11px] tracking-[0.22em] uppercase text-white/55 font-mono">
          <div className="flex items-center gap-2">
            <span className="marker" />
            <span>Live Build · v0.1</span>
          </div>
          <div className="hidden md:block text-right">
            <div>Session ID</div>
            <div className="text-white/80">QD-0001 · Open Beta</div>
          </div>
        </div>

        {/* Center text rotating with scroll */}
        <div className="absolute inset-0 flex flex-col justify-end pb-20 md:pb-28 px-5 md:px-10">
          <div className="max-w-[1200px]">
            <div className="eyebrow mb-4" data-testid="hero-eyebrow">
              {stages[stage].eyebrow}
            </div>
            <h1
              className="h-display text-[clamp(44px,8.4vw,140px)] max-w-[14ch]"
              data-testid="hero-title"
            >
              {stages[stage].title}
            </h1>
            <p
              className="mt-6 max-w-[52ch] text-[15px] md:text-[17px] text-white/70 leading-relaxed"
              data-testid="hero-sub"
            >
              {stages[stage].sub}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button data-testid="hero-cta-join" className="pill pill-solid" onClick={onJoin}>
                Get Early Access
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                data-testid="hero-cta-learn"
                className="pill pill-ghost"
                onClick={() => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" })}
              >
                See How It Works
              </button>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="mt-10 md:mt-14 flex items-center justify-between text-[11px] tracking-[0.22em] uppercase text-white/45 font-mono">
            <span>Scroll · The Timer Doesn't Wait</span>
            <span className="hidden md:inline">Frame {Math.round((stage / 2) * 100)}%</span>
          </div>
        </div>
      </div>
    </section>
  );
};

// ====== About / Studio block ======================================================
const Studio = () => (
  <section className="px-5 md:px-10 pt-28 md:pt-40 pb-20 md:pb-28 relative z-10" data-testid="studio-section">
    <div className="grid grid-cols-12 gap-6">
      <div className="col-span-12 md:col-span-3">
        <span className="eyebrow reveal">/ The Premise</span>
      </div>
      <div className="col-span-12 md:col-span-9">
        <h2 className="h-display text-[clamp(34px,5.2vw,76px)] reveal" data-testid="studio-title">
          A group chat that fights back. Random quests, real proof, public consequences.
        </h2>
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-white/65 text-[15px] leading-relaxed">
          <p className="reveal">
            Built for the friends who say <em className="not-italic text-white">"we should hang out more"</em> and then don't. QuestOrDare gives you a reason and a clock.
          </p>
          <p className="reveal">
            Every session is a tiny 120-minute story. The quest is random, the proof is unfaked, the dare is voted in by the people who know you best.
          </p>
          <p className="reveal">
            You don't watch QuestOrDare. You're in it — phone out, running, laughing, sweating, recording. Then you replay the recap with your group all week.
          </p>
        </div>
      </div>
    </div>
  </section>
);

// ====== Marquee (squad logos placeholder) =========================================
const Marquee = () => {
  const items = ["The Group Chat", "Friday Night", "Backyard Run", "Dorm 14B", "The Roommates", "Camp Wolf", "Sunday Crew", "Office Cult"];
  const list = [...items, ...items];
  return (
    <section className="border-y border-white/8 py-7 overflow-hidden" data-testid="marquee-section">
      <div className="marquee whitespace-nowrap text-[14px] tracking-[0.2em] uppercase text-white/55 font-mono">
        {list.map((t, i) => (
          <span key={`${t}-${i}`} className="flex items-center gap-16 shrink-0">
            <span className="flex items-center gap-3">
              <Asterisk className="w-3 h-3 text-[var(--rust)]" />
              {t}
            </span>
          </span>
        ))}
      </div>
    </section>
  );
};

// ====== Mechanics (3 strategies) ==================================================
const Mechanics = () => {
  const items = [
    {
      id: "random-quest",
      icon: <Asterisk className="w-5 h-5" />,
      title: "Random Quest",
      body: "Tap start. The app pulls a real-world side quest from the deck — silly, social, and just within reach of public failure.",
    },
    {
      id: "synced-clock",
      icon: <Circle className="w-5 h-5" />,
      title: "Synced Two-Hour Clock",
      body: "One countdown for the whole group, served from our backend so nobody can fake their stopwatch. 30-min and 5-min alerts hit everyone at once.",
    },
    {
      id: "proof-or-penalty",
      icon: <Triangle className="w-5 h-5" />,
      title: "Proof or Penalty",
      body: "Drop a short video before the buzzer or you're flagged. Flagged players get dares voted in by the rest of the squad. Plot twist optional.",
    },
  ];
  return (
    <section id="mechanics" className="px-5 md:px-10 py-20 md:py-28 relative z-10" data-testid="mechanics-section">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-14">
        <div>
          <span className="eyebrow reveal">/ Mechanics</span>
          <h2 className="h-display text-[clamp(34px,5vw,68px)] max-w-[18ch] mt-4 reveal" data-testid="mechanics-title">
            Three rules. That's the whole game.
          </h2>
        </div>
        <p className="max-w-[36ch] text-white/65 reveal">
          We kept the loop small on purpose. The fun lives in what your friends actually do inside those 120 minutes — not in the UI.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/8 border border-white/8">
        {items.map((it, i) => (
          <div
            key={it.id}
            className="bg-[#06040a] p-8 md:p-10 flex flex-col gap-6 reveal min-h-[280px]"
            data-testid={`mechanic-card-${i}`}
          >
            <div className="w-10 h-10 rounded-full border border-white/15 grid place-items-center text-[var(--rust)]">
              {it.icon}
            </div>
            <h3 className="h-display text-[28px]">{it.title}</h3>
            <p className="text-white/65 text-[15px] leading-relaxed">{it.body}</p>
            <div className="mt-auto text-[11px] tracking-[0.22em] uppercase font-mono text-white/40">
              0{i + 1} / 03
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

// ====== Quest deck (case studies repurposed) ======================================
const Quests = () => {
  const quests = [
    {
      tag: "ICEBREAKER",
      title: "Get a stranger to high-five you on camera.",
      blurb: "Easy entry point. Public, fast, and somehow always cinematic. Bonus points if they ask why.",
    },
    {
      tag: "SCAVENGER",
      title: "Find something orange. Pose with it like you own it.",
      blurb: "A classic. Construction cones count. Bell peppers count. Other people's hair does not count.",
    },
    {
      tag: "SOCIAL",
      title: "Convince a barista to spell your name wrong on purpose.",
      blurb: "Negotiation. Charisma. Light deception. The trifecta of a great Saturday.",
    },
    {
      tag: "PHYSICAL",
      title: "Sprint exactly one city block. Film the finish.",
      blurb: "We don't recommend racing strangers. We don't not recommend it either.",
    },
  ];
  return (
    <section id="quests" className="px-5 md:px-10 py-20 md:py-28 relative z-10" data-testid="quests-section">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-14">
        <div>
          <span className="eyebrow reveal">/ Sample Quests</span>
          <h2 className="h-display text-[clamp(34px,5vw,68px)] max-w-[20ch] mt-4 reveal" data-testid="quests-title">
            What the deck actually looks like.
          </h2>
        </div>
        <p className="max-w-[40ch] text-white/65 reveal">
          A peek at the launch deck. We're shipping with ~30 quests across icebreaker, scavenger, social and physical lanes. More drop with each session.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/8 border border-white/8">
        {quests.map((q, i) => (
          <article key={q.tag} className="case bg-[#06040a] p-8 md:p-10 reveal" data-testid={`quest-card-${i}`}>
            <div className="flex items-center justify-between mb-8">
              <span className="eyebrow text-[var(--rust)]">{q.tag}</span>
              <span className="font-mono text-[11px] tracking-[0.2em] text-white/40">QUEST · {String(i + 1).padStart(2, "0")}</span>
            </div>
            <h3 className="h-display text-[clamp(26px,2.8vw,40px)] max-w-[22ch]">{q.title}</h3>
            <p className="mt-6 text-white/60 text-[15px] leading-relaxed max-w-[48ch]">{q.blurb}</p>
            <div className="mt-10 flex items-center justify-between">
              <span className="text-[12px] text-white/40 font-mono">120:00 ON THE CLOCK</span>
              <ArrowUpRight className="w-5 h-5 text-white/60" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

// ====== How it works (steps) ======================================================
const How = () => {
  const steps = [
    { t: "Create a Squad", d: "Spin up a group, add a name, drop a photo, share the invite link." },
    { t: "Start the Session", d: "Host hits go. A random side quest drops to every device at once." },
    { t: "Beat the Clock", d: "Two hours to film proof you actually did the thing. Synced countdown for the whole group." },
    { t: "Vote the Dare", d: "Whoever didn't post gets a dare suggested and voted in by the rest of the group." },
  ];
  return (
    <section id="how" className="px-5 md:px-10 py-20 md:py-28 relative z-10" data-testid="how-section">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-14">
        <div>
          <span className="eyebrow reveal">/ How It Works</span>
          <h2 className="h-display text-[clamp(34px,5vw,68px)] max-w-[16ch] mt-4 reveal" data-testid="how-title">
            From group chat to game in under a minute.
          </h2>
        </div>
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-4 gap-px bg-white/8 border border-white/8">
        {steps.map((s, i) => (
          <li key={s.t} className="bg-[#06040a] p-8 md:p-10 flex flex-col gap-6 reveal min-h-[260px]" data-testid={`how-step-${i}`}>
            <span className="font-mono text-[11px] tracking-[0.22em] text-white/40">STEP 0{i + 1}</span>
            <h3 className="h-display text-[26px] leading-tight">{s.t}</h3>
            <p className="text-white/65 text-[15px] leading-relaxed">{s.d}</p>
            <div className="mt-auto h-px bg-white/10" />
          </li>
        ))}
      </ol>
    </section>
  );
};

// ====== Stats =====================================================================
const Stats = () => {
  const cells = [
    { n: "120", l: "Minutes per session", s: "min" },
    { n: "30", l: "Quests at launch", s: "+" },
    { n: "1", l: "Synced clock per squad", s: "" },
    { n: "0", l: "Late submissions allowed", s: "" },
  ];
  return (
    <section className="px-5 md:px-10 py-20 md:py-28 relative z-10" data-testid="stats-section">
      <div className="grid grid-cols-12 gap-6 mb-12">
        <div className="col-span-12 md:col-span-4">
          <span className="eyebrow reveal">/ Key Numbers</span>
        </div>
        <div className="col-span-12 md:col-span-8">
          <h2 className="h-display text-[clamp(32px,4.8vw,64px)] max-w-[22ch] reveal" data-testid="stats-title">
            Built around one tight loop. Everything else is a distraction.
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-white/8 border border-white/8">
        {cells.map((c, i) => (
          <div key={c.l} className="bg-[#06040a] p-8 md:p-10 reveal" data-testid={`stat-cell-${i}`}>
            <div className="flex items-baseline gap-1">
              <span className="num-xl">{c.n}</span>
              <span className="text-white/40 text-2xl">{c.s}</span>
            </div>
            <div className="mt-4 text-white/55 text-[14px]">{c.l}</div>
          </div>
        ))}
      </div>
    </section>
  );
};

// ====== Waitlist form =============================================================
const Waitlist = ({ formRef }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [state, setState] = useState({ loading: false, ok: false, error: "" });

  const submit = async (e) => {
    e.preventDefault();
    if (state.loading) return;
    setState({ loading: true, ok: false, error: "" });
    try {
      await axios.post(`${API}/waitlist`, {
        name: name.trim(),
        email: email.trim(),
        reason: reason.trim() || undefined,
      });
      setState({ loading: false, ok: true, error: "" });
      setName(""); setEmail(""); setReason("");
    } catch (err) {
      const msg = err?.response?.data?.detail || "Something went sideways. Try again.";
      setState({ loading: false, ok: false, error: typeof msg === "string" ? msg : "Invalid input." });
    }
  };

  return (
    <section id="join" ref={formRef} className="px-5 md:px-10 py-24 md:py-32 relative z-10" data-testid="waitlist-section">
      <div className="grid grid-cols-12 gap-8 items-start">
        <div className="col-span-12 md:col-span-5">
          <span className="eyebrow reveal">/ Join Waitlist</span>
          <h2 className="h-display text-[clamp(38px,5.6vw,80px)] mt-4 reveal" data-testid="waitlist-title">
            Get the invite before your group chat does.
          </h2>
          <p className="mt-6 text-white/65 max-w-[44ch] reveal">
            We're sending invites in small waves so the first sessions don't break.
            Drop your name and we'll ping you when your squad's slot opens.
          </p>
          <div className="mt-10 flex items-center gap-3 text-[12px] text-white/40 font-mono">
            <span className="marker" />
            <span>NO SPAM · ONE EMAIL WHEN YOU'RE IN</span>
          </div>
        </div>

        <form
          onSubmit={submit}
          className="col-span-12 md:col-span-7 md:col-start-6 border border-white/10 p-6 md:p-10 bg-white/[0.02] reveal"
          data-testid="waitlist-form"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label className="block">
              <span className="text-[11px] tracking-[0.22em] uppercase text-white/45 font-mono">Name</span>
              <input
                data-testid="waitlist-name"
                className="field"
                placeholder="What should we call you?"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={120}
              />
            </label>
            <label className="block">
              <span className="text-[11px] tracking-[0.22em] uppercase text-white/45 font-mono">Email</span>
              <input
                data-testid="waitlist-email"
                className="field"
                type="email"
                placeholder="you@squad.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="block md:col-span-2">
              <span className="text-[11px] tracking-[0.22em] uppercase text-white/45 font-mono">Why you want in (optional)</span>
              <textarea
                data-testid="waitlist-reason"
                className="field"
                placeholder="Tell us about the group chat that needs this."
                rows={2}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="text-[12px] text-white/40 font-mono">
              {state.ok && (
                <span data-testid="waitlist-success" className="text-[var(--rust)] flex items-center gap-2">
                  <Check className="w-4 h-4" /> You're on the list. Watch your inbox.
                </span>
              )}
              {state.error && (
                <span data-testid="waitlist-error" className="text-red-400">{state.error}</span>
              )}
              {!state.ok && !state.error && <span>We only need name + email.</span>}
            </div>
            <button
              type="submit"
              data-testid="waitlist-submit"
              className="pill pill-solid"
              disabled={state.loading}
            >
              {state.loading ? "Sending..." : "Reserve My Spot"}
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

// ====== Footer ====================================================================
const Footer = () => (
  <footer className="px-5 md:px-10 pt-16 pb-10 border-t border-white/8 relative z-10" data-testid="footer">
    <div className="grid grid-cols-12 gap-8">
      <div className="col-span-12 md:col-span-6">
        <div className="flex items-center gap-2">
          <Asterisk className="w-4 h-4 text-[var(--rust)]" />
          <span className="font-display text-[15px]">questordare</span>
        </div>
        <p className="mt-6 text-white/55 max-w-[40ch] text-[14px]">
          A side quest for your group chat. Built by people who think you should leave the apartment more.
        </p>
      </div>
      <div className="col-span-6 md:col-span-3">
        <div className="eyebrow mb-4">/ Site</div>
        <ul className="space-y-3 text-white/65 text-[14px]">
          <li>How it Works</li>
          <li>Mechanics</li>
          <li>Quests</li>
          <li>Join</li>
        </ul>
      </div>
      <div className="col-span-6 md:col-span-3">
        <div className="eyebrow mb-4">/ Elsewhere</div>
        <ul className="space-y-3 text-white/65 text-[14px]">
          <li>Instagram</li>
          <li>TikTok</li>
          <li>Press</li>
          <li>Contact</li>
        </ul>
      </div>
    </div>
    <div className="mt-16 pt-6 border-t border-white/8 flex flex-col md:flex-row justify-between text-[12px] text-white/40 font-mono gap-3">
      <span>© {new Date().getFullYear()} QuestOrDare. All quests reserved.</span>
      <span>v0.1 · Open Beta · The clock is always running.</span>
    </div>
  </footer>
);

// ====== Main App ==================================================================
export default function App() {
  useReveal();
  const formRef = useRef(null);

  const scrollToForm = useCallback(() => {
    document.getElementById("join")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <div className="relative min-h-screen grain" data-testid="app-root">
      <div className="aura" />
      <Nav onJoin={scrollToForm} />
      <Hero onJoin={scrollToForm} />
      <Studio />
      <Marquee />
      <Mechanics />
      <Quests />
      <How />
      <Stats />
      <Waitlist formRef={formRef} />
      <Footer />
    </div>
  );
}

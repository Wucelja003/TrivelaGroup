import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import ChatMascot, { type MascotMood } from "./ChatMascot";
import Typewriter from "./Typewriter";
import {
  guide,
  matchGuide,
  type GuideOption,
  type NodeId,
} from "../data/chatGuide";
import { analyticsEnabled, readConsent, track } from "../lib/analytics";
import { onDone } from "../lib/sequence";
import "./ChatGuide.css";

/*
 * NIJE UKLJUCEN. Skinut sa sajta 11.11.2026. na zahtev — "za sada nece
 * trebati". Nista nije obrisano: vraca se jednim redom u App.tsx
 *
 *     import ChatGuide from "./Components/ChatGuide";
 *     ...
 *     <SiteLanguage />
 *     <ChatGuide />        <- ovde, pre <SiteAnalytics />
 *
 * Uz ovaj fajl idu jos: ChatGuide.css, ChatMascot.tsx, data/chatGuide.ts i
 * prevodi pod `chat.*` u i18n/locales/{en,sr}.ts.
 * ------------------------------------------------------------------
 *
 * Vodic kroz sajt — maskota + chat.
 *
 * Prvi put u poseti maskota dotrci sa LEVE strane jureci fudbalsku loptu.
 * Lopta udari u desnu ivicu ekrana, odbije se, maskota je zaustavi u cosku
 * i pita treba li pomoc. Posle toga samo stoji tu, jedan klik od razgovora.
 *
 * Odgovori su stablo iz data/chatGuide.ts; tekst ide kroz prevode, pa vodic
 * prica jezikom koji je posetilac izabrao. Nije AI — i ne pravi se da jeste:
 * kad ne razume pitanje, ponudi teme i coveka.
 *
 * Ne pojavljuje se na admin alatu ni na kasi: tamo posetilac radi jednu stvar.
 */

const HIDDEN_ON = ["/admin", "/checkout"];
const RAN_KEY = "trivela.guide.ran";

/* Mere trke (px). Maskota se crta iz mreze 20x16, pa iz visine sledi i
   sirina; lopta je 20.
   Lopta "udari u zid" kad joj desna ivica dodje do ivice ekrana: maskota je
   od ivice udaljena EDGE, pa je to MASCOT_W + EDGE - BALL. */
const MASCOT_H = 58;
const MASCOT_W = Math.round((MASCOT_H * 20) / 16);
const BALL = 20;
const EDGE = 16;
const WALL = MASCOT_W + EDGE - BALL;

const TYPING_MS = 750;
/* Koliko oblacic "Treba li pomoc?" ostaji pre nego sto se sam povuce. */
const BUBBLE_MS = 13000;

type Phase = "waiting" | "running" | "greeting" | "resting";
type Message = { id: string; role: "bot" | "user"; text: string };

function alreadyRan(): boolean {
  try {
    return sessionStorage.getItem(RAN_KEY) === "1";
  } catch {
    /* Blokiran storage — onda dotrci opet pri sledecem ucitavanju. */
    return false;
  }
}

function rememberRan(): void {
  try {
    sessionStorage.setItem(RAN_KEY, "1");
  } catch {
    /* Nema sta — animacija je svejedno odigrala. */
  }
}

/** Fudbalska lopta: bela sa tamnim zakrpama, dovoljno za ovu velicinu. */
function Football({ size = BALL }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx={12} cy={12} r={11} fill="#f6f4ef" />
      <g fill="#14171a">
        <path d="M12 7.2l4.6 3.3-1.8 5.4h-5.6l-1.8-5.4z" />
        <path d="M12 0.6l3.4 2.3-.6 1.9-5.6.1-.6-2z" />
        <path d="M23.4 11.2l-1.5 3.6-2-.5-1.7-5.3 1.6-1.3z" />
        <path d="M19.6 22.4l-3.6 1.3-1.1-1.7 3.3-4.6 1.9.6z" />
        <path d="M4.3 23.6l-2.6-2.7 1-1.7 5.5.1.6 2z" />
        <path d="M0.3 11.4l1.4-3.7 2 .4 1.9 5.2-1.5 1.4z" />
      </g>
      <circle cx={12} cy={12} r={10.6} fill="none" stroke="rgb(0 0 0 / 0.35)" strokeWidth={1} />
    </svg>
  );
}

export default function ChatGuide() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  const answers = t("chat.answers", { returnObjects: true });
  const labels = t("chat.options", { returnObjects: true });

  const [phase, setPhase] = useState<Phase>(() =>
    alreadyRan() ? "resting" : "waiting",
  );
  const [open, setOpen] = useState(false);

  const hidden = HIDDEN_ON.some((p) => pathname.startsWith(p));

  /* ---------------- ulazak: trka za loptom ---------------- */

  /*
   * Trka se izmeri u trenutku kad krece: `from` je dovoljno levo da maskota
   * bude van ekrana koliki god prozor bio, a sirok ekran se pretrcava duze
   * nego telefon — da brzina ostane ista. Stoji u stanju (ne u ref-u) jer se
   * cita pri crtanju, a obe izmene idu u isti render sa fazom.
   */
  const [run, setRun] = useState({ from: -1400, seconds: 2.4 });
  const started = useRef(phase !== "waiting");

  const kick = useCallback(() => {
    if (started.current) return;
    started.current = true;
    rememberRan();
    const w = window.innerWidth;
    /* Lagan kas, ne sprint: siri ekran se pretrcava duze, ali nikad preko
       5.5s — posle toga posetilac prestane da gleda. */
    setRun({ from: -(w + 120), seconds: Math.min(5.5, 2.3 + w / 420) });
    setPhase(reduce ? "greeting" : "running");
  }, [reduce]);

  /*
   * Kreni — ali ne dok traka za kolacice stoji preko. Na sirokom ekranu ona je
   * dole LEVO pa nikom ne smeta; na telefonu pokrije ceo donji deo, i maskota
   * bi dotrcala iza nje. Tu se ceka odluku, najduze 20 sekundi.
   */
  const startRun = useCallback(() => {
    const blocked = () =>
      window.innerWidth < 640 && analyticsEnabled && readConsent() === null;
    if (!blocked()) {
      kick();
      return () => {};
    }
    const poll = window.setInterval(() => {
      if (!blocked()) {
        window.clearInterval(poll);
        kick();
      }
    }, 700);
    const giveUp = window.setTimeout(() => {
      window.clearInterval(poll);
      kick();
    }, 20000);
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(giveUp);
    };
  }, [kick]);

  useEffect(() => {
    if (hidden || started.current) return;
    let stop: (() => void) | undefined;
    /* Na landingu se ceka da padne intro zavesa i da hero udje — inace bi
       maskota trcala iza zavese i niko je ne bi video. */
    if (pathname === "/") {
      let timer = 0;
      const off = onDone("hero", () => {
        timer = window.setTimeout(() => {
          stop = startRun();
        }, 1600);
      });
      return () => {
        off();
        window.clearTimeout(timer);
        stop?.();
      };
    }
    const timer = window.setTimeout(() => {
      stop = startRun();
    }, 2200);
    return () => {
      window.clearTimeout(timer);
      stop?.();
    };
  }, [pathname, hidden, startRun]);

  /* Oblacic sa pitanjem: dugmad tek kad se pitanje "otkuca", pa se sam povuce. */
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (phase !== "greeting") return;
    const question = t("chat.greeting");
    const buttons = window.setTimeout(
      () => setAsked(true),
      reduce ? 0 : 200 + question.length * 38,
    );
    const away = window.setTimeout(() => setPhase("resting"), BUBBLE_MS);
    return () => {
      window.clearTimeout(buttons);
      window.clearTimeout(away);
    };
  }, [phase, reduce, t]);

  /* ---------------- razgovor ---------------- */

  const [messages, setMessages] = useState<Message[]>([]);
  const [node, setNode] = useState<NodeId | null>(null);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const counter = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  /* Vodic prvo "kuca", pa tek onda odgovori — bez toga odgovor iskoci
     istog trenutka i deluje kao greska, a ne kao razgovor. */
  const say = useCallback(
    (id: NodeId) => {
      setNode(null);
      setTyping(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setTyping(false);
        counter.current += 1;
        setMessages((list) => [
          ...list,
          { id: `b${counter.current}`, role: "bot", text: answers[id] },
        ]);
        setNode(id);
      }, TYPING_MS);
    },
    [answers],
  );

  const openChat = useCallback(() => {
    setPhase("resting");
    setOpen(true);
    track("chat_open", { page: pathname });
    if (messages.length === 0) say("start");
  }, [messages.length, pathname, say]);

  /* Dnevnik prati poslednju poruku. */
  useEffect(() => {
    const box = log.current;
    if (!box || !open) return;
    box.scrollTo({ top: box.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [messages, typing, node, open, reduce]);

  /* Esc zatvara razgovor. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function send(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || typing) return;
    setDraft("");
    counter.current += 1;
    setMessages((list) => [
      ...list,
      { id: `u${counter.current}`, role: "user", text },
    ]);
    const hit = matchGuide(text);
    track("chat_message", { matched: hit });
    say(hit);
  }

  function choose(option: GuideOption) {
    track("chat_option", { option: option.id });

    if (option.action.kind === "node") {
      counter.current += 1;
      setMessages((list) => [
        ...list,
        { id: `u${counter.current}`, role: "user", text: labels[option.id] },
      ]);
      say(option.action.node);
      return;
    }

    if (option.action.kind === "link") {
      window.open(option.action.href, "_blank", "noopener,noreferrer");
      return;
    }

    /* Na telefonu bi razgovor prekrio stranu na koju upravo saljemo. */
    if (window.innerWidth < 640) setOpen(false);
    navigate(option.action.to);
  }

  if (hidden || phase === "waiting") return null;

  const mood: MascotMood = typing
    ? "typing"
    : phase === "running"
      ? "running"
      : phase === "greeting"
        ? "waving"
        : open
          ? "happy"
          : "idle";

  const options = node ? guide[node].options : null;
  const running = phase === "running" && !reduce;

  return (
    <div className="cg">
      {/* ---------------- razgovor ---------------- */}
      <AnimatePresence>
        {open && (
          <motion.section
            className="cg-panel"
            aria-label={t("chat.title")}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.95 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="cg-head">
              <ChatMascot mood={typing ? "typing" : "idle"} size={34} />
              <div className="cg-head-text">
                <p className="cg-head-title">{t("chat.title")}</p>
                <p className="cg-head-sub">
                  {typing ? t("chat.typing") : t("chat.subtitle")}
                </p>
              </div>
              <button
                type="button"
                className="cg-x"
                onClick={() => setOpen(false)}
                aria-label={t("chat.close")}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </header>

            <div className="cg-log" ref={log} data-lenis-prevent role="log" aria-live="polite">
              {messages.map((m) => (
                <motion.p
                  key={m.id}
                  className={m.role === "bot" ? "cg-msg cg-msg--bot" : "cg-msg cg-msg--user"}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                >
                  {m.text}
                </motion.p>
              ))}

              {typing && (
                <p className="cg-msg cg-msg--bot cg-dots" aria-label={t("chat.typing")}>
                  <span />
                  <span />
                  <span />
                </p>
              )}

              {options && (
                <motion.div
                  className="cg-options"
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {options.map((option, i) => (
                    <motion.button
                      key={option.id}
                      type="button"
                      className={
                        option.action.kind === "node"
                          ? "cg-chip"
                          : "cg-chip cg-chip--go"
                      }
                      onClick={() => choose(option)}
                      initial={reduce ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.05 + i * 0.05 }}
                    >
                      {labels[option.id]}
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </div>

            <form className="cg-form" onSubmit={send}>
              <input
                className="cg-input"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t("chat.placeholder")}
                aria-label={t("chat.placeholder")}
              />
              <button
                type="submit"
                className="cg-send"
                aria-label={t("chat.send")}
                disabled={!draft.trim() || typing}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 19V5M5 12l7-7 7 7" />
                </svg>
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ---------------- oblacic sa pitanjem ---------------- */}
      <AnimatePresence>
        {phase === "greeting" && !open && (
          <motion.div
            className="cg-bubble"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
          >
            <p className="cg-bubble-text">
              <Typewriter text={t("chat.greeting")} start speed={38} />
            </p>
            {asked && (
              <motion.div
                className="cg-bubble-actions"
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <button type="button" className="cg-yes" onClick={openChat}>
                  {t("chat.yes")}
                </button>
                <button
                  type="button"
                  className="cg-no"
                  onClick={() => setPhase("resting")}
                >
                  {t("chat.no")}
                </button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------------- maskota i lopta ---------------- */}
      <div className="cg-stage">
        <motion.button
          type="button"
          className="cg-mascot"
          initial={running ? { x: run.from } : false}
          animate={running ? { x: 0 } : { x: 0 }}
          transition={
            running
              ? { duration: run.seconds, ease: [0.12, 0.62, 0.22, 1] }
              : { duration: 0.2 }
          }
          onAnimationComplete={() => {
            if (phase === "running") setPhase("greeting");
          }}
          onClick={() => (open ? setOpen(false) : openChat())}
          aria-label={open ? t("chat.close") : t("chat.open")}
          aria-expanded={open}
          /* Dok juri preko ekrana nije dugme — niko to ne stigne da pogodi. */
          tabIndex={phase === "running" ? -1 : 0}
          data-running={phase === "running" ? "" : undefined}
          whileHover={phase === "resting" && !reduce ? { y: -4 } : undefined}
          whileTap={phase === "resting" && !reduce ? { scale: 0.94 } : undefined}
        >
          {running && <Dust />}
          <ChatMascot mood={mood} size={MASCOT_H} />
        </motion.button>

        {/*
         * Lopta ide ISPRED maskote i crta se POSLE nje, pa je uvek preko
         * strelice, nikad iza: dotrci napred, udari u desnu ivicu ekrana,
         * odbije se, poskoci i stane strelici pred nos.
         *
         * Prvi deo puta ima istu krivu kao i maskota, pa je rastojanje medju
         * njima stalno — bez toga bi je strelica stigla na pola ekrana.
         *
         * `animate` je IME varijante, a ne objekat — tako se trka ne pokrece
         * ponovo kad se faza promeni.
         */}
        <AnimatePresence>
          {(phase === "running" || phase === "greeting") && !reduce && (
            <motion.span
              className="cg-ball"
              aria-hidden="true"
              variants={{
                chase: {
                  x: [run.from + 190, WALL, WALL - 21, WALL - 27],
                  y: [0, 0, -24, 0],
                  rotate: [0, 1120, 1180, 1200],
                },
              }}
              initial={{ x: run.from + 190 }}
              animate="chase"
              exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.35 } }}
              transition={{
                duration: run.seconds,
                times: [0, 0.7, 0.86, 1],
                ease: [[0.12, 0.62, 0.22, 1], "easeOut", "easeIn"],
              }}
            >
              <Football />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Prasina koju nogice dizu u trku — ostaje iza maskote. */
function Dust() {
  const puffs = [
    { size: 5, delay: 0 },
    { size: 4, delay: 0.22 },
    { size: 6, delay: 0.44 },
    { size: 3, delay: 0.66 },
  ];
  return (
    <span className="cg-dust" aria-hidden="true">
      {puffs.map((p, i) => (
        <motion.span
          key={i}
          style={{ width: p.size, height: p.size }}
          initial={{ opacity: 0 }}
          animate={{
            x: [0, -22, -36],
            y: [0, -8, -14],
            opacity: [0.8, 0.45, 0],
            scale: [1, 0.9, 0.4],
          }}
          transition={{ duration: 0.95, repeat: Infinity, delay: p.delay, ease: "easeOut" }}
        />
      ))}
    </span>
  );
}

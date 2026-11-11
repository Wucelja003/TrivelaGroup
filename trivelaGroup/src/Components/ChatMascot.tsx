import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

/*
 * Maskota vodica — STRELICA iz logotipa, u pikselima, sa ocima i osmehom.
 *
 * Gleda UDESNO, u pravcu u kom trci za loptom: debela strelica sa zarezom na
 * repu i vrhom napred. Crta se iz mreze 20x16 (jedna celija = jedan "piksel"),
 * pa ostaje ostra na svakoj celobrojnoj velicini.
 *
 * BOJE: prelaz po kolonama iz Trivela zelene (#96ff00) na repu u ledeno plavu
 * (#7cc4ff) na vrhu — dve brend boje pomesane kroz telo. Oko celog oblika ide
 * tamna ivica (teget), da se maskota vidi i na beloj Drop strani, gde bi se
 * sama zelena izgubila.
 *
 * `size` je visina u pikselima; sirina se racuna iz mreze.
 */

export type MascotMood = "idle" | "running" | "waving" | "typing" | "happy";

const COLS = 20;
const ROWS = 16;
/** Prvi red tela u mrezi; iznad i ispod ostaje mesto za ivicu, noge i senku. */
const BODY_Y = 1;

/*
 * Telo, jedan neprekidan niz celija po redu: [prva kolona, poslednja].
 * Zarez na levoj strani i vrh na desnoj su ono po cemu se vidi da je strelica,
 * a ne samo trougao. Lice staje na siroki levi deo.
 */
const BODY: [number, number][] = [
  [1, 13],
  [1, 14],
  [2, 15],
  [3, 16],
  [4, 17],
  [5, 18],
  [4, 17],
  [3, 16],
  [2, 15],
  [1, 14],
  [1, 13],
];

/* Po jedna boja za svaku kolonu: zelena na repu -> ledeno plava na vrhu. */
const SHADES = [
  "#96ff00",
  "#95fc0d",
  "#93f91b",
  "#92f628",
  "#91f336",
  "#8fef43",
  "#8eec51",
  "#8ce95e",
  "#8be66b",
  "#8ae379",
  "#88e086",
  "#87dd94",
  "#86daa1",
  "#84d7ae",
  "#83d4bc",
  "#81d1c9",
  "#80cdd7",
  "#7fcae4",
  "#7dc7f2",
  "#7cc4ff",
];

const OUTLINE = "#01072d";
const LEG = "#4ea5ec";
const EYE = "#01072d";

/* Jedan pokret po raspolozenju: y je skok, rotate nagib celog tela. */
const MOVES: Record<
  MascotMood,
  { animate: { y: number[]; rotate: number[] }; duration: number; repeatDelay?: number }
> = {
  idle: { animate: { y: [0, -0.5, 0], rotate: [0, 0, 0] }, duration: 2.8 },
  /* Galop: kratko ljuljanje napred-nazad, u ritmu nogica. */
  running: { animate: { y: [0, -0.8, 0], rotate: [-3, 1, -3] }, duration: 0.42 },
  waving: { animate: { y: [0, -0.4, 0], rotate: [0, -7, 0, 7, 0] }, duration: 1.6 },
  typing: { animate: { y: [0, -0.3, 0], rotate: [0, 0, 0] }, duration: 0.6 },
  happy: {
    animate: { y: [0, -1.8, 0, -0.9, 0], rotate: [0, -5, 0, 5, 0] },
    duration: 0.9,
    repeatDelay: 2.4,
  },
};

const STRIDE = { duration: 0.42, repeat: Infinity, ease: "easeInOut" as const };

/** Celije kao pojedinacni pikseli (za lice). */
function Pixels({ cells, fill }: { cells: [number, number][]; fill: string }) {
  return (
    <>
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />
      ))}
    </>
  );
}

/*
 * Oci i usta: oci su 2x3 celije na redovima 3–5, usta na 7–8. Sve stoji na
 * sirokom levom delu strelice, simetricno oko kolone 9.
 */
function Face({
  mood,
  look,
  blink,
}: {
  mood: MascotMood;
  look: { x: number; y: number };
  blink: boolean;
}) {
  if (mood === "happy") {
    return (
      <>
        {/* Zazmurila od srece + sirok osmeh */}
        <Pixels
          fill={EYE}
          cells={[
            [6, 4],
            [7, 3],
            [8, 4],
            [10, 4],
            [11, 3],
            [12, 4],
          ]}
        />
        <rect x={7} y={7} width={5} height={1} fill={EYE} />
        <rect x={8} y={8} width={3} height={1} fill={EYE} />
      </>
    );
  }

  const h = blink ? 1 : 3;
  const top = blink ? 4 : 3;

  return (
    <g transform={`translate(${look.x} ${look.y})`}>
      <rect x={6} y={top} width={2} height={h} fill={EYE} />
      <rect x={11} y={top} width={2} height={h} fill={EYE} />
      {!blink && (
        <>
          <rect x={6} y={top} width={1} height={1} fill="#ffffff" />
          <rect x={11} y={top} width={1} height={1} fill="#ffffff" />
        </>
      )}

      {mood === "running" ? (
        /* Otvorena usta — ostala je bez daha */
        <rect x={8} y={7} width={3} height={2} fill={EYE} />
      ) : mood === "typing" ? (
        <rect x={8} y={8} width={3} height={1} fill={EYE} />
      ) : mood === "waving" ? (
        <>
          <rect x={7} y={7} width={5} height={1} fill={EYE} />
          <rect x={8} y={8} width={3} height={1} fill={EYE} />
        </>
      ) : (
        <Pixels
          fill={EYE}
          cells={[
            [7, 7],
            [8, 8],
            [9, 8],
            [10, 8],
            [11, 7],
          ]}
        />
      )}
    </g>
  );
}

export default function ChatMascot({
  mood = "idle",
  size = 60,
  className,
}: {
  mood?: MascotMood;
  size?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);
  /* React-ov id sadrzi znake koji ruse url(#…) referencu. */
  const gradient = `mascot-${useId().replace(/[^\w-]/g, "")}`;

  /* Trepce na neravnomeran razmak — tako deluje zivo, a ne kao metronom. */
  useEffect(() => {
    if (reduce) return;
    let timer: number;
    const schedule = () => {
      timer = window.setTimeout(
        () => {
          setBlink(true);
          timer = window.setTimeout(() => {
            setBlink(false);
            schedule();
          }, 120);
        },
        2200 + Math.random() * 3200,
      );
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [reduce]);

  /* Zenice prate kursor — samo dok maskota miruje. U ostalim raspolozenjima
     se pogled racuna nize (`eyes`), bez diranja stanja. Pomeraju se za CELU
     celiju, da ostanu na mrezi. */
  useEffect(() => {
    if (reduce || (mood !== "idle" && mood !== "waving")) return;
    const onMove = (e: PointerEvent) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const next = {
        x: Math.abs(dx) < 40 ? 0 : Math.sign(dx),
        y: Math.abs(dy) < 60 ? 0 : Math.sign(dy),
      };
      setLook((prev) => (prev.x === next.x && prev.y === next.y ? prev : next));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [mood, reduce]);

  const move = MOVES[mood];
  const running = mood === "running";
  /* Pogled: u trku pravo u loptu, dok miruje za kursorom, inace napred. */
  const eyes = running
    ? { x: 1, y: 0 }
    : mood === "idle" || mood === "waving"
      ? look
      : { x: 0, y: 0 };

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${COLS} ${ROWS}`}
      width={(size * COLS) / ROWS}
      height={size}
      className={className}
      data-mood={mood}
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      {/* Prelaz boja po kolonama: dve tvrde tacke po koloni, pa su trake ostre
          kao pikseli, a ne razmazane. userSpaceOnUse = vezan za mrezu, pa svi
          redovi imaju iste trake. */}
      <defs>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={COLS} y2={0}>
          {SHADES.flatMap((color, i) => [
            <stop key={`${i}a`} offset={i / COLS} stopColor={color} />,
            <stop key={`${i}b`} offset={(i + 1) / COLS} stopColor={color} />,
          ])}
        </linearGradient>
      </defs>

      {/* Senka na podu — stegne se kad se maskota odlepi od zemlje. */}
      <motion.rect
        x={5}
        y={15}
        width={9}
        height={1}
        fill="#7cc4ff"
        opacity={0.3}
        initial={false}
        animate={reduce ? undefined : { scaleX: [1, 0.84, 1], opacity: [0.3, 0.18, 0.3] }}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        transition={{
          duration: move.duration,
          repeat: Infinity,
          ease: "easeInOut",
          repeatDelay: move.repeatDelay,
        }}
      />

      <motion.g
        key={mood}
        initial={false}
        animate={reduce ? undefined : move.animate}
        transition={{
          duration: move.duration,
          repeat: Infinity,
          repeatDelay: move.repeatDelay,
          ease: "easeInOut",
        }}
        style={{ transformBox: "fill-box", transformOrigin: "50% 90%" }}
      >
        {/* Nogice (svaka sa svojom tamnom ivicom) — prve, da ih telo prekrije. */}
        <motion.g
          initial={false}
          animate={reduce ? undefined : running ? { x: [0, 1.8, 0], y: [0, -1.4, 0] } : { x: 0, y: 0 }}
          transition={running ? STRIDE : { type: "spring", stiffness: 280, damping: 18 }}
        >
          <rect x={5} y={11} width={4} height={4} fill={OUTLINE} />
          <rect x={6} y={12} width={2} height={2} fill={LEG} />
        </motion.g>
        <motion.g
          initial={false}
          animate={reduce ? undefined : running ? { x: [1.8, 0, 1.8], y: [-1.4, 0, -1.4] } : { x: 0, y: 0 }}
          transition={running ? STRIDE : { type: "spring", stiffness: 280, damping: 18 }}
        >
          <rect x={9} y={11} width={4} height={4} fill={OUTLINE} />
          <rect x={10} y={12} width={2} height={2} fill={LEG} />
        </motion.g>

        {/* Tamna ivica: svaki red tela, prosiren za jednu celiju na sve strane.
            Redovi se preklapaju, pa zajedno daju obris celog oblika. */}
        {BODY.map(([from, to], i) => (
          <rect
            key={`o${i}`}
            x={from - 1}
            y={BODY_Y + i - 1}
            width={to - from + 3}
            height={3}
            fill={OUTLINE}
          />
        ))}

        {/* Telo: svaki red je JEDAN pravougaonik obojen prelazom po kolonama
            (zeleni rep -> plavi vrh). Da je svaka celija zasebna, izmedju njih
            bi se videle tanke linije tamne ivice ispod. */}
        {BODY.map(([from, to], i) => (
          <rect
            key={i}
            x={from}
            y={BODY_Y + i}
            width={to - from + 1}
            height={1}
            fill={`url(#${gradient})`}
          />
        ))}

        <Face mood={mood} look={eyes} blink={blink} />
      </motion.g>
    </svg>
  );
}

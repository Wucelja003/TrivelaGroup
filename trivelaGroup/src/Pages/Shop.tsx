import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { formatPrice, type CaseItem } from "../data/cases";
import { useCases } from "../data/useCases";
import { useCart } from "../context/CartContext";
import DropHero from "../Components/DropHero";
import CustomCase from "../Components/CustomCase";
import TrivelaJourney from "../Components/TrivelaJourney";
import PlayerMarquee, { type PlayerItem } from "../Components/PlayerMarquee";
import "./Shop.css";
import { useSeo } from "../lib/seo";

/* Igraci za "People who trusted our work". Ime se ne prevodi; uloga je
   kljuc u drop.shop.playerRoles i prevodi se u Shop komponenti. */
type PlayerRole = "basketball" | "football" | "lessortWife";

const DROP_PLAYERS: { img: string; name: string; role: PlayerRole }[] = [
  { img: "/TrivelaGroupPhotos/Lamar_photo.jpg", name: "Lamar Stevens", role: "basketball" },
  { img: "/TrivelaGroupPhotos/ZachLedayPhoto.jpg", name: "Zach Leday", role: "basketball" },
  { img: "/TrivelaGroupPhotos/MusaPhoto.JPG", name: "Džanan Musa", role: "basketball" },
  { img: "/TrivelaGroupPhotos/VladimirLucicPhoto.jpg", name: "Vladimir Lučić", role: "football" },
  { img: "/TrivelaGroupPhotos/monekePhoto2.jpg", name: "Chima Moneke", role: "basketball" },
  { img: "/TrivelaGroupPhotos/TracyLessorPhoto.JPG", name: "Traicy Lessort", role: "lessortWife" },
  { img: "/TrivelaGroupPhotos/CabocloPhoto.jpg", name: "Bruno Caboclo", role: "basketball" },
  { img: "/TrivelaGroupPhotos/VeljkoMilosavljevic.JPG", name: "Veljko Milosavljević", role: "football" },
  { img: "/TrivelaGroupPhotos/YagoPhoto.jpg", name: "Yago dos Santos", role: "basketball" },
  { img: "/TrivelaGroupPhotos/RodrigaoPhoto.jpg", name: "Rodrigao", role: "football" },
  { img: "/TrivelaGroupPhotos/NunnalyPhoto.jpg", name: "James Nunnally", role: "basketball" },
  { img: "/TrivelaGroupPhotos/NatchoPhoto.jpg", name: "Bibars Natcho", role: "football" },
  { img: "/TrivelaGroupPhotos/MatheusSaldanhaPhoto.jpg", name: "Matheus Saldanha", role: "football" },
  { img: "/TrivelaGroupPhotos/LessortPhoto.jpg", name: "Mathias Lessort", role: "basketball" },
  { img: "/TrivelaGroupPhotos/AndrijaMaksimovicPhoto.jpg", name: "Andrija Maksimović", role: "football" },
];

/* ---------- Icons ---------- */
function CartIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="9" cy="21" r="1.5" />
      <circle cx="18" cy="21" r="1.5" />
      <path d="M2.5 3h2l2.2 12.4a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2L21.5 7H6" />
    </svg>
  );
}

function Check({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4 12l5 5L20 6" />
    </svg>
  );
}

/* ---------- Add to cart button (lokalni feedback) ---------- */
function AddToCart({ item }: { item: CaseItem }) {
  const { t } = useTranslation();
  const [added, setAdded] = useState(false);
  const { addItem } = useCart();
  return (
    <button
      type="button"
      aria-label={t("drop.shop.addToCart", { name: item.name })}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        addItem({
          id: item.id,
          name: item.name,
          model: "iPhone 17 Pro Max", // podrazumevani model iz shop kartice
          price: item.price,
          badge: item.badge,
          color: item.color,
          image: item.image,
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 1600);
      }}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-300 hover:scale-110 active:scale-95 ${
        added
          ? "bg-mastilo text-white"
          : "bg-ledena text-ledena-ink shadow-[0_6px_18px_rgba(124,196,255,0.3)] hover:shadow-[0_8px_24px_rgba(124,196,255,0.5)]"
      }`}
    >
      {added ? <Check /> : <CartIcon />}
    </button>
  );
}

/* ---------- Phone-case mockup ---------- */
function PhoneCase({ item }: { item: CaseItem }) {
  return (
    <div
      className="flex h-full items-center justify-center p-7"
      style={{
        background: `radial-gradient(circle at 50% 30%, ${item.color}3a, #08226c 74%)`,
      }}
    >
      <div
        className="phone-case relative flex aspect-[9/18] h-[86%] items-center justify-center rounded-[1.6rem] border border-mastilo/20 shadow-[0_22px_45px_rgba(0,0,0,0.45)]"
        style={{ background: `linear-gradient(150deg, ${item.color}, ${item.color}22)` }}
      >
        {/* Kamera modul */}
        <div className="absolute right-2.5 top-2.5 grid grid-cols-2 gap-1 rounded-xl bg-black/25 p-1.5">
          <span className="h-2 w-2 rounded-full bg-black/40" />
          <span className="h-2 w-2 rounded-full bg-black/40" />
          <span className="h-2 w-2 rounded-full bg-black/40" />
          <span className="h-2 w-2 rounded-full bg-white/30" />
        </div>

        {/* Badge (zastava / monogram) */}
        <span className="text-4xl font-bold tracking-tight text-white drop-shadow-lg sm:text-5xl">
          {item.badge}
        </span>

        {/* Gloss */}
        <div className="pointer-events-none absolute inset-0 rounded-[1.6rem] bg-gradient-to-tr from-transparent via-white/5 to-white/25" />
      </div>
    </div>
  );
}

/* ---------- Card ---------- */
function ShopCard({ item, index }: { item: CaseItem; index: number }) {
  const { t } = useTranslation();
  return (
    <article
      className="shop-anim group"
      style={{ animationDelay: `${index * 45}ms` }}
    >
      {/* Lebdenje: svaka maskica ima svoj tempo i svoje kasnjenje, pa se ceo
          spisak ne klati u isti takt kao jedno telo. */}
      <div
        className="shop-float"
        style={{
          animationDelay: `${(index % 5) * 0.6}s`,
          animationDuration: `${5.2 + (index % 3) * 0.8}s`,
        }}
      >
      <Link
        to={`/drop/${item.id}`}
        className="relative block aspect-[9/16] overflow-hidden rounded-2xl border border-mastilo/12 transition-all duration-500 group-hover:border-ledena/40 group-hover:shadow-[0_0_40px_rgba(124,196,255,0.15)]"
      >
        {/* Zoom sloj */}
        <div className="h-full w-full transition-transform duration-[650ms] ease-out group-hover:scale-[1.07]">
          {item.image ? (
            <img
              src={item.image}
              alt={item.name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <PhoneCase item={item} />
          )}
        </div>

        {/* Oznaka NOVO — gore levo, da se vidi pre nego sto se pogleda ime */}
        {item.isNew && (
          <span className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-zelena px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-teget shadow-[0_6px_20px_-6px_rgba(150,255,0,0.9)]">
            <span className="h-1.5 w-1.5 rounded-full bg-teget" aria-hidden="true" />
            {t("drop.shop.newBadge")}
          </span>
        )}

        {/* Zatamnjenje odozdo */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-teget/70 via-teget/15 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

        {/* Strelica u uglu */}
        <div className="pointer-events-none absolute right-3 top-3 flex h-9 w-9 translate-y-1 items-center justify-center rounded-full bg-ledena text-ledena-ink opacity-0 shadow-[0_6px_18px_rgba(124,196,255,0.35)] transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d="M7 17 17 7M17 7H8M17 7v9" />
          </svg>
        </div>
      </Link>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/drop/${item.id}`} className="block">
            <h3 className="truncate text-base font-semibold text-mastilo transition-colors duration-300 group-hover:text-ledena-ink">
              {item.name}
            </h3>
          </Link>
          <p className="mt-0.5 text-[11px] uppercase tracking-[0.15em] text-mastilo/65">
            {item.collection}
          </p>
          <p className="mt-1 text-lg font-bold text-mastilo">
            {formatPrice(item.price)}
          </p>
        </div>
        <div className="pt-1">
          <AddToCart item={item} />
        </div>
      </div>
      </div>
    </article>
  );
}

/* ---------- Page ---------- */
export default function Shop() {
  const { t } = useTranslation();
  useSeo({
    title: t("seo.drop.title"),
    description: t("seo.drop.description"),
    path: "/drop",
  });
  const roleLabel = t("drop.shop.playerRoles", { returnObjects: true });
  const dropPlayers: PlayerItem[] = DROP_PLAYERS.map((p) => ({
    img: p.img,
    name: p.name,
    role: roleLabel[p.role],
  }));
  const { cases, loading, error, fallback } = useCases();
  /* Dugme "Samo novo" iznad spiska — jedino sto je ostalo od filtera. */
  const [onlyNew, setOnlyNew] = useState(false);

  const newCount = useMemo(() => cases.filter((c) => c.isNew).length, [cases]);

  /* Bez bocnog filtera: spisak uvek ide od najnovije maskice nanize.
     Bez datuma (statican fallback) redosled ostaje kakav je stigao. */
  const visible = useMemo(() => {
    const list = onlyNew ? cases.filter((c) => c.isNew) : [...cases];
    return list.sort(
      (a, b) =>
        new Date(b.createdAt ?? 0).getTime() -
        new Date(a.createdAt ?? 0).getTime(),
    );
  }, [cases, onlyNew]);

  return (
    <>
      <DropHero />

      {/* Players who trusted our work — odmah posle hero-a, pre maski */}
      <section className="px-5 pt-16 sm:px-8 sm:pt-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-mastilo">
              {t("drop.shop.trustedEyebrow")}
            </span>
            <h2 className="mt-4 bg-gradient-to-b from-[#1c6bb8] via-[#0d3f70] to-[#08226c] bg-clip-text pb-[0.16em] text-4xl font-extrabold leading-[1.05] tracking-tight text-transparent sm:text-5xl lg:text-6xl">
              {t("drop.shop.trustedTitle1")}
            
            </h2>
          </div>

          <PlayerMarquee items={dropPlayers} />
        </div>
      </section>

      {/* Maskica po meri, pa uputstvo kako se naručuje — tek posle toga
          spisak gotovih modela. Kupac prvo vidi šta sve može da dobije. */}
      <CustomCase />
      <TrivelaJourney />

      <section id="drop-grid" className="min-h-screen px-5 pb-16 pt-16 sm:px-8 sm:pb-20 sm:pt-20">
      <div className="mx-auto max-w-7xl">
        {/* Header — sve na sredini, posto vise nema bocnog filtera */}
        <div className="mb-12 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-mastilo">
            Trivela Drop
          </span>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-mastilo sm:text-5xl lg:text-6xl">
            {t("drop.shop.customTitle")}
          </h1>
          <p className="mt-3 text-mastilo/70">
            {/* 1 proizvod · 2 proizvoda · 5 proizvoda — mnozina po jeziku */}
            {t("drop.shop.productCount", { count: visible.length })}
          </p>

          {/* Vidi se samo u razvoju, kad Supabase ne odgovara.
              `import.meta.env.DEV` stoji i ovde da bi build izbacio i samu
              traku — bez toga ostaje mrtav JSX u produkcionom bundle-u. */}
          {import.meta.env.DEV && fallback && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs font-medium text-amber-200">
              <span aria-hidden="true">⚠</span>
              Baza ne odgovara — ovo je lokalni seed, ne pravi katalog.
            </p>
          )}
        </div>

        <div>
          {/* Prekidac "samo nove" — na sredini, iznad spiska */}
          {newCount > 0 && (
            <div className="mb-8 flex justify-center">
              <button
                type="button"
                onClick={() => setOnlyNew((v) => !v)}
                aria-pressed={onlyNew}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12px] font-bold uppercase tracking-[0.12em] transition-all duration-200 ${
                  onlyNew
                    ? "border-zelena bg-zelena text-teget shadow-[0_8px_22px_-8px_rgba(150,255,0,0.8)]"
                    : "border-mastilo/20 text-mastilo hover:border-zelena hover:text-ledena-ink"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${onlyNew ? "bg-teget" : "bg-zelena"}`}
                />
                {t("drop.shop.onlyNew", { n: newCount })}
              </button>
            </div>
          )}

          {/* Grid — key okida re-animaciju kad se spisak promeni */}
          <div
            key={`${onlyNew ? "n" : "a"}-${loading ? "l" : "r"}`}
            className="mx-auto grid max-w-6xl grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-7 xl:grid-cols-4"
          >
            {error && (
              <div className="col-span-full rounded-2xl border border-red-500/30 bg-red-500/5 p-6 text-sm text-red-300">
                {t("drop.shop.loadFailed", { error })}
              </div>
            )}
            {loading &&
              Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={`skel-${i}`}
                  className="aspect-[9/16] animate-pulse rounded-2xl border border-mastilo/12 bg-mastilo/[0.04]"
                />
              ))}
            {!loading &&
              !error &&
              visible.map((item, i) => (
                <ShopCard key={item.id} item={item} index={i} />
              ))}
          </div>
        </div>
      </div>
      </section>
    </>
  );
}

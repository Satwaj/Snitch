import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { useSubscribeMutation } from "../../auth/services/auth.api";
import { errorMessage } from "../lib/format";

const LINKS = [
  ["/menu", "Shop"],
  ["/track-order", "Track an order"],
  ["/delivery-and-returns", "Delivery and returns"],
  ["/orders", "Your orders"],
];

const LETTERS = [..."snitch"];

/**
 * The name across the whole page. Letters widen near `focus` (0 to 1 across the word) and the others
 * give way, so the word keeps its total width, like pulling on a piece of cloth.
 */
const stretch = (letters, focus) => {
  const pull = letters.map((_, index) => Math.exp(-(((index + 0.5) / letters.length - focus) ** 2) / 0.03));
  const average = pull.reduce((sum, value) => sum + value, 0) / pull.length;
  letters.forEach((letter, index) => {
    letter.style.fontStretch = `${Math.max(50, Math.min(150, 100 + (pull[index] - average) * 70))}%`;
  });
};

const Wordmark = () => {
  const word = useRef(null);

  // One wave runs through the word when it first comes into view
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const letters = [...word.current.children];
    const timers = [];
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      [0.05, 0.35, 0.65, 0.95].forEach((focus, index) => timers.push(setTimeout(() => stretch(letters, focus), index * 260)));
      timers.push(setTimeout(() => letters.forEach((letter) => { letter.style.fontStretch = ""; }), 1300));
    }, { threshold: 0.4 });
    observer.observe(word.current);
    return () => { observer.disconnect(); timers.forEach(clearTimeout); };
  }, []);

  return (
    <p
      ref={word} aria-label="Snitch"
      className="flex justify-center overflow-hidden font-display text-[24.5vw] leading-none font-black tracking-[-0.05em] select-none -mb-[2.5vw]"
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        stretch([...event.currentTarget.children], (event.clientX - box.left) / box.width);
      }}
      onPointerLeave={(event) => [...event.currentTarget.children].forEach((letter) => { letter.style.fontStretch = ""; })}
    >
      {LETTERS.map((letter, index) => (
        <span key={index} aria-hidden="true" className="transition-[font-stretch] duration-500 ease-out-soft">{letter}</span>
      ))}
    </p>
  );
};

const Newsletter = () => {
  const [email, setEmail] = useState("");
  const [subscribe, { isLoading, isSuccess, error }] = useSubscribeMutation();

  if (isSuccess) return <p role="status" className="font-display text-3xl font-extrabold md:text-5xl">You are on the list.</p>;

  return (
    <form className="max-w-2xl" onSubmit={(event) => { event.preventDefault(); subscribe({ email }); }}>
      <label htmlFor="newsletter-email" className="font-display text-3xl leading-tight font-extrabold md:text-5xl">New drops, in your inbox first</label>
      <div className="mt-6 flex items-center border-b-2 border-ink">
        <input
          id="newsletter-email" type="email" required placeholder="you@example.com" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)}
          className="min-w-0 flex-1 bg-transparent py-3 text-xl placeholder:text-ink/55 focus:outline-none md:text-2xl"
        />
        <button type="submit" disabled={isLoading} aria-label="Sign up for emails" className="group grid size-12 shrink-0 place-items-center">
          <ArrowRight className="size-7 transition-transform duration-300 group-hover:translate-x-1.5" />
        </button>
      </div>
      {error && <p role="alert" className="mt-3 font-semibold">{errorMessage(error)}</p>}
    </form>
  );
};

const Footer = () => (
  <footer className="no-print overflow-hidden bg-amber pt-16 text-ink md:pt-24">
    <div className="mx-auto max-w-7xl px-5 md:px-10">
      <Newsletter />
      <nav aria-label="Footer" className="mt-14 mb-10 flex flex-wrap gap-x-8 gap-y-3 font-semibold md:mt-24">
        {LINKS.map(([to, label]) => (
          <Link key={to} to={to} className="underline decoration-transparent decoration-2 underline-offset-4 transition-colors hover:decoration-ink">{label}</Link>
        ))}
        <span className="font-normal md:ml-auto">© {new Date().getFullYear()} Snitch</span>
      </nav>
    </div>
    <Wordmark />
  </footer>
);

export default Footer;

import { useState } from "react";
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

const Newsletter = () => {
  const [email, setEmail] = useState("");
  const [subscribe, { isLoading, isSuccess, error }] = useSubscribeMutation();

  if (isSuccess) return <p role="status" className="font-semibold text-sand">You are on the list.</p>;

  return (
    <form className="w-full md:max-w-72" onSubmit={(event) => { event.preventDefault(); subscribe({ email }); }}>
      <div className="flex items-center border-b border-snow/40 transition-colors focus-within:border-sand">
        <input
          type="email" required placeholder="Email for new drops" aria-label="Email for new drops" autoComplete="email"
          value={email} onChange={(event) => setEmail(event.target.value)}
          className="min-w-0 flex-1 bg-transparent py-2.5 placeholder:text-snow/65 focus:outline-none"
        />
        <button type="submit" disabled={isLoading} aria-label="Sign up for emails" className="group grid size-11 shrink-0 place-items-center">
          <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-sand">{errorMessage(error)}</p>}
    </form>
  );
};

const Footer = () => (
  <footer className="no-print bg-coal text-snow">
    <div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 py-9 md:flex-row md:items-center md:justify-between md:gap-10 md:px-10">
      {/* The name relaxes and stretches under the pointer, like cloth */}
      <Link to="/" className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em] transition-[font-stretch] duration-500 ease-out-soft font-stretch-semi-expanded hover:font-stretch-ultra-expanded md:w-56">
        snitch
      </Link>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2.5 text-sm">
        {LINKS.map(([to, label]) => (
          <Link key={to} to={to} className="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-sand">{label}</Link>
        ))}
        <span className="text-snow/65">© {new Date().getFullYear()} Snitch</span>
      </nav>
      <Newsletter />
    </div>
  </footer>
);

export default Footer;

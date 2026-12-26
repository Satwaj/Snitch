import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowUpRight } from "lucide-react";
import Photo from "../shared/components/Photo";
import { CATEGORIES, CATEGORY_PHOTOS } from "../shared/lib/constants";

const SECONDS_OPEN = 3.6;

/** Home hero. Opens one category after another until the visitor takes over. */
const Header = () => {
  const [open, setOpen] = useState(0);
  const [isAuto, setIsAuto] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (!isAuto) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) setOpen((current) => (current + 1) % CATEGORIES.length);
    }, SECONDS_OPEN * 1000);
    return () => clearInterval(timer);
  }, [isAuto]);

  const take = (index) => {
    setIsAuto(false);
    setOpen(index);
  };

  return (
    <section>
      <h1 className="sr-only">Snitch: streetwear, essentials, outerwear, footwear and accessories</h1>
      <div className="flex h-[calc(100svh-4.5rem)] min-h-140 flex-col gap-1 bg-paper md:flex-row">
        {CATEGORIES.map((category, index) => (
          <Link
            key={category} to={`/menu?category=${category}`} className="hero-panel" data-open={index === open} style={{ "--i": index }}
            onPointerEnter={(event) => event.pointerType === "mouse" && take(index)} onFocus={() => take(index)}
          >
            <Photo
              src={CATEGORY_PHOTOS[category].src} alt="" sizes="(min-width: 768px) 58vw, 100vw" priority={index === 0}
              className="hero-photo" style={{ objectPosition: CATEGORY_PHOTOS[category].focus }}
            />
            <span className="absolute inset-x-4 bottom-3 z-10 block md:inset-x-6 md:bottom-7">
              <span className="hero-name">{category}</span>
              <span className="hero-more absolute right-0 bottom-0 grid size-11 place-items-center rounded-full bg-amber text-ink md:size-16">
                <ArrowUpRight className="size-5 md:size-7" />
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default Header;

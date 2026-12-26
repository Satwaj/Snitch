import { useRef } from "react";
import { useReducedMotion, useScroll, useTransform } from "framer-motion";
import * as m from "framer-motion/m";
import { ArrowDown } from "lucide-react";
import Photo from "../shared/components/Photo";
import { PHOTOS } from "../shared/lib/constants";

const show = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

const Header = () => {
  const section = useRef(null);
  const isStill = useReducedMotion();
  // The photo moves slower than the page, which gives the scene depth
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, (progress) => `${progress * 22}%`);

  return (
    <section ref={section} className="relative flex min-h-[calc(100svh-4.5rem)] items-end overflow-hidden bg-night text-snow">
      <m.div className="absolute inset-0" style={isStill ? undefined : { y }}>
        <Photo
          src={PHOTOS.hero} alt="A woman in a floral wrap dress by the sea" sizes="100vw" priority
          className="animate-[settle_2.2s_var(--ease-out-soft)_both] object-[27%_18%] md:object-[50%_18%]"
        />
      </m.div>
      {/* On phones the text sits on the pale dress, so the shade is deeper there */}
      <div className="absolute inset-0 bg-linear-to-b from-night/5 from-25% via-night/55 via-60% to-night/90 md:from-night/10 md:from-0% md:via-night/15 md:via-50% md:to-night/75" />

      <div className="relative mx-auto w-full max-w-7xl px-5 pb-12 md:px-10 md:pb-20">
        <div className="hero-text ml-auto max-w-4xl md:text-right">
          <h1 className="text-[clamp(1.75rem,8.4vw,2.6rem)] leading-[1.05] font-bold whitespace-nowrap md:text-[clamp(2.6rem,5vw,4.75rem)]">Quiet luxury.<br />Strong presence.</h1>
          <p className="mt-5 text-lg text-snow/85">Clothing, footwear, accessories and beauty for every day.</p>
          <div className="mt-8 flex flex-wrap gap-3 md:justify-end">
            <button type="button" className="btn group border-snow bg-none! bg-snow! text-night hover:border-sand! hover:bg-sand!" onClick={() => show("shop")}>
              Shop the edit <ArrowDown size={16} className="transition-transform duration-300 group-hover:translate-y-1" />
            </button>
            <button type="button" className="btn border-snow/50 bg-none! bg-snow/10! backdrop-blur hover:bg-snow! hover:text-night" onClick={() => show("story")}>
              Explore the story
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Header;

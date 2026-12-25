import { motion } from "framer-motion";
import { Link } from "react-router";

const Motion = motion;

const HeroBanner = () => (
  <section
    className="relative min-h-[min(720px,calc(100vh-5rem))] flex items-center justify-center overflow-hidden"
    style={{ backgroundColor: "var(--primary-soft)" }}
  >
    <div className="absolute inset-0 bg-linear-to-br from-slate-950 via-blue-950 to-indigo-800 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900" />
    <div
      className="absolute inset-0 opacity-100 dark:opacity-0 transition-opacity"
      style={{
        background: `linear-gradient(135deg, var(--app-bg) 0%, color-mix(in srgb, var(--primary-soft) 50%, var(--surface-muted)) 100%)`,
      }}
    />
    <Motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1 }}
      className="relative z-10 max-w-5xl px-5 py-24 text-left sm:px-8 md:py-32"
      style={{ color: "var(--ink)" }}
    >
      <Motion.h1
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.3, duration: 0.8 }}
        className="mb-6 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl md:text-7xl"
        style={{ color: "var(--ink)" }}
      >
        Unlock Your Future
      </Motion.h1>
      <Motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mb-9 max-w-2xl text-base leading-7 sm:text-lg md:text-xl"
        style={{ color: "var(--ink-muted)" }}
      >
        Discover thousands of scholarships tailored for you — merit, need-based,
        international, and more.
      </Motion.p>
      <Motion.div
        initial={{ scale: 0.9 }}
        whileHover={{ scale: 1.05 }}
        transition={{ delay: 0.9 }}
      >
        <Link
          to="/scholarships"
          className="inline-flex items-center rounded-xl px-6 py-3.5 text-base font-bold shadow-xl transition sm:px-8 sm:text-lg"
          style={{ backgroundColor: "var(--primary)", color: "white" }}
        >
          Search Scholarships
        </Link>
      </Motion.div>
    </Motion.div>
  </section>
);

export default HeroBanner;

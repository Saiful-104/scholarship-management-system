import Container from "../shared/Container";
import ScholarshipCard from "./ScholarshipCard";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import LoadingSpinner from "../shared/LoadingSpinner";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp,
  Star,
  Award,
  Target,
  ChevronRight,
  Sparkles,
  Zap,
  Crown,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

const MotionDiv = motion.div;

const TopScholarships = () => {
  const {
    data: topScholarships = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["top-scholarships"],
    queryFn: async () => {
      const res = await axios(
        `${import.meta.env.VITE_API_URL}/top/scholarships`,
      );
      if (!res.data?.success || !Array.isArray(res.data.data)) {
        throw new Error("The top scholarships response was invalid");
      }
      return res.data.data;
    },
  });

  const [activeFilter, setActiveFilter] = useState("all");
  const filteredScholarships = topScholarships.filter((scholarship) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "no-fee") return scholarship.applicationFees === 0;
    return true;
  });

  if (isLoading) return <LoadingSpinner />;

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <h2 className="text-2xl font-bold text-red-600" role="alert">
          Top scholarships could not be loaded.
        </h2>
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <section className="relative overflow-hidden bg-[var(--app-bg)] py-20 md:py-28">
      {/* Background blur */}
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-emerald-300/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-300/10 rounded-full blur-3xl" />

      <Container>
        {/* Header */}
        <MotionDiv
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5">
            <Crown className="w-5 h-5 text-white" />
            <span className="text-white font-bold text-sm uppercase">
              Premium Selection
            </span>
            <Sparkles className="w-4 h-4 text-white" />
          </div>

          <h1 className="text-5xl md:text-7xl font-black mb-6">
            <span className="text-blue-600 dark:text-blue-400">
              Top Scholarships
            </span>
            <br />
            <span className="text-4xl text-slate-900 dark:text-white md:text-6xl">
              2026
            </span>
          </h1>

          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-10">
            Currently open opportunities with generous awards and low/no
            application fees
          </p>

          {/* Filters */}
          <div className="flex justify-center gap-4">
            {["all", "no-fee"].map((filter) => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition ${
                  activeFilter === filter
                    ? "bg-blue-600 text-white shadow-md"
                    : "border border-slate-300 bg-white text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {filter === "all" && <Target className="w-4 h-4" />}
                {filter === "no-fee" && <Zap className="w-4 h-4" />}
                {filter === "all" ? "All Scholarships" : "No Application Fee"}
              </button>
            ))}
          </div>
        </MotionDiv>

        {/* Grid */}
        <AnimatePresence mode="wait">
          {filteredScholarships.length === 0 ? (
            <MotionDiv
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <h3 className="text-3xl font-bold mb-6">No scholarships found</h3>
              <button
                onClick={() => setActiveFilter("all")}
                className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-emerald-500 to-lime-500 text-white rounded-full"
              >
                Show All
                <ChevronRight />
              </button>
            </MotionDiv>
          ) : (
            <MotionDiv
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"
            >
              {filteredScholarships.map((scholarship, index) => (
                <ScholarshipCard
                  key={scholarship._id || index}
                  scholarship={scholarship}
                  index={index}
                />
              ))}
            </MotionDiv>
          )}
        </AnimatePresence>

        {/* ✅ CENTERED EXPLORE MORE BUTTON */}
        <div className="flex justify-center mt-16">
          <Link
            to="/scholarships"
            className="bg-amber-100 text-gray-500 flex items-center justify-center px-10 py-3 border border-amber-400 rounded-full hover:bg-amber-400/10 transition"
          >
            Explore More
          </Link>
        </div>
      </Container>
    </section>
  );
};

export default TopScholarships;

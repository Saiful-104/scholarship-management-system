import { motion } from "framer-motion";
import { Link } from "react-router";
import { MapPin, ExternalLink, Sparkles, ArrowRight } from "lucide-react";

const Motion = motion;

const ScholarshipCard = ({
  scholarship,
  viewMode = "grid",
  index = 0,
}) => {
  // Database fields exactly as they are
  const {
    _id,
    scholarshipName = "Scholarship Name",
    scholarshipCategory = "General",
    universityName = "University",
    universityImage = "https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    universityCountry = "International",
    universityCity = "",
    applicationFees = 0,
  } = scholarship;

  const location = `${universityCity ? `${universityCity}, ` : ""}${universityCountry}`;

  // List View
  if (viewMode === "list") {
    return (
      <Motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.05, type: "spring", stiffness: 100 }}
        whileHover={{ scale: 1.01, transition: { duration: 0.2 } }}
        className="group surface rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
      >
        <div className="relative flex flex-col gap-5 p-4 sm:flex-row sm:gap-8 sm:p-6">
          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-blue-500/5 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

          {/* Image Section */}
          <div className="relative flex-shrink-0 group">
            <div className="absolute inset-0 rounded-xl bg-blue-600 opacity-0 transition-opacity duration-300 group-hover:opacity-10" />
            <img
              src={universityImage}
              alt={universityName}
              className="h-48 w-full rounded-xl object-cover ring-1 ring-gray-200/70 transition-all duration-300 group-hover:ring-blue-400/60 sm:h-36 sm:w-52"
            />
            <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
              <Sparkles className="w-3 h-3" />
              {scholarshipCategory}
            </div>
          </div>

          {/* Content Section */}
          <div className="z-10 flex grow flex-col justify-between">
            <div>
              <h3
                title={scholarshipName}
                className="mb-2 break-words text-2xl font-bold text-gray-900 dark:text-white"
              >
                {scholarshipName}
              </h3>
              <p className="mb-4 text-lg font-semibold text-gray-700 dark:text-gray-300">
                {universityName}
              </p>

              <div className="group mb-4 flex items-center gap-2 text-gray-600">
                <div className="p-1.5 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
                  <MapPin className="w-4 h-4 text-blue-600" />
                </div>
                <span className="text-sm font-medium">{location}</span>
              </div>

              {applicationFees > 0 && (
                <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-50 to-orange-50 px-4 py-2 rounded-lg border border-amber-200/50">
                  <span className="text-sm text-amber-900 font-medium">
                    Application Fee:
                  </span>
                  <span className="text-lg font-bold text-amber-700 dark:text-amber-300">
                    ${applicationFees}
                  </span>
                </div>
              )}
            </div>

            <Link
              to={`/scholarship/${_id}`}
              className="group mt-4 inline-flex items-center gap-3 self-start rounded-xl bg-blue-700 px-8 py-3 font-semibold text-white shadow-md transition-all duration-300 hover:bg-blue-800 hover:shadow-lg"
            >
              View Details
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
            </Link>
          </div>
        </div>
      </Motion.div>
    );
  }

  // Grid View (Default)
  return (
    <Motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, type: "spring", stiffness: 120 }}
      whileHover={{ y: -8, transition: { duration: 0.3 } }}
      className="group surface relative overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-2 hover:shadow-xl"
    >
      {/* Animated gradient border effect */}
      <div className="relative z-10">
        {/* Image Section */}
        <div className="relative h-56 overflow-hidden">
          <div className="absolute inset-0 z-10 bg-linear-to-t from-black/60 via-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <img
            src={universityImage}
            alt={universityName}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
          />

          {/* Category Badge */}
          <div className="absolute right-4 top-4 z-20 flex items-center gap-1.5 rounded-full bg-blue-700 px-3 py-2 text-xs font-bold text-white shadow-xl ring-2 ring-white/20">
            <Sparkles className="w-3 h-3" />
            {scholarshipCategory}
          </div>

          {/* Location Badge */}
          <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2 rounded-xl bg-white/95 px-4 py-2 text-sm text-gray-900 shadow-lg ring-1 ring-gray-200/50 backdrop-blur-md dark:bg-gray-900/95 dark:text-white">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span className="font-semibold">{universityCountry}</span>
          </div>

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/40 to-transparent" />
        </div>

        {/* Content Section */}
        <div className="bg-white p-6 dark:bg-gray-900">
          <h3
            title={scholarshipName}
            className="mb-3 line-clamp-2 min-h-[3.5rem] break-words text-xl font-bold text-gray-900 dark:text-white"
          >
            {scholarshipName}
          </h3>

          <div className="text-gray-700 font-semibold mb-4 flex items-center gap-2">
            <div className="h-4 w-1 rounded-full bg-blue-500" />
            {universityName}
          </div>

          <div className="flex items-center gap-2 text-gray-600 mb-5 pb-5 border-b border-gray-200/50">
            <div className="p-1.5 bg-blue-100 rounded-lg">
              <MapPin className="w-4 h-4 text-blue-600 flex-shrink-0" />
            </div>
            <span className="text-sm font-medium truncate">{location}</span>
          </div>

          {applicationFees > 0 && (
            <div className="flex items-center justify-between bg-gradient-to-r from-amber-50 to-orange-50 px-4 py-3 rounded-xl mb-5 border border-amber-200/50">
              <span className="text-sm text-amber-900 font-medium">
                Application Fee
              </span>
              <span className="text-xl font-bold text-amber-700 dark:text-amber-300">
                ${applicationFees}
              </span>
            </div>
          )}

          <Link
            to={`/scholarship/${_id}`}
            className="group/button flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3.5 font-bold text-white shadow-md transition-all duration-300 hover:bg-blue-800 hover:shadow-lg"
          >
            View Details
            <ArrowRight className="w-5 h-5 group-hover/button:translate-x-1 transition-transform duration-300" />
          </Link>
        </div>
      </div>
    </Motion.div>
  );
};

export default ScholarshipCard;

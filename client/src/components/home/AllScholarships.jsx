import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { motion as Motion, AnimatePresence } from "framer-motion";
import LoadingSpinner from "../shared/LoadingSpinner";
import Container from "../shared/Container";
import ScholarshipCard from "./ScholarshipCard";
import { useState } from "react";
import {
  Search,
  Filter,
  ChevronDown,
  Grid,
  List,
  Award,
  X,
  Globe,
  BookOpen,
  GraduationCap,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Sparkles,
} from "lucide-react";
import { useDebounce } from "use-debounce";

const AllScholarships = () => {
  const [viewMode, setViewMode] = useState("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({
    category: "all",
    subject: "all",
    country: "all",
    degree: "all",
  });
  const [showFilters, setShowFilters] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(9);
  const [sortBy, setSortBy] = useState("applicationFees");
  const [sortOrder, setSortOrder] = useState("asc");

  const [debouncedSearch] = useDebounce(searchTerm, 500);

  const buildQueryParams = () => {
    const params = new URLSearchParams({
      page: currentPage.toString(),
      limit: itemsPerPage.toString(),
      sort: sortBy,
      order: sortOrder,
    });

    if (debouncedSearch.trim()) {
      params.append("search", debouncedSearch.trim());
    }

    if (filters.category !== "all") {
      params.append("category", filters.category);
    }

    if (filters.subject !== "all") {
      params.append("subject", filters.subject);
    }

    if (filters.country !== "all") {
      params.append("country", filters.country);
    }

    if (filters.degree !== "all") {
      params.append("degree", filters.degree);
    }

    return params.toString();
  };

  const {
    data: scholarshipData = {
      success: false,
      data: [],
      pagination: {},
    },
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: [
      "all-scholarships",
      currentPage,
      itemsPerPage,
      debouncedSearch,
      filters,
      sortBy,
      sortOrder,
    ],
    queryFn: async () => {
      const queryParams = buildQueryParams();
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/scholarships?${queryParams}`,
        { timeout: 10000 },
      );
      const pagination = res.data?.pagination;
      if (
        !res.data?.success ||
        !Array.isArray(res.data.data) ||
        !pagination ||
        !Number.isInteger(pagination.currentPage) ||
        !Number.isInteger(pagination.pageSize) ||
        !Number.isInteger(pagination.total) ||
        !Number.isInteger(pagination.totalPages) ||
        pagination.currentPage < 1 ||
        pagination.pageSize < 1 ||
        pagination.total < 0 ||
        pagination.totalPages < 0
      ) {
        throw new Error("The scholarship list response was invalid");
      }
      return res.data;
    },
    keepPreviousData: true,
  });

  const scholarships = scholarshipData.data || [];
  const showEmptyState = !isError && scholarships.length === 0;
  const pagination = scholarshipData.pagination || {};
  const { total = 0, totalPages = 1, pageSize = itemsPerPage } = pagination;

  const {
    data: filterOptions = {
      categories: [],
      subjects: [],
      countries: [],
      degrees: [],
    },
    isError: isFilterOptionsError,
    refetch: refetchFilterOptions,
  } = useQuery({
    queryKey: ["filter-options"],
    queryFn: async () => {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/scholarships/filters`,
      );
      const data = res.data?.data;
      if (
        !res.data?.success ||
        !["categories", "subjects", "countries", "degrees"].every(key =>
          Array.isArray(data?.[key]),
        )
      ) {
        throw new Error("The filter options response was invalid");
      }
      return data;
    },
  });

  const handleFilterChange = (filterType, value) => {
    setCurrentPage(1);
    setFilters((prev) => ({ ...prev, [filterType]: value }));
  };

  const handleSearchChange = (value) => {
    setCurrentPage(1);
    setSearchTerm(value);
  };

  const handleSortChange = (value) => {
    const [sort, order] = value.split(":");
    setCurrentPage(1);
    setSortBy(sort);
    setSortOrder(order);
  };

  const clearFilters = () => {
    setFilters({
      category: "all",
      subject: "all",
      country: "all",
      degree: "all",
    });
    setSearchTerm("");
    setCurrentPage(1);
    setSortBy("applicationFees");
    setSortOrder("asc");
  };

  const generatePageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

      if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }

      if (startPage > 1) {
        pages.push(1);
        if (startPage > 2) pages.push("...");
      }

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }

      if (endPage < totalPages) {
        if (endPage < totalPages - 1) pages.push("...");
        pages.push(totalPages);
      }
    }

    return pages;
  };

  if (isLoading && currentPage === 1) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-emerald-50/30 to-lime-50/30">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <section className="min-h-screen py-12 md:py-20 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-lime-50/30 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-emerald-200/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-lime-200/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <Container>
        {/* Modern Header Section */}
        <div className="text-center mb-16 relative">
          <Motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
            className="inline-flex items-center justify-center p-4 mb-6 rounded-3xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-lime-500 shadow-2xl shadow-emerald-500/30"
          >
            <Award className="w-10 h-10 text-white" />
            <Sparkles className="w-5 h-5 text-white/80 absolute -top-1 -right-1 animate-pulse" />
          </Motion.div>
          <Motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-black text-gray-900 mb-4"
          >
            Discover Your{" "}
            <span className="text-emerald-700 dark:text-emerald-300">
              Dream Scholarship
            </span>
          </Motion.h1>
          <Motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg md:text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed"
          >
            Explore thousands of opportunities worldwide — fully funded, partial
            scholarships, and more
          </Motion.p>
        </div>

        {/* Modern Search & Controls */}
        <div className="mb-12 space-y-6">
          {/* Glassmorphic Search Bar */}
          <Motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="relative group"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-lime-500 rounded-3xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity"></div>
            <div className="relative bg-white/80 backdrop-blur-xl rounded-3xl border border-white/50 shadow-2xl shadow-gray-200/50 overflow-hidden">
              <Search className="absolute left-6 top-1/2 transform -translate-y-1/2 w-6 h-6 text-emerald-600" />
              <input
                type="text"
                placeholder="Search scholarships, universities, degrees..."
                className="w-full pl-16 pr-8 py-6 text-lg bg-transparent text-gray-900 placeholder:text-gray-500 focus:outline-none"
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
          </Motion.div>

          {/* Modern Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {/* Glassmorphic Filter Button */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="group relative overflow-hidden px-6 py-3.5 rounded-2xl bg-white/80 backdrop-blur-sm border border-gray-200/50 hover:border-emerald-300 transition-all shadow-lg hover:shadow-xl hover:scale-105"
              >
                <div className="flex items-center gap-2.5 relative z-10">
                  <Filter className="w-5 h-5 text-emerald-600 group-hover:rotate-12 transition-transform" />
                  <span className="font-bold text-gray-800">Filters</span>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-600 transition-transform ${showFilters ? "rotate-180" : ""}`}
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/0 to-lime-500/0 group-hover:from-emerald-500/10 group-hover:to-lime-500/10 transition-all"></div>
              </button>

              {/* Modern Sort Dropdown */}
              <div className="relative group">
                <select
                  value={`${sortBy}:${sortOrder}`}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="appearance-none px-6 py-3.5 rounded-2xl bg-white/80 backdrop-blur-sm border border-gray-200/50 hover:border-emerald-300 transition-all shadow-lg hover:shadow-xl cursor-pointer pr-12 text-gray-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                >
                  <option value="applicationFees:asc">💰 Fee: Low to High</option>
                  <option value="applicationFees:desc">💎 Fee: High to Low</option>
                  <option value="scholarshipPostDate:desc">✨ Newest First</option>
                  <option value="scholarshipPostDate:asc">📅 Oldest First</option>
                </select>
                <ArrowUpDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 pointer-events-none text-emerald-600" />
              </div>

              {/* Items Per Page */}
              <div className="relative">
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="appearance-none px-5 py-3.5 rounded-2xl bg-white/80 backdrop-blur-sm border border-gray-200/50 hover:border-emerald-300 transition-all shadow-lg hover:shadow-xl cursor-pointer pr-10 text-gray-800 font-semibold"
                >
                  <option value="6">6 per page</option>
                  <option value="9">9 per page</option>
                  <option value="12">12 per page</option>
                  <option value="24">24 per page</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 pointer-events-none text-emerald-600" />
              </div>

              {/* Modern View Toggle */}
              <div className="flex items-center gap-1 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-1.5 shadow-lg">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-3 rounded-xl transition-all ${
                    viewMode === "grid"
                      ? "bg-gradient-to-br from-emerald-500 to-lime-500 text-white shadow-lg scale-105"
                      : "hover:bg-gray-100 text-gray-600"
                  }`}
                  title="Grid View"
                >
                  <Grid className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-3 rounded-xl transition-all ${
                    viewMode === "list"
                      ? "bg-gradient-to-br from-emerald-500 to-lime-500 text-white shadow-lg scale-105"
                      : "hover:bg-gray-100 text-gray-600"
                  }`}
                  title="List View"
                >
                  <List className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modern Results Badge */}
            <div className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-lime-500 text-white font-bold shadow-lg">
              <span className="text-2xl">{total}</span>
              <span className="ml-2 text-sm opacity-90">Scholarships</span>
              {totalPages > 1 && (
                <span className="ml-3 text-xs opacity-75">
                  • Page {currentPage}/{totalPages}
                </span>
              )}
            </div>
          </div>

          {/* Modern Active Filters */}
          <AnimatePresence>
            {(searchTerm ||
              Object.values(filters).some((f) => f !== "all")) && (
              <Motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-wrap items-center gap-3 p-5 bg-gradient-to-r from-emerald-50 to-lime-50 rounded-2xl border border-emerald-200/50 backdrop-blur-sm"
              >
                <span className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Active Filters:
                </span>

                {searchTerm && (
                  <span className="inline-flex items-center gap-2 px-4 py-2 bg-white text-emerald-700 rounded-xl text-sm font-semibold border border-emerald-300 shadow-sm hover:shadow-md transition-shadow">
                    🔍 "{searchTerm}"
                    <button
                      onClick={() => handleSearchChange("")}
                      className="hover:text-emerald-900 hover:scale-110 transition-transform"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </span>
                )}

                {filters.category !== "all" && (
                  <span className="inline-flex items-center gap-2 px-4 py-2 bg-white text-blue-700 rounded-xl text-sm font-semibold border border-blue-300 shadow-sm">
                    📚 {filters.category}
                    <button
                      onClick={() => handleFilterChange("category", "all")}
                      className="hover:text-blue-900 hover:scale-110 transition-transform"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </span>
                )}

                <button
                  onClick={clearFilters}
                  className="ml-auto px-5 py-2 text-sm font-bold text-emerald-700 hover:text-white bg-white hover:bg-gradient-to-r hover:from-emerald-500 hover:to-lime-500 rounded-xl border border-emerald-300 hover:border-transparent transition-all shadow-sm hover:shadow-md flex items-center gap-2"
                >
                  Clear All
                  <X className="w-4 h-4" />
                </button>
              </Motion.div>
            )}
          </AnimatePresence>

          {/* Modern Filter Panel */}
          <AnimatePresence>
            {showFilters && (
              <Motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-white/80 backdrop-blur-xl rounded-3xl border border-gray-200/50 p-8 shadow-2xl">
                  {isFilterOptionsError && (
                    <div
                      role="alert"
                      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
                    >
                      <p>Filter options couldn’t be loaded. Try again.</p>
                      <button
                        type="button"
                        onClick={() => refetchFilterOptions()}
                        className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
                      >
                        Retry filters
                      </button>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {/* Scholarship Category */}
                    <div>
                      <h3 className="font-black text-lg mb-4 text-gray-900 flex items-center gap-2.5 pb-2 border-b-2 border-emerald-200">
                        <Award className="w-5 h-5 text-emerald-600" />
                        Scholarship Type
                      </h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-emerald-300 scrollbar-track-gray-100">
                        <button
                          onClick={() => handleFilterChange("category", "all")}
                          className={`block w-full text-left px-4 py-2.5 rounded-xl transition-all font-semibold ${
                            filters.category === "all"
                              ? "bg-gradient-to-r from-emerald-500 to-lime-500 text-white shadow-lg scale-105"
                              : "hover:bg-gray-100 text-gray-700 hover:scale-102"
                          }`}
                        >
                          All Categories
                        </button>
                        {filterOptions.categories?.map((category) => (
                          <button
                            key={category}
                            onClick={() =>
                              handleFilterChange("category", category)
                            }
                            className={`block w-full text-left px-4 py-2.5 rounded-xl truncate transition-all font-medium ${
                              filters.category === category
                                ? "bg-gradient-to-r from-emerald-500 to-lime-500 text-white shadow-lg scale-105"
                                : "hover:bg-gray-100 text-gray-700 hover:scale-102"
                            }`}
                          >
                            {category}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Subject Category */}
                    <div>
                      <h3 className="font-black text-lg mb-4 text-gray-900 flex items-center gap-2.5 pb-2 border-b-2 border-blue-200">
                        <BookOpen className="w-5 h-5 text-blue-600" />
                        Subject
                      </h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-blue-300 scrollbar-track-gray-100">
                        <button
                          onClick={() => handleFilterChange("subject", "all")}
                          className={`block w-full text-left px-4 py-2.5 rounded-xl transition-all font-semibold ${
                            filters.subject === "all"
                              ? "bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg scale-105"
                              : "hover:bg-gray-100 text-gray-700 hover:scale-102"
                          }`}
                        >
                          All Subjects
                        </button>
                        {filterOptions.subjects?.map((subject) => (
                          <button
                            key={subject}
                            onClick={() =>
                              handleFilterChange("subject", subject)
                            }
                            className={`block w-full text-left px-4 py-2.5 rounded-xl truncate transition-all font-medium ${
                              filters.subject === subject
                                ? "bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg scale-105"
                                : "hover:bg-gray-100 text-gray-700 hover:scale-102"
                            }`}
                          >
                            {subject}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Country */}
                    <div>
                      <h3 className="font-black text-lg mb-4 text-gray-900 flex items-center gap-2.5 pb-2 border-b-2 border-purple-200">
                        <MapPin className="w-5 h-5 text-purple-600" />
                        Location
                      </h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-purple-300 scrollbar-track-gray-100">
                        <button
                          onClick={() => handleFilterChange("country", "all")}
                          className={`block w-full text-left px-4 py-2.5 rounded-xl transition-all font-semibold ${
                            filters.country === "all"
                              ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg scale-105"
                              : "hover:bg-gray-100 text-gray-700 hover:scale-102"
                          }`}
                        >
                          All Countries
                        </button>
                        {filterOptions.countries?.map((country) => (
                          <button
                            key={country}
                            onClick={() =>
                              handleFilterChange("country", country)
                            }
                            className={`block w-full text-left px-4 py-2.5 rounded-xl truncate transition-all font-medium ${
                              filters.country === country
                                ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg scale-105"
                                : "hover:bg-gray-100 text-gray-700 hover:scale-102"
                            }`}
                          >
                            {country}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Degree */}
                    <div>
                      <h3 className="font-black text-lg mb-4 text-gray-900 flex items-center gap-2.5 pb-2 border-b-2 border-orange-200">
                        <GraduationCap className="w-5 h-5 text-orange-600" />
                        Degree Level
                      </h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-orange-300 scrollbar-track-gray-100">
                        <button
                          onClick={() => handleFilterChange("degree", "all")}
                          className={`block w-full text-left px-4 py-2.5 rounded-xl transition-all font-semibold ${
                            filters.degree === "all"
                              ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg scale-105"
                              : "hover:bg-gray-100 text-gray-700 hover:scale-102"
                          }`}
                        >
                          All Degrees
                        </button>
                        {filterOptions.degrees?.map((degree) => (
                          <button
                            key={degree}
                            onClick={() => handleFilterChange("degree", degree)}
                            className={`block w-full text-left px-4 py-2.5 rounded-xl truncate transition-all font-medium ${
                              filters.degree === degree
                                ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg scale-105"
                                : "hover:bg-gray-100 text-gray-700 hover:scale-102"
                            }`}
                          >
                            {degree}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </Motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Error State */}
        {isError && (
          <div className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-200 rounded-2xl p-8 mb-8 text-center shadow-xl">
            <h3 className="text-xl font-black text-red-700 mb-3">
              ⚠️ Connection Issue
            </h3>
            <p className="text-red-600 mb-5 font-medium">
              We couldn't load scholarships. Check your connection and try
              again.
            </p>
            <button
              onClick={() => refetch()}
              className="px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-xl hover:shadow-lg transition-all font-bold"
            >
              🔄 Try Again
            </button>
          </div>
        )}

        {/* Scholarships Display */}
        <div>
          {isError && scholarships.length === 0 ? null : showEmptyState ? (
            <Motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-24"
            >
              <div className="w-32 h-32 mx-auto mb-8 rounded-3xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center shadow-2xl">
                <Award className="w-16 h-16 text-gray-400" />
              </div>
              <h3 className="text-3xl font-black text-gray-900 mb-4">
                No Scholarships Found
              </h3>
              <p className="text-gray-600 text-lg max-w-md mx-auto mb-8 leading-relaxed">
                We couldn't find any scholarships matching your criteria. Try
                adjusting your filters!
              </p>
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-emerald-500 to-lime-500 text-white font-black rounded-2xl hover:shadow-2xl hover:scale-105 transition-all"
              >
                Clear All Filters
                <X className="w-5 h-5" />
              </button>
            </Motion.div>
          ) : (
            <>
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                    : "space-y-4"
                }
              >
                {scholarships.map((scholarship, index) => (
                  <ScholarshipCard
                    key={scholarship._id}
                    scholarship={scholarship}
                    viewMode={viewMode}
                    index={index}
                  />
                ))}
              </div>

              {/* Modern Pagination */}
              <div className="mt-16 pt-10 border-t-2 border-gray-200">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                  <div className="text-sm font-semibold text-gray-600 bg-white px-5 py-2.5 rounded-xl border border-gray-200 shadow-sm">
                    Showing{" "}
                    <span className="text-emerald-600 font-bold">
                      {scholarships.length > 0
                        ? (currentPage - 1) * pageSize + 1
                        : 0}
                    </span>
                    -
                    <span className="text-emerald-600 font-bold">
                      {Math.min(currentPage * pageSize, total)}
                    </span>{" "}
                    of{" "}
                    <span className="text-emerald-600 font-bold">{total}</span>
                  </div>

                  <div className="text-xs text-gray-400 font-mono bg-gray-50 px-3 py-1.5 rounded-lg">
                    Page {currentPage}, Total Pages: {totalPages}, Total:{" "}
                    {total}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(1, prev - 1))
                      }
                      disabled={currentPage === 1}
                      className="group flex items-center gap-2 px-5 py-3 rounded-xl bg-white border-2 border-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:border-emerald-400 hover:bg-emerald-50 transition-all font-bold text-gray-700 shadow-sm hover:shadow-lg disabled:hover:border-gray-200 disabled:hover:bg-white"
                    >
                      <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                      Previous
                    </button>

                    <div className="flex items-center gap-2">
                      {generatePageNumbers().map((pageNum, index) =>
                        pageNum === "..." ? (
                          <span
                            key={`ellipsis-${index}`}
                            className="px-3 py-2 text-gray-400 font-bold"
                          >
                            ···
                          </span>
                        ) : (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-12 h-12 rounded-xl transition-all font-black text-sm ${
                              currentPage === pageNum
                                ? "bg-gradient-to-br from-emerald-500 to-lime-500 text-white shadow-xl shadow-emerald-500/40 scale-110"
                                : "bg-white border-2 border-gray-200 text-gray-700 hover:border-emerald-300 hover:bg-emerald-50 hover:scale-105 shadow-sm"
                            }`}
                          >
                            {pageNum}
                          </button>
                        ),
                      )}
                    </div>

                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="group flex items-center gap-2 px-5 py-3 rounded-xl bg-white border-2 border-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:border-emerald-400 hover:bg-emerald-50 transition-all font-bold text-gray-700 shadow-sm hover:shadow-lg disabled:hover:border-gray-200 disabled:hover:bg-white"
                    >
                      Next
                      <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>

                  <div className="text-sm font-semibold text-gray-600 bg-white px-5 py-2.5 rounded-xl border border-gray-200 shadow-sm">
                    Page{" "}
                    <span className="text-emerald-600 font-bold">
                      {currentPage}
                    </span>{" "}
                    of{" "}
                    <span className="text-emerald-600 font-bold">
                      {totalPages}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </Container>
    </section>
  );
};

export default AllScholarships;

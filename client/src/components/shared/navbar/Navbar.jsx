
import Container from "../Container";

import { AiOutlineMenu } from "react-icons/ai";

import { useState, useRef, useEffect } from "react";

import { Link, NavLink } from "react-router";

import useAuth from "../../../hooks/useAuth";

import useTheme from "../../../hooks/useTheme";

import { GraduationCap, Moon, Sun } from "lucide-react";

import toast from "react-hot-toast";

const Navbar = () => {
  const { user, logOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const menuButtonRef = useRef(null);
  const { theme, toggleTheme } = useTheme();

  const placeholderAvatarUrl =
    "https://media.istockphoto.com/id/1288129985/vector/missing-image-of-a-person-placeholder.jpg?s=612x612&w=0&k=20&c=9kE777krx5mrFHsxx02v60ideRWvIgI1RWzR1X4MG2Y=";

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && isOpen) {
        setIsOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleLogout = async () => {
    try {
      await logOut();
      setIsOpen(false);
    } catch (error) {
      console.error("Unable to log out:", error);
      toast.error("Unable to log out. Please try again.");
    }
  };

  // Mobile links inside dropdown
  const mobileLinks = (
    <div className="flex flex-col lg:hidden">
      <Link
        to="/"
        className="block px-6 py-4 font-medium transition border-b"
        style={{ color: "var(--ink)", borderColor: "var(--line-soft)" }}
        onClick={() => setIsOpen(false)}
      >
        Home
      </Link>

      <Link
        to="/scholarships"
        className="block px-6 py-4 text-gray-800 dark:text-gray-200 font-medium hover:bg-gray-100 dark:hover:bg-gray-700 transition border-b border-gray-100 dark:border-gray-700"
        onClick={() => setIsOpen(false)}
      >
        All Scholarships
      </Link>
    </div>
  );

  return (
    <div
      className="fixed w-full z-50 shadow-md border-b"
      style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
    >
      <div className="py-4">
        <Container>
          <div className="flex items-center justify-between">
            {/* Left: Logo + Desktop Links */}
            <div className="flex items-center gap-4 md:gap-8">
              <Link to="/" className="flex items-center gap-2 md:gap-3">
                <GraduationCap
                  aria-label="ScholarStream"
                  className="h-10 w-10 text-blue-600 md:h-12 md:w-12"
                />

                <span
                  className="hidden sm:block text-xl md:text-2xl font-bold"
                  style={{ color: "var(--ink)" }}
                >
                  ScholarStream
                </span>
              </Link>

              {/* Desktop Navigation Links */}
              <div className="hidden lg:flex items-center gap-6 md:gap-8">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `font-medium transition ${
                      isActive
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400"
                    }`
                  }
                >
                  Home
                </NavLink>

                <NavLink
                  to="/scholarships"
                  className={({ isActive }) =>
                    `font-medium transition ${
                      isActive
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400"
                    }`
                  }
                >
                  All Scholarships
                </NavLink>
              </div>
            </div>

            {/* Right: Profile + Dropdown */}
            <div
              className="relative flex items-center gap-2"
              ref={dropdownRef}
            >
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                  color: "var(--ink-muted)",
                }}
                aria-label={`Switch to ${
                  theme === "dark" ? "light" : "dark"
                } mode`}
                title={`Switch to ${
                  theme === "dark" ? "light" : "dark"
                } mode`}
              >
                {theme === "dark" ? (
                  <Sun className="h-5 w-5" />
                ) : (
                  <Moon className="h-5 w-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsOpen((open) => !open)}
                ref={menuButtonRef}
                className="flex items-center gap-2 md:gap-3 p-2 md:p-2.5 border rounded-full hover:shadow-lg transition-all duration-200"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
                aria-label="Toggle navigation menu"
                aria-expanded={isOpen}
                aria-controls="primary-navigation-dropdown"
              >
                <AiOutlineMenu
                  className="text-lg md:text-xl"
                  style={{ color: "var(--ink-muted)" }}
                />

                <img
                  className="w-7 h-7 md:w-8 md:h-8 rounded-full object-cover border-2 border-lime-500"
                  src={user?.photoURL || placeholderAvatarUrl}
                  alt="Profile"
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = placeholderAvatarUrl;
                  }}
                />
              </button>

              {/* Dropdown Menu */}
              <div
                id="primary-navigation-dropdown"
                hidden={!isOpen}
                className="absolute right-0 top-full mt-2 w-72 md:w-64 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-xl md:rounded-2xl shadow-2xl border z-50"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                <div className="flex flex-col">
                  {/* Mobile Links */}
                  {mobileLinks}

                  {/* Auth Links */}
                  {!user ? (
                    <div className="flex flex-col">
                      <Link
                        to="/login"
                        className="block px-6 py-4 font-medium transition border-t"
                        style={{
                          color: "var(--ink)",
                          borderColor: "var(--line-soft)",
                        }}
                        onClick={() => setIsOpen(false)}
                      >
                        Login
                      </Link>

                      <Link
                        to="/signup"
                        className="block px-6 py-4 font-semibold transition"
                        style={{ color: "var(--primary)" }}
                        onClick={() => setIsOpen(false)}
                      >
                        Sign Up
                      </Link>
                    </div>
                  ) : (
                    <>
                      {/* User Info (desktop only) */}
                      <div
                        className="px-6 py-3 border-t"
                        style={{ borderColor: "var(--line-soft)" }}
                      >
                        <p
                          className="text-sm font-semibold truncate"
                          style={{ color: "var(--ink)" }}
                        >
                          {user.displayName || "User"}
                        </p>

                        <p
                          className="text-xs truncate"
                          style={{ color: "var(--ink-soft)" }}
                        >
                          {user.email}
                        </p>
                      </div>

                      <div
                        className="h-px"
                        style={{ backgroundColor: "var(--line-soft)" }}
                      />

                      <Link
                        to="/dashboard/wishlist"
                        className="block px-6 py-4 font-medium transition"
                        style={{ color: "var(--ink)" }}
                        onClick={() => setIsOpen(false)}
                      >
                        Dashboard
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="text-left px-6 py-4 font-medium transition border-t"
                        style={{
                          color: "var(--danger)",
                          borderColor: "var(--line-soft)",
                        }}
                      >
                        Logout
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Container>
      </div>
    </div>
  );
};

export default Navbar;

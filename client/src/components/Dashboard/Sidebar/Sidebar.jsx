import { useState } from "react";
import { Link } from "react-router";
import { GrLogout } from "react-icons/gr";
import { FcSettings } from "react-icons/fc";
import { AiOutlineBars } from "react-icons/ai";
import { GraduationCap, Moon, Sun } from "lucide-react";

import useAuth from "../../../hooks/useAuth";
import useRole from "../../../hooks/useRole";
import useTheme from "../../../hooks/useTheme";

import AdminMenu from "./menu/AdminMenu";
import ModeratorMenu from "./menu/ModeratorMenu";
import StudentMenu from "./menu/StudentMenu";
import ProviderMenu from "./menu/ProviderMenu";
import MenuItem from "./menu/MenuItem";
import LoadingSpinner from "../../shared/LoadingSpinner";

const Sidebar = () => {
  const { logOut } = useAuth();
  const [isActive, setActive] = useState(false);
  const [role, isRoleLoading] = useRole();
  const { theme, toggleTheme } = useTheme();

  const handleToggle = () => setActive(!isActive);

  if (isRoleLoading) {
    return <LoadingSpinner />;
  }

  return (
    <>
      <div
        className="flex items-center justify-between border-b px-4 py-3 md:hidden"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <Link to="/" className="flex items-center gap-3">
          <GraduationCap
            aria-label="ScholarStream"
            className="h-10 w-10 text-blue-600"
          />

          <div>
            <span
              className="block text-lg font-extrabold tracking-tight"
              style={{ color: "var(--primary)" }}
            >
              ScholarStream
            </span>
            <span
              className="block text-xs"
              style={{ color: "var(--ink-soft)" }}
            >
              Scholarship Management
            </span>
          </div>
        </Link>

        <button
          onClick={handleToggle}
          className="rounded-xl p-3 transition-colors"
          style={{ color: "var(--ink-muted)" }}
          aria-label="Open menu"
        >
          <AiOutlineBars className="h-6 w-6" />
        </button>
      </div>

      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-64 flex-col border-r shadow-xl transition-transform duration-300 ease-in-out md:translate-x-0 md:shadow-none ${
          isActive ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <div className="flex h-full flex-col">
          <div className="hidden px-4 pb-4 pt-5 md:block">
            <Link
              to="/"
              className="flex flex-col items-center rounded-xl border p-4 transition-all"
              style={{
                backgroundColor: "var(--surface-subtle)",
                borderColor: "var(--line-soft)",
              }}
            >
              <GraduationCap
                aria-label="ScholarStream"
                className="mb-3 h-14 w-14 text-blue-600"
              />

              <span
                className="text-2xl font-extrabold tracking-tight"
                style={{ color: "var(--primary)" }}
              >
                ScholarStream
              </span>

              <span
                className="mt-1 text-center text-xs font-medium"
                style={{ color: "var(--ink-soft)" }}
              >
                Scholarship Management
              </span>
            </Link>
          </div>

          <nav className="flex-1 overflow-y-auto px-1 py-2">
            {role === "admin" && <AdminMenu />}
            {role === "moderator" && <ModeratorMenu />}
            {role === "student" && <StudentMenu />}
            {role === "provider" && <ProviderMenu />}
          </nav>

          <div
            className="border-t px-3 py-4"
            style={{ borderColor: "var(--line)" }}
          >
            <MenuItem
              icon={FcSettings}
              label="Profile"
              address="/dashboard/profile"
            />

            <button
              onClick={toggleTheme}
              className="group mt-1 flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all duration-200"
              style={{ color: "var(--ink-muted)" }}
              aria-label={`Switch to ${
                theme === "dark" ? "light" : "dark"
              } mode`}
            >
              <span className="flex h-5 w-5 items-center justify-center">
                {theme === "dark" ? (
                  <Sun className="h-5 w-5" />
                ) : (
                  <Moon className="h-5 w-5" />
                )}
              </span>

              <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
            </button>

            <button
              onClick={logOut}
              className="group mt-1 flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all duration-200"
              style={{ color: "var(--danger)" }}
            >
              <GrLogout className="h-5 w-5 transition-transform duration-500 group-hover:rotate-180" />

              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {isActive && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] md:hidden"
          onClick={handleToggle}
        />
      )}
    </>
  );
};

export default Sidebar;

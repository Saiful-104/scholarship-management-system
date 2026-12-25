import { useEffect, useState } from "react";

const getInitialTheme = () => {
  if (typeof window === "undefined") return "light";
  const savedTheme = window.localStorage.getItem("scholarhub-theme");
  if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle("dark", theme === "dark");
};

const useTheme = () => {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
    window.localStorage.setItem("scholarhub-theme", theme);
  }, [theme]);

  useEffect(() => {
    const handleThemeChange = (event) => setTheme(event.detail);
    window.addEventListener("scholarhub-theme-change", handleThemeChange);
    return () =>
      window.removeEventListener("scholarhub-theme-change", handleThemeChange);
  }, []);

  return {
    theme,
    toggleTheme: () =>
      setTheme((currentTheme) => {
        const nextTheme = currentTheme === "dark" ? "light" : "dark";
        applyTheme(nextTheme);
        window.localStorage.setItem("scholarhub-theme", nextTheme);
        window.dispatchEvent(
          new CustomEvent("scholarhub-theme-change", { detail: nextTheme }),
        );
        return nextTheme;
      }),
  };
};

export default useTheme;

import { createElement } from "react";
import { NavLink } from "react-router";

const MenuItem = ({ label, address, icon }) => {
  return (
    <NavLink
      to={address}
      end
      className={({ isActive }) =>
        `group relative flex items-center gap-3 px-3.5 py-3 my-1 rounded-xl
        transition-all duration-200 ease-out
        ${
          isActive
            ? "bg-blue-100 text-blue-800 shadow-sm dark:bg-blue-950/60 dark:text-blue-300"
            : "text-gray-600 hover:bg-blue-50 hover:text-blue-700 dark:text-gray-400 dark:hover:bg-blue-950/40 dark:hover:text-blue-300"
        }`
      }
    >
      {createElement(
        icon,
        {
          className: `w-5 h-5 shrink-0 transition-transform duration-200
        group-hover:scale-110`,
        },
      )}

      <span className="font-medium text-sm truncate">{label}</span>
    </NavLink>
  );
};

export default MenuItem;

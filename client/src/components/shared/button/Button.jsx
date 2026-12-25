const Button = ({
  label,
  onClick,
  disabled,
  outline,
  small,
  icon: Icon,
  className = "",
}) => {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`
          relative inline-flex items-center justify-center gap-2
          disabled:opacity-70
          disabled:cursor-not-allowed
          rounded-lg
          hover:opacity-80
          transition
          cursor-pointer
          px-4
          ${className.includes("w-") ? "" : "w-full"}
          ${outline ? "bg-white dark:bg-slate-900" : "bg-blue-600"}
          ${outline ? "border-slate-300 dark:border-slate-700" : "border-blue-600"}
          ${outline ? "text-slate-800 dark:text-slate-100" : "text-white"}
          ${small ? "text-sm" : "text-md"}
          ${small ? "py-1" : "py-3"}
          ${small ? "font-light" : "font-semibold"}
          ${small ? "border" : "border-2"}
          ${outline ? "hover:bg-slate-50 dark:hover:bg-slate-800" : "hover:bg-blue-700"}
          ${className}
        `}
    >
      {Icon && (
        <Icon
          size={24}
          className="
              shrink-0
            "
        />
      )}
      {label}
    </button>
  );
};

export default Button;

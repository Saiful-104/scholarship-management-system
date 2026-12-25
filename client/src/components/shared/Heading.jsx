const Heading = ({ title, subtitle, center }) => {
  return (
    <div className={center ? "text-center" : "text-start"}>
      <div className="text-2xl font-bold">{title}</div>
      <div className="mt-2 text-sm text-[var(--ink-muted)]">{subtitle}</div>
    </div>
  );
};

export default Heading;

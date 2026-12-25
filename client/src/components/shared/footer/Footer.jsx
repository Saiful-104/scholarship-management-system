
import { Link } from "react-router";
import { GraduationCap } from "lucide-react";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const quickLinks = [
    { label: "Home", url: "/" },
    { label: "All Scholarships", url: "/scholarships" },
  ];

  return (
    <footer
      className="
        mt-20
        border-t
        border-gray-200
        dark:border-gray-800
        bg-white
        dark:bg-gray-950
        text-gray-800
        dark:text-white
        transition-colors
        duration-300
      "
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-14">

        {/* ================= MAIN FOOTER ================= */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-12">

          {/* ================= LOGO & DESCRIPTION ================= */}
          <div>
            <div className="flex items-center gap-4 mb-5">

              <div
                className="
                  w-16 h-16
                  rounded-2xl
                  overflow-hidden
                  border
                  border-gray-200
                  dark:border-gray-700
                  shadow-sm
                  bg-gray-100
                  dark:bg-gray-900
                "
              >
                <GraduationCap
                  aria-label="ScholarStream"
                  className="h-full w-full p-2 text-blue-600"
                />
              </div>

              <div>
                <h3
                  className="
                    text-2xl
                    font-extrabold
                    tracking-tight
                    text-gray-900
                    dark:text-white
                  "
                >
                  ScholarStream
                </h3>

                <p
                  className="
                    text-sm
                    font-medium
                    text-lime-600
                    dark:text-lime-400
                  "
                >
                  Empowering Futures
                </p>
              </div>

            </div>

            <p
              className="
                text-sm
                leading-7
                text-gray-500
                dark:text-gray-400
                max-w-sm
              "
            >
              Your trusted platform for discovering and applying to
              scholarships worldwide. Education without limits.
            </p>
          </div>

          {/* ================= QUICK LINKS ================= */}
          <div>
            <h4
              className="
                text-lg
                font-bold
                mb-5
                text-gray-900
                dark:text-white
              "
            >
              Quick Links
            </h4>

            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.url}
                    className="
                      text-sm
                      text-gray-500
                      dark:text-gray-400
                      hover:text-lime-600
                      dark:hover:text-lime-400
                      transition-colors
                      duration-200
                    "
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* ================= BOTTOM BAR ================= */}
        <div
          className="
            mt-12
            pt-7
            border-t
            border-gray-200
            dark:border-gray-800

            flex
            flex-col
            md:flex-row
            items-center
            justify-between
            gap-4
          "
        >
          <p
            className="
              text-xs
              text-gray-400
              dark:text-gray-500
              text-center
              md:text-left
            "
          >
            © {currentYear} ScholarStream. All rights reserved.
          </p>

          <p
            className="
              text-xs
              text-gray-400
              dark:text-gray-500
            "
          >
            Made with ❤️ for students worldwide.
          </p>
        </div>

      </div>
    </footer>
  );
};

export default Footer;

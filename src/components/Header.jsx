import Image from "next/image";
import { useState, useEffect } from "react";
import { Link, useLocation } from "@/lib/router-compat";
import { Menu, X } from "lucide-react";
import { nav, img } from "../data/constants";

function Header() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);

  const { pathname } = useLocation();

  const isHome = pathname === "/";

  useEffect(() => {
    const handleScroll = () => setSolid(window.scrollY > 10);

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", handleKey);

    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Navbar ID to page URL mapping
  const pageRoutes = {
    home: "/",
    about: "/about-gyanjog",
    recognition: "/recognition",
    courses: "/courses",
    videos: "/videos",
    branches: "/branches",
    team: "/team",
    gallery: "/gallery",
    contact: "/contact",
  };

  const isActive = (id) => {
    const route = pageRoutes[id];

    if (id === "home") {
      return pathname === "/";
    }

    if (id === "courses") {
      return pathname.startsWith("/courses");
    }

    if (id === "about") {
      return pathname === "/about-gyanjog";
    }

    if (id === "branches") {
      return pathname === "/branches" || pathname.startsWith("/branches/");
    }

    return pathname === route;
  };

  return (
    <header className={`header${solid || !isHome ? " solid" : ""}`}>
      {/* White brand strip */}
      <div className="brand-bar">
        <div className="wrap brand-bar-inner">
          {/* Left: Skill India */}
          <Image width={673} height={536} sizes="(max-width: 768px) 100vw, 1200px" priority
            className="brand-logo logo-skill"
            src={img("skill-india-logo.webp")}
            alt="Skill India"
          />

          {/* Center: NSDC */}
          {/* <div className="brand-mid"> */}
          <span className="logo-divider" aria-hidden="true"></span>
          <Image width={452} height={252} sizes="(max-width: 768px) 100vw, 1200px" priority
            className="brand-logo logo-nsdc"
            src={img("nsdc_logo.webp")}
            alt="NSDC"
          />
          <span className="logo-divider" aria-hidden="true"></span>

          {/* Right: Gyanjog logo + name + subheading */}
          {/* <div className="brand-right"> */}
          <Link to="/" aria-label="Gyanjog Home" onClick={() => setOpen(false)}>
            <Image width={1439} height={1093} sizes="(max-width: 768px) 100vw, 1200px" priority
              className="brand-logo logo-gyanjog"
              src={img("logo.webp")}
              alt="Gyanjog Institute Logo"
            />
          </Link>
        </div>
        <div className="brand-text">
          <p className="institute-name">
            Gyanjog Institute of Psychology and Spiritual Development
          </p>
          <p className="institute-tagline">
            (Established under The Act 1882, From The Govt. Of West Bengal,
            Training Partner Of National Skill Development Corporation, Govt. of
            India)
          </p>
        </div>
      </div>
      {/* </div> */}

      {/* Blue navbar */}
      <div className="main-navbar">
        <div className="wrap navbar-container">
          <button
            className="burger"
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="main-navigation"
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>

          <nav id="main-navigation" className={`links${open ? " open" : ""}`}>
            {nav.map(([label, id]) => (
              <Link
                key={id}
                className={isActive(id) ? "active" : undefined}
                aria-current={isActive(id) ? "page" : undefined}
                to={pageRoutes[id]}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            ))}

            <Link
              className="btn nav-enquiry"
              to="/contact"
              onClick={() => setOpen(false)}
            >
              Enquire Now
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}

export default Header;

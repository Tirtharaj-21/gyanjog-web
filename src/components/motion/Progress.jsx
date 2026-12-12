import { useEffect, useRef } from "react";

export function Progress() {
  const r = useRef(null);

  useEffect(() => {
    const f = () => {
      const element = r.current;

      // Check whether the DOM element exists
      if (!element) return;

      const h = document.documentElement;

      const scrollHeight = h.scrollHeight - h.clientHeight;

      const progress = scrollHeight > 0 ? h.scrollTop / scrollHeight : 0;

      element.style.transform = `scaleX(${progress})`;
    };

    f();

    window.addEventListener("scroll", f, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", f);
    };
  }, []);

  return <div className="prog" ref={r} aria-hidden="true" />;
}

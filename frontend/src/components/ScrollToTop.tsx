import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToTop() {
  const { pathname } = useLocation();
  // Block body on purpose: newer browsers return a Promise from scrollTo, and an effect
  // must return nothing or a cleanup function, or React crashes on the next route change.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

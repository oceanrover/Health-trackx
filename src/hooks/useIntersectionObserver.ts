import { useEffect, useRef, useState } from 'react';

export function useScrollSentinel() {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const syncScroll = () => {
      setIsScrolled(window.scrollY > 6);
    };
    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });

    const el = sentinelRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          setIsScrolled(!entry.isIntersecting || window.scrollY > 6);
        },
        { threshold: 0 }
      );
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('scroll', syncScroll);
      observer?.disconnect();
    };
  }, []);

  return { sentinelRef, isScrolled };
}

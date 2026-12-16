"use client";

import { useEffect, useState } from "react";

interface TypewriterCarouselProps {
  texts: string[];
  pauseDuration?: number;
  className?: string;
}

export function TypewriterCarousel({
  texts,
  pauseDuration = 6000,
  className = "",
}: TypewriterCarouselProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (texts.length < 2) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % texts.length);
    }, pauseDuration);
    return () => clearInterval(timer);
  }, [texts.length, pauseDuration]);

  return (
    <span className={`${className} inline-block`}>
      {texts[index] ?? ""}
    </span>
  );
}

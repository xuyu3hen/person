"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type GalleryPhoto = {
  id: string;
  url: string;
  caption: string;
};

export function AlbumGallery({ photos }: { photos: GalleryPhoto[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const close = useCallback(() => setActiveIndex(null), []);
  const showPrev = useCallback(() => {
    setActiveIndex((i) =>
      i === null ? null : (i - 1 + photos.length) % photos.length
    );
  }, [photos.length]);
  const showNext = useCallback(() => {
    setActiveIndex((i) => (i === null ? null : (i + 1) % photos.length));
  }, [photos.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, close, showPrev, showNext]);

  const activePhoto = activeIndex === null ? null : photos[activeIndex];

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            className="group relative aspect-square overflow-hidden rounded-[6px] border border-[color:var(--border)] bg-[color:var(--panel)] text-left transition-colors hover:border-[color:var(--border-strong)]"
            onClick={() => setActiveIndex(index)}
          >
            <Image
              src={photo.url}
              alt={photo.caption || "照片"}
              fill
              unoptimized
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
              className="object-cover"
            />
            {photo.caption ? (
              <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-3 pb-2 pt-8 text-[11.5px] text-white/90">
                {photo.caption}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {activePhoto && activeIndex !== null ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 sm:p-8"
          onClick={close}
        >
          <div
            className="relative flex max-h-full w-full max-w-5xl flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={activePhoto.url}
              alt={activePhoto.caption || "照片"}
              width={1600}
              height={1600}
              unoptimized
              className="max-h-[78vh] w-auto max-w-full rounded-[4px] object-contain"
            />
            <div className="flex items-center gap-3 font-mono text-[11px] text-white/70">
              <span>
                {activeIndex + 1} / {photos.length}
              </span>
              {activePhoto.caption ? <span>{activePhoto.caption}</span> : null}
            </div>
          </div>

          {photos.length > 1 ? (
            <>
              <button
                type="button"
                className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[4px] border border-white/20 text-white transition-colors hover:bg-white/10 sm:left-6"
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
                aria-label="上一张"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[4px] border border-white/20 text-white transition-colors hover:bg-white/10 sm:right-6"
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
                aria-label="下一张"
              >
                <ChevronRight size={18} />
              </button>
            </>
          ) : null}

          <button
            type="button"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/20 text-white transition-colors hover:bg-white/10"
            onClick={close}
            aria-label="关闭"
          >
            <X size={17} />
          </button>
        </div>
      ) : null}
    </>
  );
}

'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export function ProductGallery({ images }: { images: string[] }) {
  const list = images.length > 0 ? images : ['/logo-icon.png']
  const [active, setActive] = useState(0)
  const current = Math.min(active, list.length - 1)

  const go = (dir: 1 | -1) => setActive((i) => (i + dir + list.length) % list.length)

  return (
    <div className="flex flex-col-reverse gap-4 lg:flex-row lg:gap-6">
      {/* Thumbnails: horizontal swipe row on mobile, vertical rail on lg */}
      <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-thin lg:flex-col lg:w-16 lg:shrink-0 lg:overflow-x-hidden lg:overflow-y-auto lg:pb-0">
        {list.map((src, i) => (
          <button
            key={`${src}-${i}`}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`View image ${i + 1} of ${list.length}`}
            aria-current={i === current ? 'true' : undefined}
            className={`aspect-[3/4] w-14 shrink-0 overflow-hidden bg-secondary/60 ring-1 transition-colors lg:w-full ${
              i === current ? 'ring-gold' : 'ring-border/60 hover:ring-gold/60'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={`Sri Vrinda ensemble, view ${i + 1} of ${list.length}`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </button>
        ))}
      </div>

      {/* Main image with hover zoom and mobile prev/next controls */}
      <div className="group relative aspect-[3/4] flex-1 overflow-hidden bg-secondary/60">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={list[current]}
          alt={`Sri Vrinda ensemble, view ${current + 1} of ${list.length}`}
          className="img-zoom h-full w-full object-cover"
        />
        {list.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-background/90 text-ink shadow-sm transition-colors hover:bg-ink hover:text-white lg:hidden"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next image"
              className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-background/90 text-ink shadow-sm transition-colors hover:bg-ink hover:text-white lg:hidden"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

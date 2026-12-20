"use client";

import Image from "next/image";
import { useCatalog } from "@/context/CatalogContext";
import { useFormatPrice } from "@/hooks/useFormatPrice";

export default function Hero() {
  const { featuredDeal } = useCatalog();
  const formatPrice = useFormatPrice();

  return (
    <section className="mx-auto w-full max-w-content px-4 pt-6 sm:px-6 sm:pt-8">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-accent via-accent to-accent-strong p-6 text-accent-foreground shadow-card sm:p-10 lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10">
        <div className="relative z-10">
          <p className="inline-flex rounded-pill bg-accent-foreground/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
            Fresh &middot; Fast &middot; Local
          </p>
          <h1 className="mt-5 max-w-xl text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Big flavour. Zero wait.
          </h1>
          <p className="mt-4 max-w-lg text-base text-accent-foreground/90 sm:text-lg">
            Smash burgers, stone-baked pizzas, loaded sides, and cold shakes
            made fresh at {featuredDeal ? "FastBite" : "our kitchen"} and
            delivered hot to your door.
          </p>

          {featuredDeal ? (
            <p className="mt-4 text-sm font-semibold text-accent-foreground">
              Today&apos;s pick: {featuredDeal.name} for{" "}
              {formatPrice(featuredDeal.basePrice)}
            </p>
          ) : null}

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#menu"
              className="inline-flex min-h-11 items-center justify-center rounded-pill bg-accent-foreground px-6 py-2.5 text-sm font-bold text-accent transition hover:bg-background"
            >
              Order Now
            </a>
            <a
              href="#menu"
              className="inline-flex min-h-11 items-center justify-center rounded-pill border border-accent-foreground/40 px-6 py-2.5 text-sm font-bold text-accent-foreground transition hover:bg-accent-foreground/10"
            >
              Explore Menu
            </a>
          </div>
        </div>

        <div id="deal" className="relative mt-8 lg:mt-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] border border-accent-foreground/20 bg-accent-foreground/10 shadow-dialog">
            {featuredDeal ? (
              <Image
                src={featuredDeal.imageUrl}
                alt={featuredDeal.name}
                width={800}
                height={600}
                unoptimized
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>
          {featuredDeal ? (
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 rounded-card bg-surface/95 px-4 py-3 text-text shadow-card backdrop-blur sm:left-5 sm:right-auto sm:min-w-64">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-accent">
                  Featured deal
                </p>
                <p className="text-sm font-bold">{featuredDeal.name}</p>
              </div>
              <p className="whitespace-nowrap text-base font-black text-text">
                {formatPrice(featuredDeal.basePrice)}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

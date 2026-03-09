import Link from "next/link";
import { ArrowRight, Box, Sparkles, Layers } from "lucide-react";

export default function HomePage() {
  return (
    <div className="relative">
      {/* ─── Hero ─── */}
      <section className="relative flex min-h-[85vh] items-center justify-center overflow-hidden">
        {/* Gradient backdrop */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(167,139,250,0.12),transparent_70%)]" />

        <div className="relative z-10 mx-auto max-w-3xl px-6 text-center">
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur-sm">
            <Sparkles className="h-3 w-3 text-primary" />
            Premium Digital Asset Marketplace
          </p>

          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Studio-Grade{" "}
            <span className="bg-gradient-to-r from-primary to-violet-300 bg-clip-text text-transparent">
              3D Assets
            </span>{" "}
            &amp; VFX
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            Curated high-poly models, cinematic VFX filters, PBR textures, and
            HDRI environments — ready for production.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-md transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              Explore Gallery
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/gallery?category=3d-model"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-5 py-2.5 text-sm font-medium text-foreground backdrop-blur-sm transition-colors hover:bg-secondary"
            >
              <Box className="h-4 w-4" />
              Browse 3D Models
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Feature highlights ─── */}
      <section className="mx-auto max-w-5xl px-6 pb-24">
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            {
              icon: <Box className="h-6 w-6" />,
              title: "High-Poly Models",
              desc: "Game-ready & cinematic 3D assets with real-time preview.",
            },
            {
              icon: <Sparkles className="h-6 w-6" />,
              title: "VFX Filters",
              desc: "Production-grade visual effects, compositing templates.",
            },
            {
              icon: <Layers className="h-6 w-6" />,
              title: "PBR Textures",
              desc: "Tiling textures & HDRI environments at 4K+ resolution.",
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className="rounded-xl border border-border bg-card/50 p-6 transition-colors hover:border-primary/30"
            >
              <div className="mb-3 inline-flex rounded-lg bg-primary/10 p-2.5 text-primary">
                {feat.icon}
              </div>
              <h3 className="text-sm font-semibold">{feat.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

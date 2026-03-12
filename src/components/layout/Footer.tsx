"use client";

import Link from "next/link";
import { Box } from "lucide-react";
import { useCategories } from "@/hooks/useCategories";

export function Footer() {
  const { categories } = useCategories();

  return (
    <footer className="border-t border-border bg-card/50">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link href="/" className="flex items-center gap-2 mb-3">
              <Box className="h-5 w-5 text-primary" />
              <span className="font-bold tracking-tight">
                Poly<span className="text-primary">Vault</span>
              </span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Premium digital assets for creative professionals.
            </p>
          </div>

          {/* Browse */}
          <div>
            <h4 className="mb-3 text-sm font-semibold">Browse</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/gallery" className="hover:text-foreground transition-colors">All Assets</Link></li>
              {categories.slice(0, 5).map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/gallery?category=${cat.slug}`} className="hover:text-foreground transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="mb-3 text-sm font-semibold">Company</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/about" className="hover:text-foreground transition-colors">About</Link></li>
              <li><Link href="/license" className="hover:text-foreground transition-colors">Licensing</Link></li>
              <li><Link href="/contact" className="hover:text-foreground transition-colors">Contact</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="mb-3 text-sm font-semibold">Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} PolyVault. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

import { cn, formatPrice } from "@/lib/utils";

interface PriceTagProps {
  cents: number;
  currency?: string;
  className?: string;
}

export function PriceTag({ cents, currency = "USD", className }: PriceTagProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-primary/10 px-2.5 py-1 text-sm font-bold text-primary",
        className
      )}
    >
      {formatPrice(cents, currency)}
    </span>
  );
}

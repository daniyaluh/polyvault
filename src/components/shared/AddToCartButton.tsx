"use client";

import { ShoppingCart, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/useCart";
import type { Asset } from "@/types";

interface AddToCartButtonProps {
  asset: Asset;
  className?: string;
}

export function AddToCartButton({ asset, className }: AddToCartButtonProps) {
  const { addItem, isInCart } = useCart();
  const inCart = isInCart(asset.id);

  return (
    <Button
      variant="outline"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!inCart) addItem(asset);
      }}
      disabled={inCart}
      className={className}
    >
      {inCart ? (
        <>
          <Check className="mr-2 h-4 w-4" />
          In Cart
        </>
      ) : (
        <>
          <ShoppingCart className="mr-2 h-4 w-4" />
          Add to Cart
        </>
      )}
    </Button>
  );
}

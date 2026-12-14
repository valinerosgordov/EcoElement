type ProductPricing = {
  price: number | null;
  discountPrice?: number | null;
  packagePrice?: number | null;
};

const packagePrice = (product: ProductPricing) =>
  product.packagePrice != null && product.packagePrice > 0 ? product.packagePrice : 0;

export function regularPrice(product: ProductPricing): number | null {
  return product.price == null ? null : product.price + packagePrice(product);
}

/** Price charged for one item, including its configured packaging fee. */
export function sellingPrice(product: ProductPricing): number | null {
  return product.discountPrice != null && product.discountPrice > 0 ? product.discountPrice : product.price;
}

export function cartPackagingPrice(items: { product: ProductPricing }[]): number {
  return items.reduce((highest, item) => Math.max(highest, packagePrice(item.product)), 0);
}

export function cartProductsSubtotal(items: { product: ProductPricing; quantity: number }[]): number {
  return items.reduce((sum, item) => sum + (sellingPrice(item.product) ?? 0) * item.quantity, 0);
}

export function cartTotal(items: { product: ProductPricing; quantity: number }[]): number {
  return cartProductsSubtotal(items) + cartPackagingPrice(items);
}

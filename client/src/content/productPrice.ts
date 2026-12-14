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
  const productPrice = product.discountPrice != null && product.discountPrice > 0
    ? product.discountPrice
    : product.price;
  return productPrice == null ? null : productPrice + packagePrice(product);
}

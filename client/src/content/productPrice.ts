export function sellingPrice(product: { price: number | null; discountPrice?: number | null }): number | null {
  return product.discountPrice != null && product.discountPrice > 0 ? product.discountPrice : product.price;
}

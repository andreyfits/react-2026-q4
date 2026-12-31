/** Domain model — the app never sees the API's payload shape outside core/api. */

export interface Product {
  id: number;
  title: string;
  price: number;
  category: string;
  image: string;
  rating: number;
}

/** A cart line embeds a product snapshot — name/price are fixed at add-time. */
export interface CartLine {
  product: Product;
  quantity: number;
}

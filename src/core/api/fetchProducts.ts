import type { Product } from '../types.ts';
import type { ProductDto } from './fakeStore.dto.ts';

const API_BASE = 'https://fakestoreapi.com';

function toProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    title: dto.title,
    price: dto.price,
    category: dto.category,
    image: dto.image,
    rating: dto.rating.rate,
  };
}

/** Fetches the full product catalog. The API has no pagination — one shot, ~20 items. */
export async function fetchProducts(signal?: AbortSignal): Promise<Product[]> {
  const response = await fetch(`${API_BASE}/products`, { signal });
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  const data = (await response.json()) as ProductDto[];
  return data.map(toProduct);
}

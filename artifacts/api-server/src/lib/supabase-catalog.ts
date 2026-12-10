import { ListProductsResponse, type Product, type ProductList } from "@workspace/api-zod";

const productTable = "snow_nest_products";

export class SupabaseCatalogError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "SupabaseCatalogError";
  }
}

export async function fetchSupabaseProducts(): Promise<Product[]> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    throw new SupabaseCatalogError("Supabase catalog secrets are not configured");
  }

  let endpoint: URL;
  try {
    endpoint = new URL(`/rest/v1/${productTable}`, supabaseUrl);
  } catch {
    throw new SupabaseCatalogError("Supabase URL is invalid");
  }

  endpoint.searchParams.set("select", "id,name,category,price,color,detail");
  endpoint.searchParams.set("is_active", "eq.true");
  endpoint.searchParams.set("order", "sort_order.asc,name.asc");

  let response: Response;
  try {
    response = await fetch(endpoint, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new SupabaseCatalogError("Supabase catalog request failed");
  }

  if (!response.ok) {
    throw new SupabaseCatalogError("Supabase catalog request was rejected", response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new SupabaseCatalogError("Supabase returned invalid catalog data");
  }

  if (!Array.isArray(payload)) {
    throw new SupabaseCatalogError("Supabase returned an invalid catalog shape");
  }

  const normalized = payload.map((entry) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      throw new SupabaseCatalogError("Supabase returned an invalid product");
    }

    const product = entry as Record<string, unknown>;
    return {
      ...product,
      price: typeof product.price === "number" ? product.price : Number(product.price),
    };
  });

  try {
    return ListProductsResponse.parse(normalized);
  } catch {
    throw new SupabaseCatalogError("Supabase product data does not match the Snow Nest catalog");
  }
}

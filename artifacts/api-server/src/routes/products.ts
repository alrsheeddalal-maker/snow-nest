import { Router, type IRouter } from "express";
import { ListProductsResponse } from "@workspace/api-zod";
import { fetchSupabaseProducts, SupabaseCatalogError } from "../lib/supabase-catalog";

const router: IRouter = Router();

router.get("/products", async (req, res): Promise<void> => {
  try {
    const products = ListProductsResponse.parse(await fetchSupabaseProducts());
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    res.json(products);
  } catch (error) {
    const status = error instanceof SupabaseCatalogError ? error.status : undefined;
    req.log.warn({ supabaseStatus: status }, "Snow Nest product catalog is unavailable");
    res.status(503).json({
      error: "The product catalog is unavailable. Confirm the Supabase table setup and try again.",
    });
  }
});

export default router;

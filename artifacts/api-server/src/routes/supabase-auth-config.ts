import { Router, type IRouter } from "express";
import { GetSupabaseAuthConfigResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/auth/config", (req, res): void => {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    req.log.warn("Supabase Auth client configuration is unavailable");
    res.status(503).json({ error: "Supabase Auth is not configured." });
    return;
  }

  try {
    const config = GetSupabaseAuthConfigResponse.parse({ url, anonKey });
    // The anon key is intended for browser clients; RLS protects database data.
    // Never add a Supabase service-role key to this response.
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(config);
  } catch {
    req.log.warn("Supabase Auth client configuration is invalid");
    res.status(503).json({ error: "Supabase Auth is not configured." });
  }
});

export default router;

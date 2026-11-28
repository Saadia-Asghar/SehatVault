import { createClient } from "@supabase/supabase-js";
import { clientIp, demoLoginLimiter, requireRate } from "@/lib/ratelimit";
import { HttpError, handle } from "@/lib/server";

const UNAVAILABLE = "Demo is not available right now.";

export const POST = handle(async (req) => {
  if (process.env.DEMO_MODE !== "true") throw new HttpError(404, "Not found");
  requireRate(demoLoginLimiter, `demo-login:${clientIp(req)}`);

  try {
    const { data, error } = await createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    ).auth.signInWithPassword({
      email: process.env.DEMO_EMAIL ?? "",
      password: process.env.DEMO_PASSWORD ?? "",
    });

    if (error || !data.session) {
      console.error("Demo login failed", error ?? new Error("Supabase returned no session"));
      return Response.json({ error: UNAVAILABLE }, { status: 503 });
    }

    return Response.json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
  } catch (error) {
    console.error("Demo login failed", error);
    return Response.json({ error: UNAVAILABLE }, { status: 503 });
  }
});

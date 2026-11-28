import { z } from "zod";
import { handle, requireUser, HttpError } from "@/lib/server";
import { doctorRegistrationLimiter, requireRate } from "@/lib/ratelimit";

const field = (max: number) =>
  z.string()
    .transform((value) => value.replace(/[\u0000-\u001f\u007f-\u009f]/g, "").trim())
    .pipe(z.string().min(1).max(max));

const Body = z.object({
  full_name: field(120),
  license_number: field(80),
  specialty: field(120),
  facility: field(160),
});

export const POST = handle(async (req) => {
  const ctx = await requireUser(req);
  requireRate(doctorRegistrationLimiter, ctx.userId);

  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) throw new HttpError(400, "Please check the doctor registration fields");

  const { error } = await ctx.db.from("doctors").insert({
    user_id: ctx.userId,
    ...parsed.data,
    status: "pending",
  });
  if (error) throw new HttpError(500, error.message);

  return Response.json({ status: "pending" }, { status: 201 });
});

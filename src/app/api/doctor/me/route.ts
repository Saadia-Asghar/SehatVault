import { handle, requireUser, HttpError, errorMessage } from "@/lib/server";
import { chain } from "@/lib/chain";
import { doctorChainId, type Hex } from "@/lib/hash";

export const GET = handle(async (req) => {
  const ctx = await requireUser(req);
  const { data: doctor, error } = await ctx.db
    .from("doctors")
    .select("status,doctor_chain_id")
    .eq("user_id", ctx.userId)
    .maybeSingle();
  if (error) throw new HttpError(500, error.message);

  let chainVerified = false;
  if (doctor?.status === "verified" && doctor.doctor_chain_id) {
    const expectedId = doctorChainId(ctx.userId);
    if (doctor.doctor_chain_id.toLowerCase() === expectedId.toLowerCase()) {
      try {
        chainVerified = await chain.isDoctorVerified(doctor.doctor_chain_id as Hex);
      } catch (e) {
        console.error("doctor status chain check failed", errorMessage(e));
        throw new HttpError(503, "Could not confirm doctor verification.");
      }
    }
  }

  return Response.json(
    { status: doctor?.status ?? null, chain_verified: chainVerified },
    { headers: { "cache-control": "no-store" } },
  );
});

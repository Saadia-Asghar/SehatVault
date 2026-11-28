import { handle, requireAdmin, requireUser, HttpError, errorMessage } from "@/lib/server";
import { chain } from "@/lib/chain";
import { doctorChainId } from "@/lib/hash";
import { parseId } from "@/lib/validate";

export const POST = handle<{ params: Promise<{ userId: string }> }>(async (req, { params }) => {
  const ctx = await requireUser(req);
  requireAdmin(ctx);
  const userId = parseId((await params).userId);

  const { data: doctor, error: doctorError } = await ctx.db
    .from("doctors")
    .select("user_id,status")
    .eq("user_id", userId)
    .maybeSingle();
  if (doctorError) throw new HttpError(500, doctorError.message);
  if (!doctor) throw new HttpError(404, "Doctor not found");
  if (doctor.status !== "pending") throw new HttpError(409, "Doctor is not pending");

  const doctorId = doctorChainId(userId);
  let tx: string;
  try {
    tx = await chain.registerDoctor(doctorId);
  } catch (e) {
    console.error("doctor registration on-chain failed", errorMessage(e));
    throw new HttpError(502, "Could not verify doctor. Please try again.");
  }

  const { data: updated, error: updateError } = await ctx.db
    .from("doctors")
    .update({ status: "verified", doctor_chain_id: doctorId, tx_hash: tx })
    .eq("user_id", userId)
    .eq("status", "pending")
    .select("user_id")
    .maybeSingle();
  if (updateError) throw new HttpError(500, updateError.message);
  if (!updated) throw new HttpError(409, "Doctor status changed");

  return Response.json({ status: "verified", doctor_chain_id: doctorId, tx_hash: tx });
});

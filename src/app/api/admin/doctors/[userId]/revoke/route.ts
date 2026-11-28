import { handle, requireAdmin, requireUser, HttpError, errorMessage } from "@/lib/server";
import { chain } from "@/lib/chain";
import { doctorChainId, type Hex } from "@/lib/hash";
import { parseId } from "@/lib/validate";

export const POST = handle<{ params: Promise<{ userId: string }> }>(async (req, { params }) => {
  const ctx = await requireUser(req);
  requireAdmin(ctx);
  const userId = parseId((await params).userId);

  const { data: doctor, error: doctorError } = await ctx.db
    .from("doctors")
    .select("user_id,status,doctor_chain_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (doctorError) throw new HttpError(500, doctorError.message);
  if (
    !doctor ||
    (doctor.status !== "verified" && (doctor.status !== "rejected" || !doctor.doctor_chain_id))
  ) {
    throw new HttpError(404, "Verified doctor not found");
  }

  const doctorId = (doctor.doctor_chain_id ?? doctorChainId(userId)) as Hex;
  const { data: updated, error: updateError } = await ctx.db
    .from("doctors")
    .update({ status: "rejected", doctor_chain_id: doctorId })
    .eq("user_id", userId)
    .neq("status", "pending")
    .select("user_id")
    .maybeSingle();
  if (updateError) throw new HttpError(500, updateError.message);
  if (!updated) throw new HttpError(409, "Doctor status changed");

  try {
    const tx = await chain.revokeDoctor(doctorId);
    return Response.json({ status: "rejected", tx_hash: tx });
  } catch (e) {
    console.error("doctor revocation on-chain failed", errorMessage(e));
    throw new HttpError(502, "Could not revoke doctor. Please try again.");
  }
});

import { handle, HttpError } from "@/lib/server";

export const GET = handle(async () => {
  if (process.env.DEMO_MODE !== "true") throw new HttpError(404, "Not found");
  return Response.json({ enabled: true });
});

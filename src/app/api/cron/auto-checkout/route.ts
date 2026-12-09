import { notifyMissedCheckoutRecords } from "@/lib/missed-checkout-notify";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const missedCheckOutCount = await notifyMissedCheckoutRecords();

  return Response.json({
    success: true,
    missedCheckOutCount,
  });
}

import { notifyMissedCheckoutRecords } from "@/lib/attendance/missed-checkout-notify";
import { CACHE_TAGS, expireTagFromHandler } from "@/lib/infra/cache-tags";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const missedCheckOutCount = await notifyMissedCheckoutRecords();
  if (missedCheckOutCount > 0) {
    expireTagFromHandler(CACHE_TAGS.notificationsAll);
  }

  return Response.json({
    success: true,
    missedCheckOutCount,
  });
}

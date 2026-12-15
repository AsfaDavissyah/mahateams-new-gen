import { materializeDailyAlpha } from "@/lib/attendance/attendance-alpha";
import { CACHE_TAGS, expireTagFromHandler } from "@/lib/infra/cache-tags";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return Response.json({ success: false }, { status: 401 });
  }

  const result = await materializeDailyAlpha();
  if (result.createdCount > 0) {
    expireTagFromHandler(CACHE_TAGS.userSessions);
  }

  return Response.json({ success: true, ...result });
}

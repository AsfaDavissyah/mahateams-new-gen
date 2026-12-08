"use client";

import { useState, useTransition } from "react";
import { Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { broadcastAnnouncementAction } from "../actions";
import { getErrorMessage } from "./admin-dashboard-types";

export function AnnouncementForm() {
  const [isPending, startTransition] = useTransition();
  const [announcementMsg, setAnnouncementMsg] = useState("");
  const [broadcastErr, setBroadcastErr] = useState("");
  const [broadcastSucc, setBroadcastSucc] = useState("");

  function handleBroadcast() {
    if (!announcementMsg.trim()) return;
    setBroadcastErr("");
    setBroadcastSucc("");
    startTransition(async () => {
      try {
        const res = await broadcastAnnouncementAction(announcementMsg);
        if (res.success) {
          setBroadcastSucc(res.message);
          setAnnouncementMsg("");
          setTimeout(() => setBroadcastSucc(""), 3000);
        }
      } catch (err: unknown) {
        setBroadcastErr(getErrorMessage(err, "Failed to broadcast announcement."));
      }
    });
  }

  return (
    <Card className="shadow-none flex flex-col justify-between">
      <div>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5">
            <Megaphone className="size-4 text-blue-700 dark:text-blue-400" />
            Broadcast Announcement
          </CardTitle>
          <CardDescription className="text-xs text-zinc-500">
            Send a quick message to every member dashboard in your studio.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            placeholder="Write a studio announcement..."
            className="min-h-20 text-xs resize-none"
            value={announcementMsg}
            onChange={(e) => setAnnouncementMsg(e.target.value)}
          />
          {broadcastErr && <p className="text-[10px] text-red-600">{broadcastErr}</p>}
          {broadcastSucc && <p className="text-[10px] text-emerald-600 font-semibold">{broadcastSucc}</p>}
        </CardContent>
      </div>
      <CardContent className="pt-0 flex justify-end">
        <Button size="sm" className="w-full text-xs" onClick={handleBroadcast} disabled={isPending || !announcementMsg.trim()}>
          {isPending ? <LoadingSpinner size={14} className="mr-1.5" /> : null}
          Broadcast Message
        </Button>
      </CardContent>
    </Card>
  );
}

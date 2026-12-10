"use client";

import React, { useEffect, useState } from "react";
import { Paperclip, FileText, ExternalLink, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type Props = {
  url: string | null;
  label?: string;
};

type LoadedAttachment = {
  srcUrl: string;
  mimeType: string;
  isObjectUrl: boolean;
};

export function AttachmentViewer({ url, label = "View File" }: Props) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<LoadedAttachment | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (loaded?.isObjectUrl) {
        URL.revokeObjectURL(loaded.srcUrl);
      }
    };
  }, [loaded]);

  if (!url) {
    return <span className="text-xs text-zinc-400">-</span>;
  }

  const isInlineDataUrl = url.startsWith("data:");

  const ensureLoaded = async () => {
    if (isInlineDataUrl || loaded || loading) return;
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to load attachment (${response.status})`);
      }
      const mimeType = response.headers.get("content-type") || "application/octet-stream";
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      setLoaded({ srcUrl: objectUrl, mimeType, isObjectUrl: true });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load attachment.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = () => {
    setOpen(true);
    void ensureLoaded();
  };

  const handleOpenNewTab = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isInlineDataUrl) {
      window.open(url, "_blank");
      return;
    }

    try {
      const parts = url.split(";base64,");
      const contentType = parts[0].replace("data:", "") || "application/octet-stream";
      const base64Data = parts[1] || "";
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const blob = new Blob([new Uint8Array(byteNumbers)], { type: contentType });
      window.open(URL.createObjectURL(blob), "_blank");
    } catch {
      window.open(url, "_blank");
    }
  };

  const previewUrl = isInlineDataUrl ? url : loaded?.srcUrl ?? null;
  const isImage = isInlineDataUrl
    ? url.startsWith("data:image/")
    : Boolean(loaded?.mimeType.startsWith("image/"));
  const isPdf = isInlineDataUrl
    ? url.startsWith("data:application/pdf")
    : Boolean(loaded?.mimeType.includes("application/pdf"));

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:underline font-medium cursor-pointer"
      >
        <Paperclip className="size-3" />
        {label}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-6 font-sans">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
              <Paperclip className="size-4 text-blue-600 dark:text-blue-400" />
              Attachment Preview
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Supporting document attached to this request.
            </DialogDescription>
          </DialogHeader>

          <div className="my-2 min-h-[250px] max-h-[65vh] overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex flex-col items-center justify-center p-4">
            {loading ? (
              <div className="flex flex-col items-center gap-2 py-8 text-xs text-zinc-500">
                <LoadingSpinner size={18} />
                <span>Loading attachment...</span>
              </div>
            ) : loadError ? (
              <div className="flex flex-col items-center gap-2 py-6 text-xs text-red-600 dark:text-red-400 text-center">
                <AlertCircle className="size-6" />
                <span>{loadError}</span>
              </div>
            ) : previewUrl && isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Attachment Preview"
                className="max-h-[55vh] w-auto object-contain rounded shadow-sm"
              />
            ) : previewUrl && isPdf ? (
              <iframe
                src={previewUrl}
                title="PDF Document Preview"
                className="w-full h-[55vh] rounded border-0"
              />
            ) : (
              <div className="text-center p-6 space-y-3">
                <FileText className="size-12 text-zinc-400 mx-auto" />
                <p className="text-sm text-zinc-600 dark:text-zinc-400 font-medium">
                  Document attached. Use the button below to open in a new tab.
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-900">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenNewTab}
              className="text-xs flex items-center gap-1.5"
            >
              <ExternalLink className="size-3.5" />
              Open in New Tab
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

import { AlertCircle } from "lucide-react";

/** Error state inline (F5.4). Retry hooking ke F8 error boundary. */
export function ErrorState({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <AlertCircle className="size-8 text-red-400 dark:text-red-500" />
      <p className="max-w-sm text-sm text-zinc-600 dark:text-zinc-300">{message}</p>
      {retry && (
        <button
          type="button"
          onClick={retry}
          className="text-sm font-medium text-blue-700 hover:underline dark:text-blue-400"
        >
          Coba lagi
        </button>
      )}
    </div>
  );
}

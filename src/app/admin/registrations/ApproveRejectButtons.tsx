"use client";

import { useState, useTransition } from "react";
import { approveParticipant, rejectParticipant } from "@/lib/auth/admin-actions";
import { Loader2, Check, X } from "lucide-react";

export function ApproveRejectButtons({
  participantId,
}: {
  participantId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleApprove() {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await approveParticipant(participantId);
      if (result.error) {
        setError(result.error);
      } else {
        setMessage(`Approved${result.dewelId ? ` — ${result.dewelId}` : ""}`);
      }
    });
  }

  function handleReject() {
    const reason = window.prompt("Rejection reason (optional):") ?? "";
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await rejectParticipant(participantId, reason);
      if (result.error) {
        setError(result.error);
      } else {
        setMessage("Rejected");
      }
    });
  }

  if (message) {
    return (
      <span className="text-sm font-medium text-dewel-primary">{message}</span>
    );
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {error && (
        <span className="text-xs text-red-600 max-w-[120px] truncate" title={error}>
          {error}
        </span>
      )}
      <button
        type="button"
        onClick={handleApprove}
        disabled={isPending}
        className="inline-flex items-center gap-1 rounded-md bg-dewel-primary px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-dewel-primary-800 disabled:opacity-50"
      >
        {isPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Check className="h-3.5 w-3.5" />
        )}
        Approve
      </button>
      <button
        type="button"
        onClick={handleReject}
        disabled={isPending}
        className="inline-flex items-center gap-1 rounded-md border border-dewel-neutral-300 px-2.5 py-1.5 text-xs font-semibold text-dewel-neutral-700 hover:bg-dewel-neutral-50 disabled:opacity-50"
      >
        <X className="h-3.5 w-3.5" />
        Reject
      </button>
    </div>
  );
}

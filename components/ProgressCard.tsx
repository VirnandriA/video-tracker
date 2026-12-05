"use client";

import { CheckCircle2, Film, Hourglass } from "lucide-react";
import { formatMmSs } from "@/lib/videoTakes";

type ProgressCardProps = {
  collectedSeconds: number;
  targetMinutes: number;
  takesCount: number;
};

export default function ProgressCard({
  collectedSeconds,
  targetMinutes,
  takesCount,
}: ProgressCardProps) {
  const targetSeconds = Math.max(0, Math.round(targetMinutes * 60));
  const remainingSeconds = Math.max(0, targetSeconds - collectedSeconds);
  const rawPercent =
    targetSeconds > 0 ? (collectedSeconds / targetSeconds) * 100 : 0;
  const barWidthPercent = Math.min(100, Math.max(0, rawPercent));
  const displayPercent = Math.round(rawPercent);
  const isTargetReached = targetSeconds > 0 && collectedSeconds >= targetSeconds;

  return (
    <section
      aria-label="Progres durasi video shift aktif"
      className="rounded-xl border border-zinc-800 bg-zinc-900 p-4"
    >
      {/* Header Label & Persentase */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          Progres Video Shift
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
            isTargetReached
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
              : "border-blue-500/30 bg-blue-500/10 text-blue-400"
          }`}
        >
          {isTargetReached && <CheckCircle2 className="h-3.5 w-3.5" />}
          {displayPercent}%
        </span>
      </div>

      {/* Angka Utama: Total Terkumpul (mm:ss) vs Target */}
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-1.5 tabular-nums">
          <span
            className={`text-3xl font-bold tracking-tight ${
              isTargetReached ? "text-emerald-400" : "text-zinc-50"
            }`}
          >
            {formatMmSs(collectedSeconds)}
          </span>
          <span className="text-sm font-medium text-zinc-400">
            / {formatMmSs(targetSeconds)} ({targetMinutes} mnt)
          </span>
        </div>
      </div>

      {/* Progress Bar Visual */}
      <div
        role="progressbar"
        aria-valuenow={ Math.min(100, displayPercent) }
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3.5 h-3 w-full overflow-hidden rounded-full bg-zinc-800"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isTargetReached ? "bg-emerald-500" : "bg-blue-600"
          }`}
          style={{ width: `${barWidthPercent}%` }}
        />
      </div>

      {/* Info Ringkas Bawah: Sisa Target & Total Take */}
      <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-zinc-800/80 pt-3">
        <div className="flex items-center gap-2">
          <Hourglass
            className={`h-4 w-4 shrink-0 ${
              isTargetReached ? "text-emerald-400" : "text-zinc-400"
            }`}
          />
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wider text-zinc-400">
              Sisa Target
            </p>
            <p
              className={`truncate text-sm font-semibold tabular-nums ${
                isTargetReached ? "text-emerald-400" : "text-zinc-50"
              }`}
            >
              {isTargetReached
                ? "00:00 (Tercapai)"
                : formatMmSs(remainingSeconds)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Film className="h-4 w-4 shrink-0 text-zinc-400" />
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wider text-zinc-400">
              Total Take
            </p>
            <p className="truncate text-sm font-semibold tabular-nums text-zinc-50">
              {takesCount} Take
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

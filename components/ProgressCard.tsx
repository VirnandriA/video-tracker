"use client";

import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Check, CheckCircle2, Copy, Film, Hourglass } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { formatShiftDateLabel } from "@/lib/shifts";
import { formatMmSs } from "@/lib/videoTakes";

type ProgressCardProps = {
  shiftId: string;
  shiftDate: string;
  shiftNumber: number;
  workHours: number;
  taskName: string | null;
  collectedSeconds: number;
  targetMinutes: number;
  takesCount: number;
};

const RING_SIZE = 72;
const RING_STROKE = 6;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function ProgressCard({
  shiftId,
  shiftDate,
  shiftNumber,
  workHours,
  taskName,
  collectedSeconds,
  targetMinutes,
  takesCount,
}: ProgressCardProps) {
  const [copied, setCopied] = useState(false);

  const targetSeconds = Math.max(0, Math.round(targetMinutes * 60));
  const remainingSeconds = Math.max(0, targetSeconds - collectedSeconds);
  const rawPercent =
    targetSeconds > 0 ? (collectedSeconds / targetSeconds) * 100 : 0;
  const clampedPercent = Math.min(100, Math.max(0, rawPercent));
  const displayPercent = Math.round(rawPercent);
  const isTargetReached = targetSeconds > 0 && collectedSeconds >= targetSeconds;

  const strokeDashoffset =
    RING_CIRCUMFERENCE - (clampedPercent / 100) * RING_CIRCUMFERENCE;

  const prevTargetStateRef = useRef<{
    shiftId: string;
    reached: boolean;
  } | null>(null);

  useEffect(() => {
    const prev = prevTargetStateRef.current;

    if (!prev || prev.shiftId !== shiftId) {
      prevTargetStateRef.current = { shiftId, reached: isTargetReached };
      return;
    }

    if (!prev.reached && isTargetReached) {
      void confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.65 },
      });
    }

    prevTargetStateRef.current = { shiftId, reached: isTargetReached };
  }, [shiftId, isTargetReached]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopyReport = async () => {
    triggerHaptic();
    const formattedDate = formatShiftDateLabel(shiftDate);
    const statusText = isTargetReached
      ? `Tercapai (${displayPercent}%) ✅`
      : `Belum Tercapai (${displayPercent}%)`;

    const reportText = [
      "Laporan Shift & Video Tracker",
      `Tanggal: ${formattedDate}`,
      `Shift: Shift ${shiftNumber} (${workHours} Jam)`,
      `Task: ${taskName?.trim() || "-"}`,
      `Total Klip: ${takesCount} klip`,
      `Total Durasi: ${formatMmSs(collectedSeconds)} / ${formatMmSs(targetSeconds)} (${targetMinutes} mnt)`,
      `Status: ${statusText}`,
    ].join("\n");

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(reportText);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = reportText;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
    } catch {
      // Abaikan jika browser memblokir izin clipboard
    }
  };

  return (
    <section
      aria-label="Progres durasi video shift aktif"
      className="rounded-xl border border-zinc-800 bg-zinc-900 p-4"
    >
      {/* Header Label & Tombol Copy Laporan */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          Progres Video Shift
        </span>

        <button
          type="button"
          onClick={handleCopyReport}
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
            copied
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
              : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700 hover:text-zinc-50"
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Tersalin!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Laporan</span>
            </>
          )}
        </button>
      </div>

      {/* Ringkasan Utama: Circular Progress Ring + Angka Durasi */}
      <div className="mt-3 flex items-center gap-4">
        <div
          className="relative flex shrink-0 items-center justify-center"
          style={{ width: RING_SIZE, height: RING_SIZE }}
        >
          <svg
            width={RING_SIZE}
            height={RING_SIZE}
            viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              strokeWidth={RING_STROKE}
              className="stroke-zinc-800"
            />
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              className={`transition-all duration-500 ease-out ${
                isTargetReached ? "stroke-emerald-500" : "stroke-blue-500"
              }`}
            />
          </svg>
          <span
            className={`absolute text-sm font-bold tabular-nums ${
              isTargetReached ? "text-emerald-400" : "text-zinc-100"
            }`}
          >
            {displayPercent}%
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums">
            <span
              className={`text-3xl font-bold tracking-tight ${
                isTargetReached ? "text-emerald-400" : "text-zinc-50"
              }`}
            >
              {formatMmSs(collectedSeconds)}
            </span>
            <span className="text-sm font-medium text-zinc-400">
              / {formatMmSs(targetSeconds)}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs tabular-nums text-zinc-400">
            {isTargetReached && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            )}
            <span>
              Target {targetMinutes} menit
              {isTargetReached ? " • Tercapai!" : ""}
            </span>
          </p>
        </div>
      </div>

      {/* Progress Bar Visual */}
      <div
        role="progressbar"
        aria-valuenow={Math.min(100, displayPercent)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800"
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isTargetReached ? "bg-emerald-500" : "bg-blue-600"
          }`}
          style={{ width: `${clampedPercent}%` }}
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

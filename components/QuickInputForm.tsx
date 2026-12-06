"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PenLine,
  Plus,
  RotateCcw,
  Tag,
} from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { supabase } from "@/lib/supabase";
import type { VideoTake } from "@/types/database";

const MIN_DURATION_SECONDS = 60;
const MAX_DURATION_SECONDS = 900;

type QuickInputFormProps = {
  shiftId: string;
  defaultTaskName: string;
  onTakeCreated?: (take: VideoTake) => void;
};

function formatSecondsAsLabel(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export default function QuickInputForm({
  shiftId,
  defaultTaskName,
  onTakeCreated,
}: QuickInputFormProps) {
  const trimmedDefaultTask = defaultTaskName.trim();
  const hasDefaultTask = trimmedDefaultTask.length > 0;

  const [isOverridingTask, setIsOverridingTask] = useState<boolean>(
    !hasDefaultTask
  );
  const [customTaskName, setCustomTaskName] = useState("");
  const [minutesStr, setMinutesStr] = useState("");
  const [secondsStr, setSecondsStr] = useState("");
  const [formTouched, setFormTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastSavedMessage, setLastSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!lastSavedMessage) return;
    const timer = setTimeout(() => {
      setLastSavedMessage(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [lastSavedMessage]);

  const effectiveTaskName = isOverridingTask
    ? customTaskName.trim()
    : trimmedDefaultTask;

  const minutes = minutesStr === "" ? 0 : parseInt(minutesStr, 10);
  const seconds = secondsStr === "" ? 0 : parseInt(secondsStr, 10);
  const totalSeconds = minutes * 60 + seconds;
  const hasDurationInput = minutesStr !== "" || secondsStr !== "";

  // Validasi SOP ketat: detik 0-59 dan total durasi wajib 60 - 900 detik (1 - 15 menit)
  let sopValidationError: string | null = null;
  if (hasDurationInput || formTouched) {
    if (seconds > 59) {
      sopValidationError =
        "Detik harus bernilai antara 0 sampai 59 (gunakan kolom Menit untuk kelipatan 60 detik).";
    } else if (totalSeconds < MIN_DURATION_SECONDS) {
      sopValidationError = `Pelanggaran SOP: Durasi minimal 1 menit (60 detik). Saat ini tercatat ${totalSeconds} detik.`;
    } else if (totalSeconds > MAX_DURATION_SECONDS) {
      sopValidationError = `Pelanggaran SOP: Durasi maksimal 15 menit (900 detik). Saat ini tercatat ${formatSecondsAsLabel(totalSeconds)} (${totalSeconds} detik).`;
    }
  }

  const isDurationValid =
    hasDurationInput &&
    seconds <= 59 &&
    totalSeconds >= MIN_DURATION_SECONDS &&
    totalSeconds <= MAX_DURATION_SECONDS;

  const isTaskNameValid = effectiveTaskName.length > 0;
  const canSubmit = isTaskNameValid && isDurationValid && !isSubmitting;

  const handleMinutesChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    setMinutesStr(digitsOnly);
    setSubmitError(null);
    setLastSavedMessage(null);
  };

  const handleSecondsChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    setSecondsStr(digitsOnly);
    setSubmitError(null);
    setLastSavedMessage(null);
  };

  const handleEnableOverride = () => {
    setIsOverridingTask(true);
    setSubmitError(null);
    setLastSavedMessage(null);
  };

  const handleResetToDefaultTask = () => {
    setIsOverridingTask(false);
    setCustomTaskName("");
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormTouched(true);
    setSubmitError(null);

    if (!isTaskNameValid) {
      setSubmitError("Nama task wajib diisi sebelum menyimpan take.");
      return;
    }

    if (!isDurationValid) {
      return;
    }

    triggerHaptic();
    setIsSubmitting(true);

    try {
      const { data, error } = await supabase
        .from("video_takes")
        .insert({
          shift_id: shiftId,
          task_name: effectiveTaskName,
          duration_seconds: totalSeconds,
        })
        .select("*")
        .single();

      if (error) {
        throw new Error(error.message);
      }

      onTakeCreated?.(data);
      setLastSavedMessage(
        `Take "${data.task_name}" (${formatSecondsAsLabel(data.duration_seconds)}) berhasil disimpan.`
      );
      setCustomTaskName("");
      if (hasDefaultTask) {
        setIsOverridingTask(false);
      }
      setMinutesStr("");
      setSecondsStr("");
      setFormTouched(false);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? `Gagal menyimpan take: ${err.message}`
          : "Terjadi kesalahan saat menyimpan ke Supabase."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="text-base font-semibold text-zinc-50">
          Catat Take Video
        </h2>
        <span className="text-xs font-medium tabular-nums text-zinc-400">
          SOP: 1–15 mnt
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        {/* Task Default dari Shift atau Input Override */}
        {!isOverridingTask && hasDefaultTask ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/90 bg-zinc-950/70 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <Tag className="h-3.5 w-3.5 shrink-0 text-blue-400" />
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wider text-zinc-400">
                  Task Shift Aktif
                </span>
                <p className="truncate text-sm font-medium text-zinc-100">
                  {trimmedDefaultTask}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleEnableOverride}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-blue-400 transition-colors hover:border-zinc-700 hover:text-blue-300"
            >
              <PenLine className="h-3 w-3" />
              <span>Ganti task untuk take ini</span>
            </button>
          </div>
        ) : (
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="task-name-override-input"
                className="text-xs font-medium uppercase tracking-wider text-zinc-400"
              >
                {hasDefaultTask ? "Task Khusus Take Ini" : "Nama Task"}
              </label>

              {hasDefaultTask && (
                <button
                  type="button"
                  onClick={handleResetToDefaultTask}
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Pakai task shift ({trimmedDefaultTask})</span>
                </button>
              )}
            </div>

            <input
              id="task-name-override-input"
              type="text"
              value={customTaskName}
              onChange={(e) => {
                setCustomTaskName(e.target.value);
                setSubmitError(null);
                setLastSavedMessage(null);
              }}
              placeholder="Contoh: Ambil komponen ke meja rakit"
              autoComplete="off"
              className="h-12 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 text-base text-zinc-50 placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
            />
          </div>
        )}

        {/* Input Menit & Detik berdampingan */}
        <div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="duration-minutes-input"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400"
              >
                Menit
              </label>
              <div className="relative">
                <input
                  id="duration-minutes-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={3}
                  value={minutesStr}
                  onChange={(e) => handleMinutesChange(e.target.value)}
                  placeholder="0"
                  autoComplete="off"
                  className={`h-12 w-full rounded-lg border bg-zinc-950 px-3.5 pr-12 text-base font-medium tabular-nums text-zinc-50 placeholder:text-zinc-600 focus:outline-none ${
                    sopValidationError
                      ? "border-rose-500/60 focus:border-rose-400"
                      : "border-zinc-800 focus:border-blue-500"
                  }`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs text-zinc-400">
                  mnt
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="duration-seconds-input"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400"
              >
                Detik
              </label>
              <div className="relative">
                <input
                  id="duration-seconds-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={2}
                  value={secondsStr}
                  onChange={(e) => handleSecondsChange(e.target.value)}
                  placeholder="00"
                  autoComplete="off"
                  className={`h-12 w-full rounded-lg border bg-zinc-950 px-3.5 pr-12 text-base font-medium tabular-nums text-zinc-50 placeholder:text-zinc-600 focus:outline-none ${
                    sopValidationError
                      ? "border-rose-500/60 focus:border-rose-400"
                      : "border-zinc-800 focus:border-blue-500"
                  }`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs text-zinc-400">
                  dtk
                </span>
              </div>
            </div>
          </div>

          {/* Info ringkas durasi valid (saat memenuhi SOP) */}
          {isDurationValid && !sopValidationError && (
            <p className="mt-2 text-xs tabular-nums text-zinc-400">
              Total durasi:{" "}
              <span className="font-semibold text-emerald-400">
                {formatSecondsAsLabel(totalSeconds)}
              </span>{" "}
              ({totalSeconds} detik)
            </p>
          )}

          {/* Pesan peringatan merah langsung di bawah input saat melanggar SOP */}
          {sopValidationError && (
            <div
              role="alert"
              className="mt-2.5 flex items-start gap-2 rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-2.5 text-xs leading-relaxed text-rose-400 tabular-nums"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{sopValidationError}</span>
            </div>
          )}
        </div>

        {/* Pesan error jaringan / form lainnya */}
        {submitError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-400"
          >
            {submitError}
          </div>
        )}

        {/* Konfirmasi simpan singkat */}
        {lastSavedMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-400 tabular-nums"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{lastSavedMessage}</span>
          </div>
        )}

        {/* Tombol + Tambah Take lebar penuh */}
        <button
          type="submit"
          disabled={!canSubmit}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>{isSubmitting ? "Menyimpan Take..." : "Tambah Take"}</span>
        </button>
      </form>
    </section>
  );
}

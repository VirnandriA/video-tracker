"use client";

import { useState } from "react";
import {
  CalendarOff,
  Clock,
  Loader2,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import {
  calculateTargetMinutes,
  deleteShiftById,
  saveTodayShift,
} from "@/lib/shifts";
import type { Shift } from "@/types/database";

const PRESET_HOURS = [4, 6, 8] as const;

type ShiftSetupProps = {
  shiftDate: string;
  existingShift: Shift | null;
  shiftNumberLabel?: string;
  takesCount?: number;
  onShiftSaved: (shift: Shift) => void;
  onShiftDeleted?: (deletedShiftId: string) => void;
  onCancel?: () => void;
  onMarkDayOff?: () => Promise<void> | void;
  isMarkingDayOff?: boolean;
};

function formatTargetSummary(minutes: number): string {
  if (minutes <= 0) return "0 menit";
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins} menit`;
  if (mins === 0) return `${minutes} menit (${hrs} jam video)`;
  return `${minutes} menit (${hrs}j ${mins}m video)`;
}

export default function ShiftSetup({
  shiftDate,
  existingShift,
  shiftNumberLabel,
  takesCount = 0,
  onShiftSaved,
  onShiftDeleted,
  onCancel,
  onMarkDayOff,
  isMarkingDayOff = false,
}: ShiftSetupProps) {
  const initialTaskName =
    existingShift && !existingShift.is_day_off
      ? (existingShift.task_name ?? "")
      : "";
  const initialHours =
    existingShift && existingShift.work_hours > 0
      ? String(existingShift.work_hours)
      : "6";

  const [taskName, setTaskName] = useState<string>(initialTaskName);
  const [hoursInput, setHoursInput] = useState<string>(initialHours);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isTaskNameValid = taskName.trim().length > 0;
  const parsedHours = Number(hoursInput.replace(",", "."));
  const isValidHours =
    hoursInput.trim() !== "" &&
    Number.isFinite(parsedHours) &&
    parsedHours > 0 &&
    parsedHours <= 24;

  const targetMinutes = isValidHours ? calculateTargetMinutes(parsedHours) : 0;
  const isBusy = isSaving || isMarkingDayOff || isDeleting;

  const handlePresetClick = (preset: number) => {
    setHoursInput(String(preset));
    setErrorMsg(null);
  };

  const handleCustomChange = (value: string) => {
    const sanitized = value.replace(/[^0-9.,]/g, "");
    setHoursInput(sanitized);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!isTaskNameValid) {
      setErrorMsg("Nama Task Shift wajib diisi terlebih dahulu.");
      return;
    }

    if (!isValidHours) {
      setErrorMsg(
        "Masukkan durasi shift yang valid (antara 0.5 hingga 24 jam)."
      );
      return;
    }

    triggerHaptic();
    setIsSaving(true);
    setErrorMsg(null);

    try {
      const savedShift = await saveTodayShift({
        workHours: parsedHours,
        taskName: taskName.trim(),
        shiftDate,
        existingShiftId: existingShift?.id,
      });
      onShiftSaved(savedShift);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal menyimpan shift: ${err.message}`
          : "Gagal menyimpan shift ke Supabase."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteShift = async () => {
    if (!existingShift || !onShiftDeleted) return;
    setIsDeleting(true);
    setErrorMsg(null);
    try {
      await deleteShiftById(existingShift.id);
      onShiftDeleted(existingShift.id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal menghapus shift: ${err.message}`
          : "Gagal menghapus shift dari Supabase."
      );
      setIsDeleting(false);
    }
  };

  const headingTitle = existingShift
    ? `Ubah ${shiftNumberLabel ?? "Shift"}`
    : shiftNumberLabel
      ? `Tambah ${shiftNumberLabel}`
      : "Mulai Shift Hari Ini";

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-blue-400" />
            <h2 className="text-base font-semibold text-zinc-50">
              {headingTitle}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">
            Tentukan task utama dan durasi kerja untuk menghitung target video.
          </p>
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            aria-label="Tutup pengaturan shift"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400 transition-colors hover:text-zinc-50 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Input Wajib: Nama Task Shift */}
        <div>
          <label
            htmlFor="shift-task-name"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400"
          >
            <Tag className="h-3.5 w-3.5 text-blue-400" />
            <span>Nama Task Shift *</span>
          </label>
          <input
            id="shift-task-name"
            type="text"
            value={taskName}
            onChange={(e) => {
              setTaskName(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="Contoh: Folding Clothes, Kitchen Pick & Place"
            autoComplete="off"
            className="h-12 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 text-base text-zinc-50 placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* Preset Cepat */}
        <div>
          <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-400">
            Preset Durasi Kerja
          </span>
          <div className="grid grid-cols-3 gap-2">
            {PRESET_HOURS.map((preset) => {
              const isSelected = isValidHours && parsedHours === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className={`min-h-12 rounded-lg border text-sm font-semibold tabular-nums transition-colors ${
                    isSelected
                      ? "border-blue-500 bg-blue-600/20 text-blue-300"
                      : "border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-800/70"
                  }`}
                >
                  {preset} Jam
                </button>
              );
            })}
          </div>
        </div>

        {/* Input Durasi Custom */}
        <div>
          <label
            htmlFor="custom-work-hours"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400"
          >
            Durasi Custom (Jam)
          </label>
          <div className="relative">
            <input
              id="custom-work-hours"
              type="text"
              inputMode="decimal"
              value={hoursInput}
              onChange={(e) => handleCustomChange(e.target.value)}
              placeholder="Contoh: 5 atau 7.5"
              className="h-12 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 pr-14 text-base font-medium tabular-nums text-zinc-50 placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
            />
            <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium uppercase tracking-wider text-zinc-400">
              Jam
            </span>
          </div>
        </div>

        {/* Preview Target Video Otomatis */}
        <div className="flex items-center justify-between rounded-lg border border-zinc-800/90 bg-zinc-950/70 px-3.5 py-3">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span>Target Video (Jam × 30m)</span>
          </div>
          <span className="text-sm font-bold tabular-nums text-emerald-400">
            {isValidHours ? formatTargetSummary(targetMinutes) : "—"}
          </span>
        </div>

        {!isValidHours && hoursInput.trim() !== "" && (
          <div className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-400">
            Durasi shift harus berupa angka antara 0.5 sampai 24 jam.
          </div>
        )}

        {errorMsg && (
          <div className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-400">
            {errorMsg}
          </div>
        )}

        <div className="flex gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isBusy}
              className="min-h-12 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-4 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800 disabled:opacity-50"
            >
              Batal
            </button>
          )}
          <button
            type="submit"
            disabled={!isTaskNameValid || !isValidHours || isBusy}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {isSaving
                ? "Menyimpan..."
                : existingShift
                  ? "Simpan Perubahan"
                  : "Mulai Shift"}
            </span>
          </button>
        </div>

        {/* Tombol Hapus Shift (hanya saat mengedit shift yang sudah ada) */}
        {existingShift && onShiftDeleted && (
          <div className="border-t border-zinc-800/80 pt-3.5">
            {!isConfirmingDelete ? (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setIsConfirmingDelete(true);
                }}
                disabled={isBusy}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 text-xs font-semibold text-rose-400 transition-colors hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                <span>Hapus {shiftNumberLabel ?? "Shift Ini"}</span>
              </button>
            ) : (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3">
                <p className="text-xs leading-relaxed text-rose-300">
                  Hapus{" "}
                  <span className="font-semibold">
                    {shiftNumberLabel ?? "shift ini"}
                  </span>{" "}
                  beserta{" "}
                  <span className="font-semibold tabular-nums">
                    {takesCount} video take
                  </span>{" "}
                  di dalamnya secara permanen?
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsConfirmingDelete(false)}
                    disabled={isDeleting}
                    className="min-h-10 rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs font-semibold text-zinc-300 transition-colors hover:bg-zinc-900 disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteShift}
                    disabled={isDeleting}
                    className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50"
                  >
                    {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{isDeleting ? "Menghapus..." : "Ya, Hapus Shift"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tombol Sekunder: Tandai Hari Libur (hanya saat belum ada shift hari ini) */}
        {!existingShift && onMarkDayOff && (
          <div className="border-t border-zinc-800/80 pt-3.5">
            <button
              type="button"
              onClick={onMarkDayOff}
              disabled={isBusy}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-4 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800/60 hover:text-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isMarkingDayOff ? (
                <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
              ) : (
                <CalendarOff className="h-4 w-4 text-sky-400" />
              )}
              <span>
                {isMarkingDayOff
                  ? "Menyimpan Hari Libur..."
                  : "Tandai Hari Libur"}
              </span>
            </button>
          </div>
        )}
      </form>
    </section>
  );
}

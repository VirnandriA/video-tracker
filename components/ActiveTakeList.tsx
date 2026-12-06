"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock3,
  ListVideo,
  Loader2,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import {
  deleteVideoTake,
  formatMmSs,
  formatTakeTimestamp,
  MAX_TAKE_SECONDS,
  MIN_TAKE_SECONDS,
  updateVideoTake,
} from "@/lib/videoTakes";
import type { VideoTake } from "@/types/database";

type ActiveTakeListProps = {
  takes: VideoTake[];
  isLoadingTakes?: boolean;
  onTakeUpdated: (updatedTake: VideoTake) => void;
  onTakeDeleted: (deletedId: string) => void;
};

type TakeRowProps = {
  take: VideoTake;
  onTakeUpdated: (updatedTake: VideoTake) => void;
  onTakeDeleted: (deletedId: string) => void;
};

function TakeRow({ take, onTakeUpdated, onTakeDeleted }: TakeRowProps) {
  const [mode, setMode] = useState<"view" | "edit" | "confirm-delete">("view");
  const [editTaskName, setEditTaskName] = useState(take.task_name);
  const [editMinutesStr, setEditMinutesStr] = useState(
    String(Math.floor(take.duration_seconds / 60))
  );
  const [editSecondsStr, setEditSecondsStr] = useState(
    String(take.duration_seconds % 60).padStart(2, "0")
  );
  const [isBusy, setIsBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const openEditMode = () => {
    setEditTaskName(take.task_name);
    setEditMinutesStr(String(Math.floor(take.duration_seconds / 60)));
    setEditSecondsStr(String(take.duration_seconds % 60).padStart(2, "0"));
    setActionError(null);
    setMode("edit");
  };

  const openConfirmDelete = () => {
    setActionError(null);
    setMode("confirm-delete");
  };

  const cancelAction = () => {
    if (isBusy) return;
    setActionError(null);
    setMode("view");
  };

  // Kalkulasi & Validasi SOP untuk mode Edit
  const editMinutes = editMinutesStr === "" ? 0 : parseInt(editMinutesStr, 10);
  const editSeconds = editSecondsStr === "" ? 0 : parseInt(editSecondsStr, 10);
  const editTotalSeconds = editMinutes * 60 + editSeconds;
  const hasDurationInput = editMinutesStr !== "" || editSecondsStr !== "";

  let sopEditError: string | null = null;
  if (!hasDurationInput) {
    sopEditError =
      "Pelanggaran SOP: Durasi wajib diisi (minimal 1 menit / 60 detik).";
  } else if (editSeconds > 59) {
    sopEditError =
      "Detik harus bernilai antara 0 sampai 59 (gunakan kolom Menit untuk kelipatan 60 detik).";
  } else if (editTotalSeconds < MIN_TAKE_SECONDS) {
    sopEditError = `Pelanggaran SOP: Durasi minimal 1 menit (60 detik). Saat ini tercatat ${editTotalSeconds} detik.`;
  } else if (editTotalSeconds > MAX_TAKE_SECONDS) {
    sopEditError = `Pelanggaran SOP: Durasi maksimal 15 menit (900 detik). Saat ini tercatat ${formatMmSs(editTotalSeconds)} (${editTotalSeconds} detik).`;
  }

  const isEditDurationValid =
    hasDurationInput &&
    editSeconds <= 59 &&
    editTotalSeconds >= MIN_TAKE_SECONDS &&
    editTotalSeconds <= MAX_TAKE_SECONDS;

  const isEditNameValid = editTaskName.trim().length > 0;
  const canSaveEdit = isEditNameValid && isEditDurationValid && !isBusy;

  const handleSaveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setActionError(null);

    if (!isEditNameValid) {
      setActionError("Nama task tidak boleh kosong.");
      return;
    }

    if (!isEditDurationValid) {
      return;
    }

    setIsBusy(true);
    try {
      const updated = await updateVideoTake({
        id: take.id,
        taskName: editTaskName,
        durationSeconds: editTotalSeconds,
      });
      onTakeUpdated(updated);
      setMode("view");
    } catch (err) {
      setActionError(
        err instanceof Error
          ? `Gagal memperbarui take: ${err.message}`
          : "Gagal menyimpan perubahan take."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    triggerHaptic();
    setIsBusy(true);
    setActionError(null);
    try {
      await deleteVideoTake(take.id);
      onTakeDeleted(take.id);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? `Gagal menghapus take: ${err.message}`
          : "Gagal menghapus take dari Supabase."
      );
      setIsBusy(false);
    }
  };

  if (mode === "edit") {
    return (
      <li className="rounded-xl border border-blue-500/40 bg-zinc-950/90 p-3.5">
        <form onSubmit={handleSaveEdit} className="space-y-3" noValidate>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Edit Take Video
            </span>
            <span className="text-xs tabular-nums text-zinc-400">
              SOP: 1–15 mnt
            </span>
          </div>

          <div>
            <label
              htmlFor={`edit-task-${take.id}`}
              className="mb-1 block text-xs font-medium uppercase tracking-wider text-zinc-400"
            >
              Nama Task
            </label>
            <input
              id={`edit-task-${take.id}`}
              type="text"
              value={editTaskName}
              onChange={(e) => {
                setEditTaskName(e.target.value);
                setActionError(null);
              }}
              placeholder="Nama task"
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-50 placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor={`edit-min-${take.id}`}
                className="mb-1 block text-xs font-medium uppercase tracking-wider text-zinc-400"
              >
                Menit
              </label>
              <div className="relative">
                <input
                  id={`edit-min-${take.id}`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={3}
                  value={editMinutesStr}
                  onChange={(e) => {
                    setEditMinutesStr(e.target.value.replace(/\D/g, ""));
                    setActionError(null);
                  }}
                  placeholder="0"
                  autoComplete="off"
                  className={`h-11 w-full rounded-lg border bg-zinc-900 px-3 pr-11 text-sm font-medium tabular-nums text-zinc-50 focus:outline-none ${
                    sopEditError
                      ? "border-rose-500/60 focus:border-rose-400"
                      : "border-zinc-800 focus:border-blue-500"
                  }`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-zinc-400">
                  mnt
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor={`edit-sec-${take.id}`}
                className="mb-1 block text-xs font-medium uppercase tracking-wider text-zinc-400"
              >
                Detik
              </label>
              <div className="relative">
                <input
                  id={`edit-sec-${take.id}`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={2}
                  value={editSecondsStr}
                  onChange={(e) => {
                    setEditSecondsStr(e.target.value.replace(/\D/g, ""));
                    setActionError(null);
                  }}
                  placeholder="00"
                  autoComplete="off"
                  className={`h-11 w-full rounded-lg border bg-zinc-900 px-3 pr-11 text-sm font-medium tabular-nums text-zinc-50 focus:outline-none ${
                    sopEditError
                      ? "border-rose-500/60 focus:border-rose-400"
                      : "border-zinc-800 focus:border-blue-500"
                  }`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-zinc-400">
                  dtk
                </span>
              </div>
            </div>
          </div>

          {sopEditError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-xs leading-relaxed text-rose-400 tabular-nums"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{sopEditError}</span>
            </div>
          )}

          {actionError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-xs text-rose-400"
            >
              {actionError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={cancelAction}
              disabled={isBusy}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs font-semibold text-zinc-300 transition-colors hover:bg-zinc-800 disabled:opacity-50"
            >
              <X className="h-4 w-4" />
              <span>Batal</span>
            </button>
            <button
              type="submit"
              disabled={!canSaveEdit}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>{isBusy ? "Menyimpan..." : "Simpan"}</span>
            </button>
          </div>
        </form>
      </li>
    );
  }

  if (mode === "confirm-delete") {
    return (
      <li className="rounded-xl border border-rose-500/40 bg-rose-500/5 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-medium text-zinc-50">
            {take.task_name}
          </p>
          <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-rose-300">
            {formatMmSs(take.duration_seconds)}
          </span>
        </div>

        <p className="mt-1 text-xs text-rose-300">
          Hapus take ini dari shift aktif? Progres durasi akan ikut diperbarui.
        </p>

        {actionError && (
          <div
            role="alert"
            className="mt-2 rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-xs text-rose-400"
          >
            {actionError}
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={cancelAction}
            disabled={isBusy}
            className="min-h-11 rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs font-semibold text-zinc-300 transition-colors hover:bg-zinc-900 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={isBusy}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50"
          >
            {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isBusy ? "Menghapus..." : "Ya, Hapus"}</span>
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="animate-fade-in flex items-center justify-between gap-3 rounded-xl border border-zinc-800/90 bg-zinc-950/70 px-3.5 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium text-zinc-50">
          {take.task_name}
        </p>
        <div className="mt-1 flex items-center gap-1.5 text-xs tabular-nums text-zinc-400">
          <Clock3 className="h-3 w-3 shrink-0" />
          <span>{formatTakeTimestamp(take.created_at)}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <span className="rounded-md border border-blue-500/25 bg-blue-500/10 px-2.5 py-1 font-mono text-sm font-semibold tabular-nums text-blue-300">
          {formatMmSs(take.duration_seconds)}
        </span>

        <button
          type="button"
          onClick={openEditMode}
          aria-label={`Edit take ${take.task_name}`}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-50"
        >
          <Pencil className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={openConfirmDelete}
          aria-label={`Hapus take ${take.task_name}`}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}

export default function ActiveTakeList({
  takes,
  isLoadingTakes = false,
  onTakeUpdated,
  onTakeDeleted,
}: ActiveTakeListProps) {
  return (
    <section
      aria-label="Daftar log take pada shift aktif"
      className="rounded-xl border border-zinc-800 bg-zinc-900 p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListVideo className="h-4 w-4 text-blue-400" />
          <h2 className="text-base font-semibold text-zinc-50">
            Log Shift Aktif
          </h2>
        </div>
        <span className="text-xs font-medium tabular-nums text-zinc-400">
          {takes.length} take
        </span>
      </div>

      {isLoadingTakes ? (
        <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/50 px-4 py-6 text-center text-xs text-zinc-400">
          Memuat daftar take...
        </div>
      ) : takes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 px-4 py-6 text-center text-xs leading-relaxed text-zinc-400">
          Belum ada video take pada shift ini. Catat take pertama melalui form di
          atas.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {takes.map((take) => (
            <TakeRow
              key={take.id}
              take={take}
              onTakeUpdated={onTakeUpdated}
              onTakeDeleted={onTakeDeleted}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

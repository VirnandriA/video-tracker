"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Coffee,
  Contrast,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Settings2,
} from "lucide-react";
import ActiveTakeList from "@/components/ActiveTakeList";
import ProgressCard from "@/components/ProgressCard";
import QuickInputForm from "@/components/QuickInputForm";
import ShiftSetup from "@/components/ShiftSetup";
import {
  createDayOffShift,
  deleteShiftById,
  fetchTodayShifts,
  formatShiftDateLabel,
  getLocalDateString,
} from "@/lib/shifts";
import { fetchTakesByShiftId } from "@/lib/videoTakes";
import type { Shift, VideoTake } from "@/types/database";

export default function ShiftTrackerClient() {
  const [shiftDate, setShiftDate] = useState<string>("");
  const [todayShifts, setTodayShifts] = useState<Shift[]>([]);
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  const [takesByShiftId, setTakesByShiftId] = useState<
    Record<string, VideoTake[]>
  >({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isDayOffBusy, setIsDayOffBusy] = useState<boolean>(false);
  const [isOled, setIsOled] = useState<boolean>(false);
  const [panelMode, setPanelMode] = useState<
    "none" | "edit-shift" | "new-shift"
  >("none");

  useEffect(() => {
    const savedOled = localStorage.getItem("oled-mode") === "true";
    setIsOled(savedOled);
    document.documentElement.classList.toggle("oled", savedOled);
  }, []);

  const handleToggleOled = () => {
    const next = !isOled;
    setIsOled(next);
    document.documentElement.classList.toggle("oled", next);
    localStorage.setItem("oled-mode", String(next));
  };

  useEffect(() => {
    let isMounted = true;

    async function loadTodayData() {
      const localDate = getLocalDateString();
      try {
        const shifts = await fetchTodayShifts(localDate);
        const workOnly = shifts.filter((s) => !s.is_day_off);
        const takesEntries = await Promise.all(
          workOnly.map(
            async (s) => [s.id, await fetchTakesByShiftId(s.id)] as const
          )
        );

        if (!isMounted) return;
        setShiftDate(localDate);
        setTodayShifts(shifts);
        setTakesByShiftId(Object.fromEntries(takesEntries));
        setSelectedShiftId(
          workOnly.length > 0 ? workOnly[workOnly.length - 1].id : null
        );
        setLoadError(null);
      } catch (err) {
        if (!isMounted) return;
        setShiftDate(localDate);
        setLoadError(
          err instanceof Error
            ? err.message
            : "Gagal memuat data shift hari ini dari Supabase."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadTodayData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRetryFetch = async () => {
    const localDate = shiftDate || getLocalDateString();
    setIsLoading(true);
    setLoadError(null);
    setActionError(null);

    try {
      const shifts = await fetchTodayShifts(localDate);
      const workOnly = shifts.filter((s) => !s.is_day_off);
      const takesEntries = await Promise.all(
        workOnly.map(
          async (s) => [s.id, await fetchTakesByShiftId(s.id)] as const
        )
      );

      setShiftDate(localDate);
      setTodayShifts(shifts);
      setTakesByShiftId(Object.fromEntries(takesEntries));
      setSelectedShiftId(
        workOnly.length > 0 ? workOnly[workOnly.length - 1].id : null
      );
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data shift hari ini dari Supabase."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const workShifts = useMemo(
    () => todayShifts.filter((s) => !s.is_day_off),
    [todayShifts]
  );

  const dayOffShifts = useMemo(
    () => todayShifts.filter((s) => s.is_day_off),
    [todayShifts]
  );

  const isTodayDayOff = workShifts.length === 0 && dayOffShifts.length > 0;

  const selectedShift = useMemo(() => {
    if (workShifts.length === 0) return null;
    return (
      workShifts.find((s) => s.id === selectedShiftId) ??
      workShifts[workShifts.length - 1]
    );
  }, [workShifts, selectedShiftId]);

  const selectedShiftIndex = useMemo(() => {
    if (!selectedShift) return -1;
    return workShifts.findIndex((s) => s.id === selectedShift.id);
  }, [workShifts, selectedShift]);

  const selectedTakes = useMemo(() => {
    if (!selectedShift) return [];
    return takesByShiftId[selectedShift.id] ?? [];
  }, [selectedShift, takesByShiftId]);

  const collectedSeconds = useMemo(
    () =>
      selectedTakes.reduce(
        (sum, item) => sum + Number(item.duration_seconds),
        0
      ),
    [selectedTakes]
  );

  const handleShiftSaved = (savedShift: Shift) => {
    const exists = todayShifts.some((s) => s.id === savedShift.id);
    if (exists) {
      setTodayShifts((prev) =>
        prev.map((s) => (s.id === savedShift.id ? savedShift : s))
      );
    } else {
      setTodayShifts((prev) => [...prev, savedShift]);
      setTakesByShiftId((prev) => ({
        ...prev,
        [savedShift.id]: prev[savedShift.id] ?? [],
      }));
      setSelectedShiftId(savedShift.id);
    }
    setPanelMode("none");
    setActionError(null);
  };

  const handleShiftDeleted = (deletedShiftId: string) => {
    const remaining = todayShifts.filter((s) => s.id !== deletedShiftId);
    const remainingWork = remaining.filter((s) => !s.is_day_off);

    setTodayShifts(remaining);
    setTakesByShiftId((prev) => {
      const next = { ...prev };
      delete next[deletedShiftId];
      return next;
    });
    setSelectedShiftId(
      remainingWork.length > 0
        ? remainingWork[remainingWork.length - 1].id
        : null
    );
    setPanelMode("none");
    setActionError(null);
  };

  const handleMarkDayOff = async () => {
    setIsDayOffBusy(true);
    setActionError(null);
    try {
      const created = await createDayOffShift(
        shiftDate || getLocalDateString()
      );
      setTodayShifts([created]);
      setSelectedShiftId(null);
      setPanelMode("none");
    } catch (err) {
      setActionError(
        err instanceof Error
          ? `Gagal menandai hari libur: ${err.message}`
          : "Gagal menyimpan status hari libur ke Supabase."
      );
    } finally {
      setIsDayOffBusy(false);
    }
  };

  const handleCancelDayOff = async () => {
    setIsDayOffBusy(true);
    setActionError(null);
    try {
      await Promise.all(dayOffShifts.map((s) => deleteShiftById(s.id)));
      setTodayShifts((prev) => prev.filter((s) => !s.is_day_off));
      setPanelMode("none");
    } catch (err) {
      setActionError(
        err instanceof Error
          ? `Gagal membatalkan hari libur: ${err.message}`
          : "Gagal membatalkan status hari libur."
      );
    } finally {
      setIsDayOffBusy(false);
    }
  };

  const handleTakeCreated = (newTake: VideoTake) => {
    setTakesByShiftId((prev) => ({
      ...prev,
      [newTake.shift_id]: [newTake, ...(prev[newTake.shift_id] ?? [])],
    }));
  };

  const handleTakeUpdated = (updatedTake: VideoTake) => {
    setTakesByShiftId((prev) => ({
      ...prev,
      [updatedTake.shift_id]: (prev[updatedTake.shift_id] ?? []).map((item) =>
        item.id === updatedTake.id ? updatedTake : item
      ),
    }));
  };

  const handleTakeDeleted = (deletedId: string) => {
    if (!selectedShift) return;
    const shiftId = selectedShift.id;
    setTakesByShiftId((prev) => ({
      ...prev,
      [shiftId]: (prev[shiftId] ?? []).filter((item) => item.id !== deletedId),
    }));
  };

  return (
    <main className="flex flex-1 flex-col gap-4 px-4 py-5">
      {/* 1. Header Ringkas */}
      <header className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400">
            <Calendar className="h-3.5 w-3.5 text-blue-400" />
            <span>
              {shiftDate ? formatShiftDateLabel(shiftDate) : "Hari Ini"}
            </span>
          </div>

          {isLoading ? (
            <div className="mt-1.5 h-4 w-44 animate-pulse rounded bg-zinc-800" />
          ) : isTodayDayOff ? (
            <p className="mt-1 truncate text-sm font-semibold text-sky-300">
              Status: Hari Libur / Off Day
            </p>
          ) : selectedShift ? (
            <div className="mt-1">
              <p className="truncate text-sm font-semibold tabular-nums text-zinc-50">
                Shift {selectedShiftIndex + 1} • {selectedShift.work_hours} Jam
                • Target {selectedShift.target_minutes} mnt
              </p>
              {selectedShift.task_name && (
                <p className="mt-0.5 truncate text-xs text-zinc-400">
                  Task: {selectedShift.task_name}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-1 truncate text-sm font-semibold text-zinc-50">
              Belum ada shift aktif
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleToggleOled}
            aria-label={isOled ? "Nonaktifkan mode OLED" : "Aktifkan mode OLED"}
            aria-pressed={isOled}
            title={isOled ? "Mode OLED Pure Black Aktif" : "Aktifkan OLED Pure Black"}
            className={`flex h-11 w-11 items-center justify-center rounded-lg border transition-colors ${
              isOled
                ? "border-blue-500/50 bg-blue-600/20 text-blue-300"
                : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-50"
            }`}
          >
            <Contrast className="h-4 w-4" />
          </button>

          {selectedShift && panelMode === "none" && (
            <button
              type="button"
              onClick={() => setPanelMode("edit-shift")}
              className="flex min-h-11 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span>Ubah Shift</span>
            </button>
          )}
        </div>
      </header>

      {/* Error Fetch Shift / Takes */}
      {loadError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/50 bg-rose-500/10 px-4 py-3 text-xs text-rose-400"
        >
          <span>Gagal memuat data: {loadError}</span>
          <button
            type="button"
            onClick={handleRetryFetch}
            disabled={isLoading}
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-rose-500/40 bg-zinc-950/70 px-3 font-medium text-rose-300 transition-colors hover:bg-zinc-900 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* Error Aksi Hari Libur */}
      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/50 bg-rose-500/10 px-4 py-3 text-xs text-rose-400"
        >
          {actionError}
        </div>
      )}

      {/* Konten Utama */}
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Memuat data shift hari ini"
          className="space-y-4"
        >
          {/* Skeleton Progress Card */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-32 animate-pulse rounded bg-zinc-800" />
              <div className="h-5 w-12 animate-pulse rounded-full bg-zinc-800" />
            </div>
            <div className="mt-3 h-8 w-48 animate-pulse rounded bg-zinc-800" />
            <div className="mt-3.5 h-3 w-full animate-pulse rounded-full bg-zinc-800" />
            <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-zinc-800/80 pt-3">
              <div className="h-9 animate-pulse rounded bg-zinc-800/80" />
              <div className="h-9 animate-pulse rounded bg-zinc-800/80" />
            </div>
          </div>

          {/* Skeleton Quick Input */}
          <div className="space-y-3.5 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="flex items-center justify-between">
              <div className="h-4 w-32 animate-pulse rounded bg-zinc-800" />
              <div className="h-3.5 w-20 animate-pulse rounded bg-zinc-800" />
            </div>
            <div className="h-12 w-full animate-pulse rounded-lg bg-zinc-800/80" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-12 animate-pulse rounded-lg bg-zinc-800/80" />
              <div className="h-12 animate-pulse rounded-lg bg-zinc-800/80" />
            </div>
            <div className="h-12 w-full animate-pulse rounded-lg bg-zinc-800" />
          </div>

          {/* Skeleton Active Take List */}
          <div className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="mb-1 flex items-center justify-between">
              <div className="h-4 w-28 animate-pulse rounded bg-zinc-800" />
              <div className="h-3.5 w-12 animate-pulse rounded bg-zinc-800" />
            </div>
            <div className="h-16 w-full animate-pulse rounded-xl bg-zinc-800/70" />
            <div className="h-16 w-full animate-pulse rounded-xl bg-zinc-800/70" />
          </div>
        </div>
      ) : isTodayDayOff ? (
        /* Kartu Status Santai: Hari Libur / Off Day */
        <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
            <Coffee className="h-7 w-7" />
          </div>

          <span className="mt-3 inline-flex items-center rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-0.5 text-xs font-semibold text-sky-300">
            Hari Libur / Off Day
          </span>

          <h2 className="mt-2.5 text-lg font-semibold text-zinc-50">
            Selamat Beristirahat!
          </h2>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-zinc-400">
            Hari ini ditandai sebagai hari libur tanpa target pengambilan data
            video.
          </p>

          <button
            type="button"
            onClick={handleCancelDayOff}
            disabled={isDayOffBusy}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-4 text-xs font-semibold text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDayOffBusy ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            ) : (
              <Play className="h-3.5 w-3.5 text-blue-400" />
            )}
            <span>
              {isDayOffBusy ? "Memproses..." : "Batal Libur / Mulai Shift"}
            </span>
          </button>
        </section>
      ) : workShifts.length === 0 ? (
        /* Belum ada shift hari ini */
        <ShiftSetup
          key="first-shift-today"
          shiftDate={shiftDate || getLocalDateString()}
          existingShift={null}
          onShiftSaved={handleShiftSaved}
          onMarkDayOff={handleMarkDayOff}
          isMarkingDayOff={isDayOffBusy}
        />
      ) : (
        <>
          {/* Multi-Shift Switcher & Tombol + Shift Baru */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {workShifts.map((shift, idx) => {
              const isSelected = selectedShift?.id === shift.id;
              return (
                <button
                  key={shift.id}
                  type="button"
                  onClick={() => {
                    setSelectedShiftId(shift.id);
                    if (panelMode === "edit-shift") {
                      setPanelMode("none");
                    }
                  }}
                  className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? "border-blue-500 bg-blue-600/20 text-blue-300"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  <span className="tabular-nums">Shift {idx + 1}</span>
                  {shift.task_name && (
                    <span className="max-w-28 truncate font-normal opacity-85">
                      • {shift.task_name}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() =>
                setPanelMode((prev) =>
                  prev === "new-shift" ? "none" : "new-shift"
                )
              }
              className={`flex min-h-11 shrink-0 items-center gap-1 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                panelMode === "new-shift"
                  ? "border-blue-500 bg-blue-600 text-white"
                  : "border-dashed border-zinc-700 bg-zinc-900/70 text-zinc-300 hover:border-zinc-600 hover:text-zinc-50"
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Shift Baru</span>
            </button>
          </div>

          {/* Panel Tambah Shift Baru atau Edit Shift Terpilih */}
          {panelMode === "new-shift" && (
            <ShiftSetup
              key={`new-shift-${workShifts.length + 1}`}
              shiftDate={shiftDate || getLocalDateString()}
              existingShift={null}
              shiftNumberLabel={`Shift ${workShifts.length + 1}`}
              onShiftSaved={handleShiftSaved}
              onCancel={() => setPanelMode("none")}
            />
          )}

          {panelMode === "edit-shift" && selectedShift && (
            <ShiftSetup
              key={`edit-${selectedShift.id}-${selectedShift.work_hours}-${selectedShift.task_name ?? ""}`}
              shiftDate={shiftDate || getLocalDateString()}
              existingShift={selectedShift}
              shiftNumberLabel={`Shift ${selectedShiftIndex + 1}`}
              takesCount={selectedTakes.length}
              onShiftSaved={handleShiftSaved}
              onShiftDeleted={handleShiftDeleted}
              onCancel={() => setPanelMode("none")}
            />
          )}

          {selectedShift && (
            <>
              {/* 2. Card Progress Bar Real-Time untuk Shift Terpilih */}
              <ProgressCard
                shiftId={selectedShift.id}
                shiftDate={selectedShift.shift_date}
                shiftNumber={selectedShiftIndex + 1}
                workHours={selectedShift.work_hours}
                taskName={selectedShift.task_name}
                collectedSeconds={collectedSeconds}
                targetMinutes={selectedShift.target_minutes}
                takesCount={selectedTakes.length}
              />

              {/* 3. Card Quick Input mengikuti Shift Terpilih */}
              <QuickInputForm
                key={`${selectedShift.id}-${selectedShift.task_name ?? ""}`}
                shiftId={selectedShift.id}
                defaultTaskName={selectedShift.task_name ?? ""}
                onTakeCreated={handleTakeCreated}
              />

              {/* 4. Daftar Log Take mengikuti Shift Terpilih */}
              <ActiveTakeList
                takes={selectedTakes}
                onTakeUpdated={handleTakeUpdated}
                onTakeDeleted={handleTakeDeleted}
              />
            </>
          )}
        </>
      )}
    </main>
  );
}

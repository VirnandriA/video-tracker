"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Clock3,
  Coffee,
  Download,
  Film,
  History,
  Loader2,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  type DailyShiftHistory,
  deleteShiftById,
  fetchShiftsHistory,
  formatShiftDateLabel,
  getLocalDateString,
  type ShiftHistoryItem,
} from "@/lib/shifts";
import { formatMmSs, formatTakeTimestamp } from "@/lib/videoTakes";

type StatusFilter = "all" | "reached" | "not_reached" | "day_off";

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: StatusFilter;
  label: string;
}> = [
  { value: "all", label: "Semua" },
  { value: "reached", label: "Tercapai" },
  { value: "not_reached", label: "Belum Tercapai" },
  { value: "day_off", label: "Libur" },
];

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function isDayTargetReached(day: DailyShiftHistory): boolean {
  if (day.isDayOff) return false;
  const targetSeconds = Math.max(0, Math.round(day.totalTargetMinutes * 60));
  return targetSeconds > 0 && day.totalCollectedSeconds >= targetSeconds;
}

type HistoryCardProps = {
  day: DailyShiftHistory;
  isExpanded: boolean;
  onToggle: () => void;
  onShiftDeleted: (shiftDate: string, shiftId: string) => void;
  onDayDeleted: (shiftDate: string) => void;
};

function DayOffHistoryCard({
  day,
  onDayDeleted,
}: {
  day: DailyShiftHistory;
  onDayDeleted: (shiftDate: string) => void;
}) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await Promise.all(day.shifts.map((item) => deleteShiftById(item.shift.id)));
      onDayDeleted(day.shiftDate);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? `Gagal menghapus: ${err.message}`
          : "Gagal menghapus catatan hari libur."
      );
      setIsDeleting(false);
    }
  };

  return (
    <article className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-zinc-100">
            {formatShiftDateLabel(day.shiftDate)}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Hari Libur • Tidak ada target shift
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
            <Coffee className="h-3.5 w-3.5" />
            <span>Libur / Off</span>
          </span>

          {!isConfirming && (
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setIsConfirming(true);
              }}
              aria-label={`Hapus hari libur ${day.shiftDate}`}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {isConfirming && (
        <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3">
          <p className="text-xs text-rose-300">
            Hapus catatan Hari Libur pada tanggal ini?
          </p>
          {deleteError && (
            <p className="mt-1.5 text-xs text-rose-400">{deleteError}</p>
          )}
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsConfirming(false)}
              disabled={isDeleting}
              className="min-h-10 rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs font-semibold text-zinc-300 transition-colors hover:bg-zinc-900 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50"
            >
              {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isDeleting ? "Menghapus..." : "Ya, Hapus"}</span>
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

function ShiftHistorySection({
  shiftDate,
  item,
  isMultiShift,
  onShiftDeleted,
}: {
  shiftDate: string;
  item: ShiftHistoryItem;
  isMultiShift: boolean;
  onShiftDeleted: (shiftDate: string, shiftId: string) => void;
}) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteShiftById(item.shift.id);
      onShiftDeleted(shiftDate, item.shift.id);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? `Gagal menghapus shift: ${err.message}`
          : "Gagal menghapus shift dari Supabase."
      );
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800/70 pb-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold uppercase tracking-wider text-blue-400">
            {isMultiShift ? `Shift ${item.shiftNumber} — ` : ""}
            {item.shift.task_name || "Rincian Task & Durasi"}
          </p>
          <p className="mt-0.5 text-[11px] tabular-nums text-zinc-400">
            {item.shift.work_hours} Jam • Target {item.shift.target_minutes} mnt
            ({formatMmSs(item.collectedSeconds)} /{" "}
            {formatMmSs(item.targetSeconds)})
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {isMultiShift && (
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                item.isTargetReached
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-400"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              {item.isTargetReached ? "Tercapai" : "Belum"}
            </span>
          )}

          {!isConfirming && (
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setIsConfirming(true);
              }}
              aria-label={`Hapus ${isMultiShift ? `Shift ${item.shiftNumber}` : "shift"}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-400 transition-colors hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus</span>
            </button>
          )}
        </div>
      </div>

      {isConfirming && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3">
          <p className="text-xs leading-relaxed text-rose-300">
            Hapus{" "}
            <span className="font-semibold">
              {isMultiShift ? `Shift ${item.shiftNumber}` : "shift ini"}
            </span>{" "}
            {item.shift.task_name ? `(${item.shift.task_name}) ` : ""}
            beserta{" "}
            <span className="font-semibold tabular-nums">
              {item.takes.length} video take
            </span>{" "}
            di dalamnya secara permanen?
          </p>
          {deleteError && (
            <p className="mt-1.5 text-xs text-rose-400">{deleteError}</p>
          )}
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsConfirming(false)}
              disabled={isDeleting}
              className="min-h-10 rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs font-semibold text-zinc-300 transition-colors hover:bg-zinc-900 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50"
            >
              {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isDeleting ? "Menghapus..." : "Ya, Hapus Shift"}</span>
            </button>
          </div>
        </div>
      )}

      {item.takes.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-3 text-center text-xs text-zinc-400">
          Belum ada take tercatat pada shift ini.
        </p>
      ) : (
        <ul className="space-y-2">
          {item.takes.map((take) => (
            <li
              key={take.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800/80 bg-zinc-900/70 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-medium text-zinc-100">
                  {take.task_name}
                </p>
                <div className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-zinc-400">
                  <Clock3 className="h-3 w-3 shrink-0" />
                  <span>{formatTakeTimestamp(take.created_at)}</span>
                </div>
              </div>

              <span className="shrink-0 rounded-md border border-blue-500/25 bg-blue-500/10 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-blue-300">
                {formatMmSs(take.duration_seconds)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HistoryDateCard({
  day,
  isExpanded,
  onToggle,
  onShiftDeleted,
  onDayDeleted,
}: HistoryCardProps) {
  if (day.isDayOff) {
    return <DayOffHistoryCard day={day} onDayDeleted={onDayDeleted} />;
  }

  const targetSeconds = Math.max(0, Math.round(day.totalTargetMinutes * 60));
  const isTargetReached =
    targetSeconds > 0 && day.totalCollectedSeconds >= targetSeconds;
  const rawPercent =
    targetSeconds > 0 ? (day.totalCollectedSeconds / targetSeconds) * 100 : 0;
  const barPercent = Math.min(100, Math.max(0, rawPercent));
  const isMultiShift = day.shifts.length > 1;
  const singleShiftTask = !isMultiShift
    ? day.shifts[0]?.shift.task_name
    : null;

  return (
    <article className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className="w-full p-4 text-left transition-colors hover:bg-zinc-800/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
      >
        {/* Baris Atas: Tanggal + Info Shift & Badge Status + Chevron */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-zinc-50">
              {formatShiftDateLabel(day.shiftDate)}
            </h2>
            <p className="mt-0.5 truncate text-xs tabular-nums text-zinc-400">
              {isMultiShift
                ? `${day.shifts.length} Shift • Total ${day.totalWorkHours} Jam • Target ${day.totalTargetMinutes} mnt`
                : `Shift ${day.totalWorkHours} Jam • Target ${day.totalTargetMinutes} mnt`}
            </p>
            {singleShiftTask && (
              <p className="mt-1 flex items-center gap-1 truncate text-xs font-medium text-zinc-300">
                <Tag className="h-3 w-3 shrink-0 text-blue-400" />
                <span className="truncate">{singleShiftTask}</span>
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isTargetReached ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Tercapai</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300">
                <Clock className="h-3.5 w-3.5" />
                <span>Belum Tercapai</span>
              </span>
            )}

            <ChevronDown
              className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${
                isExpanded ? "rotate-180 text-zinc-200" : ""
              }`}
            />
          </div>
        </div>

        {/* Ringkasan per-shift jika ada lebih dari 1 shift di tanggal yang sama */}
        {isMultiShift && (
          <div className="mt-3 space-y-1.5 rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-2.5">
            {day.shifts.map((item) => (
              <div
                key={item.shift.id}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 font-semibold tabular-nums text-blue-400">
                    Shift {item.shiftNumber}:
                  </span>
                  <span className="truncate text-zinc-200">
                    {item.shift.task_name || "Shift Kerja"}
                  </span>
                </div>
                <span
                  className={`shrink-0 font-mono tabular-nums ${
                    item.isTargetReached ? "text-emerald-400" : "text-zinc-400"
                  }`}
                >
                  {formatMmSs(item.collectedSeconds)} /{" "}
                  {formatMmSs(item.targetSeconds)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Mini Progress Bar Total Harian */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isTargetReached ? "bg-emerald-500" : "bg-blue-600"
            }`}
            style={{ width: `${barPercent}%` }}
          />
        </div>

        {/* Ringkasan Angka: Total Durasi vs Target & Jumlah Take */}
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          <div className="tabular-nums">
            <span className="text-zinc-400">Durasi: </span>
            <span
              className={`font-semibold ${
                isTargetReached ? "text-emerald-400" : "text-zinc-50"
              }`}
            >
              {formatMmSs(day.totalCollectedSeconds)}
            </span>
            <span className="text-zinc-400">
              {" "}
              / {formatMmSs(targetSeconds)}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 font-medium tabular-nums text-zinc-300">
            <Film className="h-3.5 w-3.5 text-zinc-400" />
            <span>{day.totalTakesCount} take</span>
          </div>
        </div>
      </button>

      {/* Panel Accordion Rincian Daftar Task & Tombol Hapus per Shift */}
      {isExpanded && (
        <div className="space-y-4 border-t border-zinc-800 bg-zinc-950/60 px-4 py-3.5">
          {day.shifts.map((item) => (
            <ShiftHistorySection
              key={item.shift.id}
              shiftDate={day.shiftDate}
              item={item}
              isMultiShift={isMultiShift}
              onShiftDeleted={onShiftDeleted}
            />
          ))}
        </div>
      )}
    </article>
  );
}

export default function HistoryClient() {
  const [historyDays, setHistoryDays] = useState<DailyShiftHistory[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>(
    {}
  );
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  useEffect(() => {
    let isMounted = true;

    async function loadHistory() {
      try {
        const result = await fetchShiftsHistory();
        if (!isMounted) return;
        setHistoryDays(result);
        setLoadError(null);
      } catch (err) {
        if (!isMounted) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Gagal memuat riwayat shift dari Supabase."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadHistory();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await fetchShiftsHistory();
      setHistoryDays(result);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Gagal memuat riwayat shift dari Supabase."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const toggleDateCard = (shiftDate: string) => {
    setExpandedDates((prev) => ({
      ...prev,
      [shiftDate]: !prev[shiftDate],
    }));
  };

  const handleDayDeleted = (shiftDate: string) => {
    setHistoryDays((prev) => prev.filter((d) => d.shiftDate !== shiftDate));
  };

  const handleShiftDeleted = (shiftDate: string, deletedShiftId: string) => {
    setHistoryDays((prev) =>
      prev.flatMap((day) => {
        if (day.shiftDate !== shiftDate) return [day];

        const remainingShifts = day.shifts
          .filter((s) => s.shift.id !== deletedShiftId)
          .map((s, idx) => ({
            ...s,
            shiftNumber: idx + 1,
          }));

        if (remainingShifts.length === 0) {
          return [];
        }

        const totalWorkHours =
          Math.round(
            remainingShifts.reduce((sum, s) => sum + s.shift.work_hours, 0) *
              100
          ) / 100;
        const totalTargetMinutes =
          Math.round(
            remainingShifts.reduce(
              (sum, s) => sum + s.shift.target_minutes,
              0
            ) * 100
          ) / 100;
        const totalCollectedSeconds = remainingShifts.reduce(
          (sum, s) => sum + s.collectedSeconds,
          0
        );
        const totalTakesCount = remainingShifts.reduce(
          (sum, s) => sum + s.takes.length,
          0
        );

        return [
          {
            ...day,
            totalWorkHours,
            totalTargetMinutes,
            totalCollectedSeconds,
            totalTakesCount,
            shifts: remainingShifts,
          },
        ];
      })
    );
  };

  const filteredHistoryDays = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return historyDays.filter((day) => {
      // Filter berdasarkan Status
      if (statusFilter === "day_off" && !day.isDayOff) return false;
      if (statusFilter === "reached" && !isDayTargetReached(day)) return false;
      if (
        statusFilter === "not_reached" &&
        (day.isDayOff || isDayTargetReached(day))
      ) {
        return false;
      }

      // Filter berdasarkan pencarian task_name
      if (query.length > 0) {
        const matchesShiftTask = day.shifts.some((s) =>
          (s.shift.task_name ?? "").toLowerCase().includes(query)
        );
        const matchesTakeTask = day.shifts.some((s) =>
          s.takes.some((t) => t.task_name.toLowerCase().includes(query))
        );
        if (!matchesShiftTask && !matchesTakeTask) return false;
      }

      return true;
    });
  }, [historyDays, searchQuery, statusFilter]);

  const handleExportCsv = () => {
    if (filteredHistoryDays.length === 0) return;

    const headers = [
      "Tanggal",
      "Task",
      "Jam Kerja",
      "Target (Menit)",
      "Total Terekam (Menit)",
      "Jumlah Klip",
      "Status",
    ];

    const rows: string[][] = [];

    for (const day of filteredHistoryDays) {
      if (day.isDayOff) {
        rows.push([
          day.shiftDate,
          "Hari Libur",
          "0",
          "0",
          "0",
          "0",
          "Libur",
        ]);
        continue;
      }

      for (const item of day.shifts) {
        const recordedMinutes = Number(
          (item.collectedSeconds / 60).toFixed(2)
        );
        const statusLabel = item.isTargetReached
          ? "Tercapai"
          : "Belum Tercapai";

        rows.push([
          day.shiftDate,
          item.shift.task_name?.trim() || "Shift Kerja",
          String(item.shift.work_hours),
          String(item.shift.target_minutes),
          String(recordedMinutes),
          String(item.takes.length),
          statusLabel,
        ]);
      }
    }

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(","))
        .join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `riwayat-shift-video-${getLocalDateString()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasActiveFilter =
    searchQuery.trim().length > 0 || statusFilter !== "all";

  return (
    <main className="flex flex-1 flex-col gap-4 px-4 py-5">
      {/* Header Halaman History + Export CSV & Segarkan */}
      <header className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400">
            <History className="h-3.5 w-3.5 text-blue-400" />
            <span>Rekap Harian</span>
          </div>
          <h1 className="mt-1 truncate text-base font-semibold text-zinc-50">
            Riwayat Shift &amp; Video
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isLoading || filteredHistoryDays.length === 0}
            aria-label="Export riwayat ke CSV"
            className="flex min-h-10 items-center gap-1.5 rounded-lg border border-blue-500/35 bg-blue-600/15 px-3 text-xs font-semibold text-blue-300 transition-colors hover:bg-blue-600/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            aria-label="Muat ulang riwayat"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </header>

      {/* Search & Filter Status */}
      {!isLoading && historyDays.length > 0 && (
        <section
          aria-label="Pencarian dan filter riwayat"
          className="space-y-2.5"
        >
          {/* Input Search berdasarkan task_name */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama task..."
              aria-label="Cari berdasarkan nama task"
              className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 pl-10 pr-10 text-sm text-zinc-50 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Pill Buttons Filter Status */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {STATUS_FILTER_OPTIONS.map((opt) => {
              const isSelected = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={`min-h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? "border-blue-500 bg-blue-600/20 text-blue-300"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Error State */}
      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/50 bg-rose-500/10 px-4 py-3 text-xs text-rose-400"
        >
          Gagal memuat riwayat: {loadError}
        </div>
      )}

      {/* Daftar Kartu Riwayat per Tanggal */}
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Memuat riwayat shift"
          className="space-y-3"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-4 w-36 animate-pulse rounded bg-zinc-800" />
                  <div className="h-3 w-44 animate-pulse rounded bg-zinc-800/80" />
                </div>
                <div className="h-6 w-24 animate-pulse rounded-full bg-zinc-800" />
              </div>
              <div className="mt-3.5 h-2 w-full animate-pulse rounded-full bg-zinc-800" />
              <div className="mt-3 flex items-center justify-between">
                <div className="h-3.5 w-28 animate-pulse rounded bg-zinc-800/80" />
                <div className="h-3.5 w-16 animate-pulse rounded bg-zinc-800/80" />
              </div>
            </div>
          ))}
        </div>
      ) : historyDays.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/60 px-4 py-10 text-center">
          <p className="text-sm font-medium text-zinc-300">
            Belum ada riwayat shift
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Mulai shift dan catat video take di halaman Tracker untuk melihat
            rekap harian di sini.
          </p>
        </div>
      ) : filteredHistoryDays.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/60 px-4 py-8 text-center">
          <p className="text-sm font-medium text-zinc-300">
            Tidak ada riwayat yang cocok
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Coba ubah kata kunci pencarian atau pilih filter status lainnya.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
              }}
              className="mt-3 inline-flex min-h-9 items-center rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              Reset Filter
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredHistoryDays.map((day) => (
            <HistoryDateCard
              key={day.shiftDate}
              day={day}
              isExpanded={Boolean(expandedDates[day.shiftDate])}
              onToggle={() => toggleDateCard(day.shiftDate)}
              onShiftDeleted={handleShiftDeleted}
              onDayDeleted={handleDayDeleted}
            />
          ))}
        </div>
      )}
    </main>
  );
}

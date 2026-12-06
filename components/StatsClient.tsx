"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Clock,
  Flame,
  RefreshCw,
  Timer,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  type DailyShiftHistory,
  fetchShiftsHistory,
  getLocalDateString,
} from "@/lib/shifts";
import { formatMmSs } from "@/lib/videoTakes";

type ChartDayPoint = {
  dateStr: string;
  dayLabel: string;
  fullLabel: string;
  minutes: number;
  targetMinutes: number;
  takesCount: number;
  isDayOff: boolean;
  isTargetReached: boolean;
};

type TooltipProps = {
  active?: boolean;
  payload?: Array<{ payload: ChartDayPoint }>;
};

function CustomChartTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-lg border border-zinc-700 bg-zinc-900/95 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-zinc-100">{point.fullLabel}</p>
      {point.isDayOff ? (
        <p className="mt-1 font-medium text-sky-300">Hari Libur / Off</p>
      ) : (
        <div className="mt-1 space-y-0.5 tabular-nums">
          <p className="text-zinc-300">
            Terekam:{" "}
            <span
              className={`font-semibold ${
                point.isTargetReached ? "text-emerald-400" : "text-blue-400"
              }`}
            >
              {point.minutes} mnt
            </span>
          </p>
          {point.targetMinutes > 0 && (
            <p className="text-zinc-400">Target: {point.targetMinutes} mnt</p>
          )}
          <p className="text-zinc-400">Jumlah Klip: {point.takesCount} klip</p>
        </div>
      )}
    </div>
  );
}

function getLast7DaysLocal(): string[] {
  const dates: string[] = [];
  const now = new Date();
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - offset
    );
    dates.push(getLocalDateString(d));
  }
  return dates;
}

function formatDayShort(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  const d = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(d);
}

function formatDayFullShort(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  const d = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(d);
}

function isReached(day: DailyShiftHistory): boolean {
  if (day.isDayOff) return false;
  const targetSec = Math.max(0, Math.round(day.totalTargetMinutes * 60));
  return targetSec > 0 && day.totalCollectedSeconds >= targetSec;
}

function calculateWorkStreak(
  historyDays: DailyShiftHistory[],
  todayStr: string
): number {
  // Abaikan hari libur (is_day_off === true)
  const workDays = historyDays.filter((d) => !d.isDayOff);
  if (workDays.length === 0) return 0;

  let startIndex = 0;
  // Jika hari ini masih berjalan dan belum 100%, jangan patahkan streak hari sebelumnya
  if (workDays[0].shiftDate === todayStr && !isReached(workDays[0])) {
    startIndex = 1;
  }

  let streak = 0;
  for (let i = startIndex; i < workDays.length; i++) {
    if (isReached(workDays[i])) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export default function StatsClient() {
  const [historyDays, setHistoryDays] = useState<DailyShiftHistory[]>([]);
  const [last7Dates, setLast7Dates] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadStats() {
      const localDates = getLast7DaysLocal();
      try {
        const result = await fetchShiftsHistory();
        if (!isMounted) return;
        setLast7Dates(localDates);
        setHistoryDays(result);
        setLoadError(null);
      } catch (err) {
        if (!isMounted) return;
        setLast7Dates(localDates);
        setLoadError(
          err instanceof Error
            ? err.message
            : "Gagal memuat data statistik dari Supabase."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadStats();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    const localDates = getLast7DaysLocal();
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await fetchShiftsHistory();
      setLast7Dates(localDates);
      setHistoryDays(result);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data statistik dari Supabase."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const { weeklySeconds, weeklyTakes, avgClipSeconds, streakDays, chartData } =
    useMemo(() => {
      const todayStr = last7Dates[last7Dates.length - 1] ?? "";
      const byDate = new Map<string, DailyShiftHistory>();
      for (const day of historyDays) {
        byDate.set(day.shiftDate, day);
      }

      const points: ChartDayPoint[] = last7Dates.map((dateStr) => {
        const day = byDate.get(dateStr);
        const collectedSec = day && !day.isDayOff ? day.totalCollectedSeconds : 0;
        const takesCount = day && !day.isDayOff ? day.totalTakesCount : 0;

        return {
          dateStr,
          dayLabel: formatDayShort(dateStr),
          fullLabel: formatDayFullShort(dateStr),
          minutes: Number((collectedSec / 60).toFixed(1)),
          targetMinutes: day && !day.isDayOff ? day.totalTargetMinutes : 0,
          takesCount,
          isDayOff: Boolean(day?.isDayOff),
          isTargetReached: day ? isReached(day) : false,
        };
      });

      const weekSec = last7Dates.reduce((sum, dateStr) => {
        const day = byDate.get(dateStr);
        return sum + (day && !day.isDayOff ? day.totalCollectedSeconds : 0);
      }, 0);

      const weekClips = points.reduce((sum, p) => sum + p.takesCount, 0);

      let allSeconds = 0;
      let allClips = 0;
      for (const day of historyDays) {
        if (!day.isDayOff) {
          allSeconds += day.totalCollectedSeconds;
          allClips += day.totalTakesCount;
        }
      }

      const avgSec = allClips > 0 ? Math.round(allSeconds / allClips) : 0;
      const streak = calculateWorkStreak(historyDays, todayStr);

      return {
        weeklySeconds: weekSec,
        weeklyTakes: weekClips,
        avgClipSeconds: avgSec,
        streakDays: streak,
        chartData: points,
      };
    }, [historyDays, last7Dates]);

  const weeklyTotalMinutes = Math.round(weeklySeconds / 60);
  const weeklyHours = Math.floor(weeklyTotalMinutes / 60);
  const weeklyRemMinutes = weeklyTotalMinutes % 60;

  return (
    <main className="flex flex-1 flex-col gap-4 px-4 py-5">
      {/* Header Halaman Stats */}
      <header className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400">
            <BarChart3 className="h-3.5 w-3.5 text-blue-400" />
            <span>Analitik Performa</span>
          </div>
          <h1 className="mt-1 truncate text-base font-semibold text-zinc-50">
            Statistik &amp; Tren Mingguan
          </h1>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
          aria-label="Muat ulang statistik"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
          />
        </button>
      </header>

      {/* Error State */}
      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/50 bg-rose-500/10 px-4 py-3 text-xs text-rose-400"
        >
          Gagal memuat statistik: {loadError}
        </div>
      )}

      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Memuat statistik"
          className="space-y-4"
        >
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="h-3.5 w-36 animate-pulse rounded bg-zinc-800" />
            <div className="mt-2.5 h-8 w-44 animate-pulse rounded bg-zinc-800" />
            <div className="mt-2 h-3 w-32 animate-pulse rounded bg-zinc-800/80" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="h-24 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900" />
            <div className="h-24 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900" />
          </div>
          <div className="h-64 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900" />
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <section
            aria-label="Ringkasan statistik utama"
            className="space-y-3"
          >
            {/* Card 1: Total Durasi Minggu Ini */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Total Durasi 7 Hari Terakhir
                </span>
                <Clock className="h-4 w-4 text-blue-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                <span className="text-3xl font-bold tracking-tight text-zinc-50">
                  {weeklyTotalMinutes} mnt
                </span>
                <span className="text-sm font-medium text-zinc-400">
                  ({weeklyHours}j {String(weeklyRemMinutes).padStart(2, "0")}m)
                </span>
              </div>
              <p className="mt-1 text-xs tabular-nums text-zinc-400">
                Dari {weeklyTakes} klip terekam dalam 7 hari terakhir
              </p>
            </div>

            {/* Card 2 & 3: Rata-rata per Klip & Streak */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Rata-rata / Klip
                  </span>
                  <Timer className="h-4 w-4 shrink-0 text-blue-400" />
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums text-zinc-50">
                  {formatMmSs(avgClipSeconds)}
                </p>
                <p className="mt-1 text-xs tabular-nums text-zinc-400">
                  {avgClipSeconds > 0
                    ? `${(avgClipSeconds / 60).toFixed(1)} mnt / klip`
                    : "Belum ada klip"}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Target Streak
                  </span>
                  <Flame
                    className={`h-4 w-4 shrink-0 ${
                      streakDays > 0 ? "text-emerald-400" : "text-zinc-500"
                    }`}
                  />
                </div>
                <p
                  className={`mt-2 text-2xl font-bold tabular-nums ${
                    streakDays > 0 ? "text-emerald-400" : "text-zinc-50"
                  }`}
                >
                  {streakDays} Hari
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  Hari kerja 100% (libur diabaikan)
                </p>
              </div>
            </div>
          </section>

          {/* Grafik Batang Mingguan (Recharts) */}
          <section
            aria-label="Grafik menit terekam 7 hari terakhir"
            className="rounded-xl border border-zinc-800 bg-zinc-900 p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-zinc-50">
                  Durasi Harian (7 Hari Terakhir)
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Total menit video terekam per hari
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  100%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-blue-600" />
                  Progres
                </span>
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 4, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#27272a"
                  />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fill: "#a1a1aa", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#a1a1aa", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    content={<CustomChartTooltip />}
                    cursor={{ fill: "rgba(39, 39, 42, 0.55)" }}
                  />
                  <Bar
                    dataKey="minutes"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  >
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.dateStr}
                        fill={
                          entry.isTargetReached
                            ? "#10b981"
                            : entry.minutes > 0
                              ? "#2563eb"
                              : "#27272a"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

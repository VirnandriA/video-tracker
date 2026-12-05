import { supabase } from "@/lib/supabase";
import type { Shift, VideoTake } from "@/types/database";

export type ShiftHistoryItem = {
  shift: Shift;
  shiftNumber: number;
  collectedSeconds: number;
  targetSeconds: number;
  isTargetReached: boolean;
  takes: VideoTake[];
};

export type DailyShiftHistory = {
  shiftDate: string;
  isDayOff: boolean;
  totalWorkHours: number;
  totalTargetMinutes: number;
  totalCollectedSeconds: number;
  totalTakesCount: number;
  shifts: ShiftHistoryItem[];
};

/**
 * Mengambil tanggal lokal pengguna dalam format YYYY-MM-DD
 * agar tidak meleset karena perbedaan zona waktu UTC pada pagi hari.
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Memformat string tanggal YYYY-MM-DD menjadi label bahasa Indonesia yang ringkas,
 * contoh: "Sabtu, 5 Des 2026".
 */
export function formatShiftDateLabel(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Menghitung target durasi video dalam menit sesuai aturan SOP:
 * Target Video (menit) = Durasi Shift (jam) × 30.
 */
export function calculateTargetMinutes(workHours: number): number {
  if (!Number.isFinite(workHours) || workHours <= 0) return 0;
  return Math.round(workHours * 30 * 100) / 100;
}

/**
 * Menormalisasi nilai kolom dari baris tabel `shifts`.
 */
function normalizeShift(row: Shift): Shift {
  const isDayOff = Boolean(row.is_day_off);
  const workHours = isDayOff ? 0 : Number(row.work_hours);
  const rawTarget = isDayOff
    ? 0
    : row.target_minutes !== null && row.target_minutes !== undefined
      ? Number(row.target_minutes)
      : calculateTargetMinutes(workHours);

  return {
    ...row,
    work_hours: workHours,
    target_minutes: rawTarget,
    task_name: row.task_name ?? null,
    is_day_off: isDayOff,
  };
}

/**
 * Mengambil SEMUA shift pada tanggal tertentu (default: hari ini),
 * diurutkan berdasarkan waktu pembuatan (Shift 1, Shift 2, dst.).
 */
export async function fetchTodayShifts(
  shiftDate: string = getLocalDateString()
): Promise<Shift[]> {
  const { data, error } = await supabase
    .from("shifts")
    .select("*")
    .eq("shift_date", shiftDate)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(normalizeShift);
}

/**
 * Membuat shift kerja baru atau memperbarui shift kerja yang sudah ada.
 * Mendukung kolom `target_minutes` baik sebagai GENERATED ALWAYS maupun kolom NUMERIC biasa.
 */
export async function saveTodayShift(params: {
  workHours: number;
  taskName: string;
  shiftDate?: string;
  existingShiftId?: string;
}): Promise<Shift> {
  const trimmedTaskName = params.taskName.trim();
  if (!trimmedTaskName) {
    throw new Error("Nama task shift wajib diisi.");
  }

  const shiftDate = params.shiftDate ?? getLocalDateString();
  const roundedHours = Math.round(params.workHours * 100) / 100;
  const computedTarget = calculateTargetMinutes(roundedHours);

  if (params.existingShiftId) {
    const { data, error } = await supabase
      .from("shifts")
      .update({
        work_hours: roundedHours,
        task_name: trimmedTaskName,
        is_day_off: false,
      })
      .eq("id", params.existingShiftId)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23502") {
        const retry = await supabase
          .from("shifts")
          .update({
            work_hours: roundedHours,
            target_minutes: computedTarget,
            task_name: trimmedTaskName,
            is_day_off: false,
          })
          .eq("id", params.existingShiftId)
          .select("*")
          .single();

        if (retry.error) throw new Error(retry.error.message);
        return normalizeShift(retry.data);
      }
      throw new Error(error.message);
    }

    return normalizeShift(data);
  }

  const { data, error } = await supabase
    .from("shifts")
    .insert({
      shift_date: shiftDate,
      work_hours: roundedHours,
      task_name: trimmedTaskName,
      is_day_off: false,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23502") {
      const retry = await supabase
        .from("shifts")
        .insert({
          shift_date: shiftDate,
          work_hours: roundedHours,
          target_minutes: computedTarget,
          task_name: trimmedTaskName,
          is_day_off: false,
        })
        .select("*")
        .single();

      if (retry.error) throw new Error(retry.error.message);
      return normalizeShift(retry.data);
    }
    throw new Error(error.message);
  }

  return normalizeShift(data);
}

/**
 * Menandai tanggal hari ini sebagai Hari Libur (`is_day_off: true`, `work_hours: 0`, `task_name: 'Hari Libur'`).
 */
export async function createDayOffShift(
  shiftDate: string = getLocalDateString()
): Promise<Shift> {
  const { data, error } = await supabase
    .from("shifts")
    .insert({
      shift_date: shiftDate,
      work_hours: 0,
      task_name: "Hari Libur",
      is_day_off: true,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23502") {
      const retry = await supabase
        .from("shifts")
        .insert({
          shift_date: shiftDate,
          work_hours: 0,
          target_minutes: 0,
          task_name: "Hari Libur",
          is_day_off: true,
        })
        .select("*")
        .single();

      if (retry.error) throw new Error(retry.error.message);
      return normalizeShift(retry.data);
    }
    throw new Error(error.message);
  }

  return normalizeShift(data);
}

/**
 * Menghapus baris shift beserta seluruh `video_takes` terkait berdasarkan ID shift.
 * Menghapus `video_takes` terlebih dahulu memastikan penghapusan tetap aman meskipun
 * constraint foreign key di database belum disetel ke ON DELETE CASCADE.
 */
export async function deleteShiftById(shiftId: string): Promise<void> {
  const { error: takesError } = await supabase
    .from("video_takes")
    .delete()
    .eq("shift_id", shiftId);

  if (takesError) {
    throw new Error(takesError.message);
  }

  const { error: shiftError } = await supabase
    .from("shifts")
    .delete()
    .eq("id", shiftId);

  if (shiftError) {
    throw new Error(shiftError.message);
  }
}

/**
 * Mengambil seluruh riwayat shift beserta relasi `video_takes` dari Supabase,
 * dikelompokkan berdasarkan tanggal (urutan tanggal terbaru di atas) dan mendukung
 * multi-shift dalam 1 tanggal maupun kartu khusus Hari Libur (`is_day_off: true`).
 */
export async function fetchShiftsHistory(): Promise<DailyShiftHistory[]> {
  const { data, error } = await supabase
    .from("shifts")
    .select("*, video_takes(*)")
    .order("shift_date", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  const groupedByDate = new Map<
    string,
    {
      shiftDate: string;
      rawEntries: Array<{ shift: Shift; takes: VideoTake[] }>;
    }
  >();

  for (const row of data ?? []) {
    const normalizedShift = normalizeShift(row);
    const rawTakes = Array.isArray(row.video_takes) ? row.video_takes : [];
    const normalizedTakes: VideoTake[] = rawTakes
      .map((take) => ({
        ...take,
        duration_seconds: Number(take.duration_seconds),
      }))
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

    const existing = groupedByDate.get(normalizedShift.shift_date);
    if (existing) {
      existing.rawEntries.push({
        shift: normalizedShift,
        takes: normalizedTakes,
      });
    } else {
      groupedByDate.set(normalizedShift.shift_date, {
        shiftDate: normalizedShift.shift_date,
        rawEntries: [{ shift: normalizedShift, takes: normalizedTakes }],
      });
    }
  }

  const result: DailyShiftHistory[] = [];

  for (const [, group] of groupedByDate) {
    const workEntries = group.rawEntries.filter((e) => !e.shift.is_day_off);
    const isDayOffOnly =
      workEntries.length === 0 &&
      group.rawEntries.some((e) => e.shift.is_day_off);

    if (isDayOffOnly) {
      const dayOffItems: ShiftHistoryItem[] = group.rawEntries.map(
        (entry, idx) => ({
          shift: entry.shift,
          shiftNumber: idx + 1,
          collectedSeconds: 0,
          targetSeconds: 0,
          isTargetReached: true,
          takes: [],
        })
      );

      result.push({
        shiftDate: group.shiftDate,
        isDayOff: true,
        totalWorkHours: 0,
        totalTargetMinutes: 0,
        totalCollectedSeconds: 0,
        totalTakesCount: 0,
        shifts: dayOffItems,
      });
      continue;
    }

    const shifts: ShiftHistoryItem[] = workEntries.map((entry, idx) => {
      const collectedSeconds = entry.takes.reduce(
        (sum, t) => sum + t.duration_seconds,
        0
      );
      const targetSeconds = Math.max(
        0,
        Math.round(entry.shift.target_minutes * 60)
      );
      return {
        shift: entry.shift,
        shiftNumber: idx + 1,
        collectedSeconds,
        targetSeconds,
        isTargetReached: targetSeconds > 0 && collectedSeconds >= targetSeconds,
        takes: entry.takes,
      };
    });

    const totalWorkHours =
      Math.round(
        shifts.reduce((sum, s) => sum + s.shift.work_hours, 0) * 100
      ) / 100;
    const totalTargetMinutes =
      Math.round(
        shifts.reduce((sum, s) => sum + s.shift.target_minutes, 0) * 100
      ) / 100;
    const totalCollectedSeconds = shifts.reduce(
      (sum, s) => sum + s.collectedSeconds,
      0
    );
    const totalTakesCount = shifts.reduce((sum, s) => sum + s.takes.length, 0);

    result.push({
      shiftDate: group.shiftDate,
      isDayOff: false,
      totalWorkHours,
      totalTargetMinutes,
      totalCollectedSeconds,
      totalTakesCount,
      shifts,
    });
  }

  return result;
}

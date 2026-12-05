import { supabase } from "@/lib/supabase";
import type { VideoTake } from "@/types/database";

export const MIN_TAKE_SECONDS = 60;
export const MAX_TAKE_SECONDS = 900;

/**
 * Memformat total detik ke dalam format mm:ss (contoh: 04:35, 45:20, 180:00).
 */
export function formatMmSs(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Memformat timestamp ISO (`created_at`) ke jam lokal HH:mm (contoh: 20:15).
 */
export function formatTakeTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "--:--";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(".", ":");
}

function normalizeTake(row: VideoTake): VideoTake {
  return {
    ...row,
    duration_seconds: Number(row.duration_seconds),
  };
}

/**
 * Mengambil seluruh daftar video take untuk satu shift aktif (terbaru di atas).
 */
export async function fetchTakesByShiftId(
  shiftId: string
): Promise<VideoTake[]> {
  const { data, error } = await supabase
    .from("video_takes")
    .select("*")
    .eq("shift_id", shiftId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(normalizeTake);
}

/**
 * Memperbarui nama task dan durasi take di tabel `video_takes` dengan validasi SOP.
 */
export async function updateVideoTake(params: {
  id: string;
  taskName: string;
  durationSeconds: number;
}): Promise<VideoTake> {
  const trimmedName = params.taskName.trim();
  if (!trimmedName) {
    throw new Error("Nama task tidak boleh kosong.");
  }

  if (
    !Number.isInteger(params.durationSeconds) ||
    params.durationSeconds < MIN_TAKE_SECONDS ||
    params.durationSeconds > MAX_TAKE_SECONDS
  ) {
    throw new Error(
      "Durasi take wajib berada di antara 60 sampai 900 detik (1–15 menit)."
    );
  }

  const { data, error } = await supabase
    .from("video_takes")
    .update({
      task_name: trimmedName,
      duration_seconds: params.durationSeconds,
    })
    .eq("id", params.id)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return normalizeTake(data);
}

/**
 * Menghapus satu baris video take dari tabel `video_takes`.
 */
export async function deleteVideoTake(id: string): Promise<void> {
  const { error } = await supabase.from("video_takes").delete().eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

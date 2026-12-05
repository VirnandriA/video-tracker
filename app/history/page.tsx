import type { Metadata } from "next";
import HistoryClient from "@/components/HistoryClient";

export const metadata: Metadata = {
  title: "Riwayat — Shift & Video Data Tracker",
  description: "Rekap harian riwayat shift kerja dan pencapaian durasi video.",
};

export default function HistoryPage() {
  return <HistoryClient />;
}

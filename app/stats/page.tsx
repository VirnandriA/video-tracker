import type { Metadata } from "next";
import StatsClient from "@/components/StatsClient";

export const metadata: Metadata = {
  title: "Statistik — Shift & Video Tracker",
  description:
    "Ringkasan performa mingguan, rata-rata durasi klip, streak target, dan grafik 7 hari terakhir.",
};

export default function StatsPage() {
  return <StatsClient />;
}

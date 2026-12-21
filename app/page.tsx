"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import DashboardHeader from "@/components/DashboardHeader";
import PriceCard from "@/components/PriceCard";
import PriceChart from "@/components/PriceChart";
import ForecastCard from "@/components/ForecastCard";
import PriceHistoryTable from "@/components/PriceHistoryTable";
import { formatPrice } from "@/lib/format";
import type {
  Metal,
  MetalsResponse,
  GoldPrice,
  GoldHistoryResponse,
  SpotResponse,
} from "@/types/market";
import GoldChart from "@/components/gold/GoldChart";
import { fetchWithRetry } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Home() {
  const [metals, setMetals] = useState<Metal[]>([]);
  const [goldHistory, setGoldHistory] = useState<GoldPrice[]>([]);
  const [spot, setSpot] = useState<SpotResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!API_URL) {
      setError("NEXT_PUBLIC_API_URL is not configured");
      setLoading(false);
      return;
    }

    const fetchMarketData = async () => {
      try {
        const [metalsResponse, historyResponse] = await Promise.all([
          fetchWithRetry(`${API_URL}/metals`),
          fetchWithRetry(`${API_URL}/metals/gold/history`),
        ]);

        if (!metalsResponse.ok || !historyResponse.ok) {
          throw new Error("Could not load market data");
        }

        const metalsData: MetalsResponse = await metalsResponse.json();
        const historyData: GoldHistoryResponse = await historyResponse.json();

        setMetals(metalsData.metals);
        setGoldHistory(historyData.prices);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    void fetchMarketData();
  }, []);

  useEffect(() => {
    if (!API_URL) return;

    let cancelled = false;

    const fetchSpot = async () => {
      try {
        const response = await fetchWithRetry(`${API_URL}/metals/spot`);
        if (!response.ok) throw new Error("Live price request failed");

        const data: SpotResponse = await response.json();
        if (!cancelled) setSpot(data);
      } catch (err) {
        console.error("Spot price error:", err);
      }
    };

    void fetchSpot();
    const interval = setInterval(fetchSpot, 60000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const gold =
    spot?.gold.price ?? metals.find(metal => metal.symbol === "XAU")?.price;

  const silver =
    spot?.silver.price ?? metals.find(metal => metal.symbol === "XAG")?.price;

  const isStale =
    spot?.stale === true || (spot?.data_state?.age_seconds ?? 0) > 180;

  return (
    <main className="h-screen overflow-hidden bg-[#09090b] text-white">
      <div className="flex h-full">
        <Sidebar />

        <div className="min-w-0 flex-1 overflow-y-auto scroll-smooth">
          <div className="mx-auto w-full max-w-[1600px] px-4 pb-6 pt-20 sm:px-8 md:py-6 lg:px-10">
            {" "}
            {/* Dashboard Header */}
            <section id="dashboard" className="mb-8 scroll-mt-6">
              <DashboardHeader isStale={isStale} updatedAt={spot?.updated_at} />
            </section>
            {/* Market Overview */}
            {error && (
              <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
                {error}
              </div>
            )}
            <section className="mb-10 grid scroll-mt-6 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <PriceCard
                label="Gold / XAU"
                badge={{ text: "GOLD", tone: "gold" }}
                value={gold ? formatPrice(gold) : "—"}
                hint="USD / Troy Ounce"
                loading={loading}
              />
              <PriceCard
                label="Silver / XAG"
                badge={{ text: "SILVER", tone: "silver" }}
                value={silver ? formatPrice(silver) : "—"}
                hint="USD / Troy Ounce"
                loading={loading}
              />
              {/* <PriceCard
                label="Historical Gold Data"
                badge={{ text: "HISTORY", tone: "neutral" }}
                value={goldHistory.length.toLocaleString("en-US")}
                hint="Daily price records available"
                loading={loading}
              /> */}
            </section>
            {/* 7-Day AI Forecast */}
            <section id="forecast" className="mb-10 scroll-mt-6">
              <GoldChart />
            </section>
            {/* Forecast Performance */}
            <section className="mb-10 scroll-mt-6">
              <ForecastCard />
            </section>
            {/* Market Analysis */}
            <section id="analysis" className="mb-10 scroll-mt-6">
              <div className="mb-5">
                <h2 className="text-lg font-semibold text-white">
                  Market Analysis
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Historical gold price movement and market trends
                </p>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <PriceChart prices={goldHistory} loading={loading} />
              </div>
            </section>
            {/* Price History */}
            <section id="history" className="mb-10 scroll-mt-6">
              <PriceHistoryTable prices={goldHistory} loading={loading} />
            </section>
            {/* Footer */}
            <footer className="flex flex-col gap-2 border-t border-zinc-800 py-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
              <span>AssetPulse · Asset Intelligence Platform</span>
              <span>Market data provided by connected API</span>
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}

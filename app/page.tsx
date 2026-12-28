"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import DashboardHeader from "@/components/DashboardHeader";
import PriceCard from "@/components/PriceCard";
import PriceChart from "@/components/PriceChart";
import ForecastCard from "@/components/ForecastCard";
import PriceHistoryTable from "@/components/PriceHistoryTable";
import { formatPrice } from "@/lib/format";
import type {
  GoldPrice,
  GoldHistoryResponse,
  SpotResponse,
} from "@/types/market";
import GoldChart from "@/components/gold/GoldChart";
import { fetchWithRetry } from "@/lib/api";
import type { Metal } from "@/components/MetalToggle";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

function HomeContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const metalParam = searchParams.get("metal");
  const selectedMetal: Metal = metalParam === "silver" ? "silver" : "gold";

  const handleMetalChange = (metal: Metal) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("metal", metal);

    // Preserve the current URL hash.
    const hash = window.location.hash;

    router.replace(`${pathname}?${params.toString()}${hash}`, {
      scroll: false,
    });
  };

  // Restore the requested section when the page is opened or refreshed.
  useEffect(() => {
    const hash = window.location.hash;

    if (!hash) return;

    const targetId = decodeURIComponent(hash.slice(1));
    const target = document.getElementById(targetId);

    if (!target) return;

    requestAnimationFrame(() => {
      target.scrollIntoView({
        behavior: "auto",
        block: "start",
      });
    });
  }, []);

  const [goldHistory, setGoldHistory] = useState<GoldPrice[]>([]);
  const [silverHistory, setSilverHistory] = useState<GoldPrice[]>([]);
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
        const historyResponse = await fetchWithRetry(
          `${API_URL}/metals/gold/history`,
        );

        const silverHistoryResponse = await fetchWithRetry(
          `${API_URL}/metals/XAG/history`,
        );

        if (!silverHistoryResponse.ok) {
          throw new Error("Could not load silver history");
        }

        const silverHistoryData: GoldHistoryResponse =
          await silverHistoryResponse.json();

        setSilverHistory(silverHistoryData.prices);

        if (!historyResponse.ok) {
          throw new Error("Could not load market history");
        }

        const historyData: GoldHistoryResponse = await historyResponse.json();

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

        if (!response.ok) {
          throw new Error("Live price request failed");
        }

        const data: SpotResponse = await response.json();

        if (!cancelled) {
          setSpot(data);
        }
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

  const gold = spot?.gold.price;
  const silver = spot?.silver.price;

  const isStale =
    spot?.stale === true || (spot?.data_state?.age_seconds ?? 0) > 180;

  const priceLoading = spot === null;

  return (
    <main className="h-screen overflow-hidden bg-[#09090b] text-white">
      <div className="flex h-full">
        <Sidebar />

        <div
          id="dashboard-scroll-container"
          className="min-w-0 flex-1 overflow-y-auto scroll-smooth"
        >
          <div className="mx-auto w-full max-w-[1600px] px-4 pb-6 pt-20 sm:px-8 md:py-6 lg:px-10">
            <section id="dashboard" className="mb-8 scroll-mt-6">
              <DashboardHeader isStale={isStale} updatedAt={spot?.updated_at} />
            </section>

            {error && (
              <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
                {error}
              </div>
            )}

            <section className="mb-10 grid scroll-mt-6 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <PriceCard
                label="Gold / XAU"
                badge={{ text: "GOLD", tone: "gold" }}
                value={gold != null ? formatPrice(gold) : "—"}
                hint="USD / Troy Ounce"
                loading={priceLoading}
              />

              <PriceCard
                label="Silver / XAG"
                badge={{ text: "SILVER", tone: "silver" }}
                value={silver != null ? formatPrice(silver) : "—"}
                hint="USD / Troy Ounce"
                loading={priceLoading}
              />
            </section>

            <section id="forecast" className="mb-10 scroll-mt-6">
              <GoldChart
                goldPrices={goldHistory}
                silverPrices={silverHistory}
                metal={selectedMetal}
                onMetalChange={handleMetalChange}
              />
            </section>

            <section className="mb-10 scroll-mt-6">
              <ForecastCard />
            </section>

            <section id="analysis" className="mb-10 scroll-mt-6">
              <div className="mb-5">
                <h2 className="text-lg font-semibold text-white">
                  Market Analysis
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Historical metal price movement and market trends
                </p>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <PriceChart
                  prices={goldHistory}
                  silverPrices={silverHistory}
                  loading={loading}
                  metal={selectedMetal}
                  onMetalChange={handleMetalChange}
                />
              </div>
            </section>

            <section id="history" className="mb-10 scroll-mt-6">
              <PriceHistoryTable
                prices={goldHistory}
                silverPrices={silverHistory}
                loading={loading}
                metal={selectedMetal}
                onMetalChange={handleMetalChange}
              />
            </section>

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

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#09090b]" />}>
      <HomeContent />
    </Suspense>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { formatDate, formatPrice } from "@/lib/format";
import type { GoldPrice } from "@/types/market";
import MetalToggle, { type Metal } from "./MetalToggle";

type Props = {
  readonly prices: GoldPrice[];
  readonly silverPrices: GoldPrice[];
  readonly loading: boolean;
  readonly metal: Metal;
  readonly onMetalChange: (metal: Metal) => void;
};

const PAGE_SIZE = 10;

export default function PriceHistoryTable({
  prices,
  silverPrices,
  loading,
  metal,
  onMetalChange,
}: Props) {
  const [searchDate, setSearchDate] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [currentPage, setCurrentPage] = useState(1);

  const activePrices = metal === "gold" ? prices : silverPrices;

  const filteredHistory = useMemo(() => {
    const filtered = activePrices.filter(item =>
      searchDate ? item.date.includes(searchDate) : true,
    );

    return sortOrder === "newest" ? [...filtered].reverse() : filtered;
  }, [activePrices, searchDate, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(page => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedHistory = filteredHistory.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <section
      id="history"
      className="rounded-2xl border border-zinc-800 bg-[#111114] p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">Price History</h3>
          <p className="mt-1 text-xs text-zinc-500">
            Historical {metal} market data
          </p>
        </div>

        <MetalToggle
          value={metal}
          onChange={nextMetal => {
            setCurrentPage(1);
            onMetalChange(nextMetal);
          }}
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <input
          type="date"
          value={searchDate}
          onChange={event => {
            setSearchDate(event.target.value);
            setCurrentPage(1);
          }}
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white"
        />

        <select
          value={sortOrder}
          onChange={event => {
            setSortOrder(event.target.value as "newest" | "oldest");
            setCurrentPage(1);
          }}
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-500">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Close (USD)</th>
              <th className="px-4 py-3 text-right">High (USD)</th>
              <th className="px-4 py-3 text-right">Low (USD)</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              Array.from({ length: PAGE_SIZE }).map((_, index) => (
                <tr key={index} className="border-b border-zinc-800/70">
                  {[1, 2, 3, 4].map(cell => (
                    <td key={cell} className="px-4 py-4">
                      <div
                        className={`h-4 animate-pulse rounded bg-zinc-800 ${
                          cell === 1 ? "w-28" : "ml-auto w-20"
                        }`}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : paginatedHistory.length > 0 ? (
              paginatedHistory.map(item => (
                <tr
                  key={item.date}
                  className="border-b border-zinc-800/70 transition hover:bg-zinc-900/70"
                >
                  <td className="px-4 py-4 text-zinc-300">
                    {formatDate(item.date)}
                  </td>
                  <td className="px-4 py-4 text-right font-medium text-white">
                    {formatPrice(item.close)}
                  </td>
                  <td className="px-4 py-4 text-right text-emerald-400">
                    {formatPrice(item.high)}
                  </td>
                  <td className="px-4 py-4 text-right text-red-400">
                    {formatPrice(item.low)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-zinc-500"
                >
                  No historical records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-500">
        <span>
          {filteredHistory.length} records · Page {currentPage} of {totalPages}
        </span>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
            disabled={currentPage === 1}
            className="rounded-lg border border-zinc-700 px-4 py-2 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-30"
          >
            Previous
          </button>

          <button
            type="button"
            onClick={() =>
              setCurrentPage(page => Math.min(totalPages, page + 1))
            }
            disabled={currentPage === totalPages}
            className="rounded-lg border border-zinc-700 px-4 py-2 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-30"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}

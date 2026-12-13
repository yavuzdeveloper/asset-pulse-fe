type GoldChartLoadingProps = {};

export function GoldChartLoading() {
  return (
    <section className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-5 shadow-sm animate-pulse">
      <div className="mb-5">
        <div className="h-6 w-64 rounded bg-zinc-700" />
        <div className="mt-2 h-4 w-80 max-w-full rounded bg-zinc-800" />
      </div>

      <div className="mb-5 flex gap-2">
        <div className="h-7 w-28 rounded-md bg-zinc-800" />
        <div className="h-7 w-20 rounded-md bg-zinc-800" />
      </div>

      <div className="mb-5 flex flex-wrap gap-5">
        {[1, 2, 3, 4, 5].map(item => (
          <div key={item} className="flex items-center gap-2">
            <div className="h-0.5 w-5 rounded bg-zinc-700" />
            <div className="h-3 w-20 rounded bg-zinc-800" />
          </div>
        ))}
      </div>

      <div className="relative h-[440px] w-full overflow-hidden rounded-lg border border-zinc-800/70 bg-zinc-950/40">
        <div className="absolute inset-0 flex flex-col justify-between p-5">
          {[1, 2, 3, 4, 5].map(item => (
            <div
              key={item}
              className="w-full border-t border-dashed border-zinc-800"
            />
          ))}
        </div>

        <div className="absolute inset-x-5 bottom-12 top-10 flex items-end gap-2 opacity-40">
          {[35, 48, 40, 58, 45, 65, 52, 72, 60, 78, 68, 88, 72, 95].map(
            (height, index) => (
              <div
                key={index}
                className="flex-1 rounded-t-sm bg-zinc-700"
                style={{ height: `${height}%` }}
              />
            ),
          )}
        </div>

        <div className="absolute bottom-3 left-5 right-5 flex justify-between">
          {[1, 2, 3, 4, 5].map(item => (
            <div key={item} className="h-3 w-10 rounded bg-zinc-800" />
          ))}
        </div>
      </div>

      <div className="mt-4 h-3 w-3/4 rounded bg-zinc-800" />
    </section>
  );
}

export function GoldChartError({ message }: { readonly message: string }) {
  return (
    <section className="flex min-h-[220px] w-full flex-col items-center justify-center rounded-xl border border-red-900/50 bg-zinc-900 p-8 text-center shadow-sm">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-400">
        <span className="text-2xl font-semibold">!</span>
      </div>

      <h3 className="text-lg font-semibold text-white">
        Unable to Load Gold Chart
      </h3>

      <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-400">
        {message}
      </p>
    </section>
  );
}

export function GoldChartEmpty() {
  return (
    <section className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-8 text-center shadow-sm">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 text-zinc-400">
        <span className="text-xl">∅</span>
      </div>

      <h3 className="font-semibold text-white">No Chart Data Available</h3>

      <p className="mt-2 text-sm text-zinc-400">
        Gold price history and forecast data are currently unavailable. Please
        try again later.
      </p>
    </section>
  );
}

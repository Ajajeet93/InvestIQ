export default function Header() {
  return (
    <header className="w-full py-10 text-center animate-fade-in">
      <div className="flex items-center justify-center gap-2 mb-3">
        <span className="text-3xl" role="img" aria-label="chart">📊</span>
        <h1 className="text-3xl sm:text-4xl font-bold text-surface-900 tracking-tight">
          Invest<span className="text-brand-600">IQ</span>
        </h1>
      </div>
      <p className="text-surface-500 text-base sm:text-lg max-w-md mx-auto leading-relaxed">
        AI‑powered investment research — enter a company and receive an instant,
        data‑driven analysis.
      </p>
    </header>
  );
}

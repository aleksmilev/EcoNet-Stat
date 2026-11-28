import { useEffect, useState } from "react";
import { Link, Route, Routes } from "react-router-dom";

type ReadyResponse = {
  status: string;
  mongo?: string;
};

function HomePage() {
  const [ready, setReady] = useState<ReadyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/v1/health/ready");
        const data = (await res.json()) as ReadyResponse;
        if (!cancelled) {
          setReady(data);
          if (!res.ok) {
            setError(`HTTP ${res.status}`);
          }
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen p-8">
      <header className="mb-10">
        <p className="text-sm text-ink-muted mb-1">EcoNet Stat</p>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          Основа на проекта
        </h1>
        <p className="mt-2 text-ink-secondary max-w-xl">
          Фаза 01 — работещ локален стек. Визуалната референция остава в{" "}
          <code className="text-sm">demo-v1.html</code> (непроменен).
        </p>
      </header>

      <section className="rounded-lg border border-zinc-200 bg-white p-6 max-w-lg shadow-sm">
        <h2 className="font-display text-lg font-semibold mb-3">
          Състояние на API
        </h2>
        {error && (
          <p className="text-red-600 text-sm mb-2">Грешка: {error}</p>
        )}
        {ready ? (
          <pre className="text-sm bg-zinc-50 p-3 rounded border border-zinc-100 overflow-x-auto">
            {JSON.stringify(ready, null, 2)}
          </pre>
        ) : (
          <p className="text-ink-muted text-sm">Зареждане…</p>
        )}
      </section>

      <p className="mt-8 text-sm text-ink-muted">
        <Link to="/about" className="underline underline-offset-2">
          За средата
        </Link>
      </p>
    </div>
  );
}

function AboutPage() {
  return (
    <div className="min-h-screen p-8 max-w-xl">
      <Link to="/" className="text-sm text-ink-muted underline">
        ← Назад
      </Link>
      <h1 className="font-display text-2xl font-bold mt-4">Локална разработка</h1>
      <p className="mt-3 text-ink-secondary text-sm leading-relaxed">
        Frontend на порт 5173 проксира <code>/api/v1</code> към Next.js backend.
        MongoDB е само във вътрешната Docker мрежа.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/about" element={<AboutPage />} />
    </Routes>
  );
}
import { ThemeToggle } from "./_showcase/ThemeToggle";
import { CopyButton } from "./_showcase/CopyButton";
import { HeroGrid } from "./_showcase/hero-grid";
import { DemoTabs } from "./_showcase/demo-tabs";
import { CompareTable } from "./_showcase/compare-table";

const GITHUB = "https://github.com/harimalam/tenag";
const NPM = "https://www.npmjs.com/package/tenag-grid";

const features: { title: string; text: string; icon: string }[] = [
  { title: "Built for big data", text: "Row and column virtualization keep 100,000+ rows and 500 columns smooth.", icon: "M13 2 3 14h9l-1 8 10-12h-9l1-8z" },
  { title: "Everything “Enterprise”, free", text: "Grouping, pivot, Excel export, range selection, master/detail, tree data. MIT, no keys.", icon: "M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z" },
  { title: "Looks like yours", text: "Plain CSS variables in a cascade layer. Works with or without Tailwind, dark mode and RTL built in.", icon: "M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3c2.2 0 3.7-1.5 3.7-3.7C21 6.6 17 3 12 3zM7.5 12a1 1 0 1 0 0-.01M10 8a1 1 0 1 0 0-.01M15 8a1 1 0 1 0 0-.01" },
  { title: "Accessible", text: "ARIA grid roles, full keyboard navigation and screen-reader labels, checked with axe.", icon: "M12 4a2 2 0 1 0 0 .01M4 8l8 2 8-2M12 10v5m-3 7 3-7 3 7" },
  { title: "Server friendly", text: "TanStack Query hooks for paging, infinite scroll, block loading and optimistic edits.", icon: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" },
  { title: "Spreadsheet feel", text: "Copy and paste, fill handle, undo/redo, inline editors with validation.", icon: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14" },
  { title: "Next.js ready", text: "App Router, SSR-safe, with “use client” boundaries already in place.", icon: "M12 2l9 5v10l-9 5-9-5V7zM12 12l9-5M12 12v10M12 12 3 7" },
  { title: "Open and typed", text: "Written in TypeScript, on TanStack Table, Virtual and Query. Contributions welcome.", icon: "M8 9l-4 3 4 3M16 9l4 3-4 3M14 5l-4 14" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const usage = `import { DataGrid } from "tenag-grid";
import "tenag-grid/styles.css";

export function Employees({ rows }) {
  return (
    <DataGrid
      data={rows}
      columns={columns}
      getRowId={(r) => r.id}
      height={560}
      filterable
      quickFilter
      excelExport
    />
  );
}`;

export default function Page() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md dark:border-slate-800/70 dark:bg-slate-950/80">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <a href="#top" className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <span aria-hidden className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm text-white">10</span>
            tenAG
          </a>
          <div className="ml-4 hidden gap-5 text-sm text-slate-600 md:flex dark:text-slate-300">
            <a className="hover:text-slate-900 dark:hover:text-white" href="#demo">Demo</a>
            <a className="hover:text-slate-900 dark:hover:text-white" href="#features">Features</a>
            <a className="hover:text-slate-900 dark:hover:text-white" href="#more">More demos</a>
            <a className="hover:text-slate-900 dark:hover:text-white" href="#compare">Compare</a>
            <a className="hover:text-slate-900 dark:hover:text-white" href="#install">Install</a>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <a href={GITHUB} className="hidden text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline dark:text-slate-300 dark:hover:text-white">GitHub</a>
            <a href={NPM} className="hidden text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline dark:text-slate-300 dark:hover:text-white">npm</a>
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <main id="top">
        <section className="hero-glow">
          <div className="mx-auto max-w-6xl px-5 pb-6 pt-16 text-center md:pt-24">
            <p className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-3 py-1 text-xs font-medium text-slate-600 backdrop-blur dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> MIT licensed · no license keys · no watermarks
            </p>
            <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl">
              The free data grid for{" "}
              <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">React and Next.js</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
              Grouping, pivot, Excel export, range selection and server-side rows, the features that need AG Grid Enterprise, under the MIT license.
            </p>
            <div className="mx-auto mt-8 flex max-w-md items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left font-mono text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <code><span className="text-slate-400">$</span> npm install tenag-grid</code>
              <CopyButton text="npm install tenag-grid" />
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a href="#demo" className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 dark:bg-white dark:text-slate-900">Try the live demo</a>
              <a href={GITHUB} className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">Star on GitHub</a>
            </div>
            <dl className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
              {[["100k+", "rows, virtualized"], ["44 kB", "gzipped, plus TanStack"], ["200+", "unit tests"], ["MIT", "free, forever"]].map(([n, l]) => (
                <div key={l}>
                  <dt className="text-2xl font-bold tracking-tight">{n}</dt>
                  <dd className="text-xs text-slate-500 dark:text-slate-400">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="demo" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-20 pt-10">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-indigo-500/5 sm:p-5 dark:border-slate-800 dark:bg-slate-950 dark:shadow-black/40">
            <HeroGrid />
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-20">
          <h2 className="text-3xl font-bold tracking-tight">Everything you expect from a serious grid</h2>
          <p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-400">Built on TanStack Table v9, Virtual and Query. You own the data; the grid never mutates it.</p>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <li key={f.title} className="rounded-2xl border border-slate-200 p-5 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:hover:border-indigo-500/50">
                <span className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300"><Icon d={f.icon} /></span>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="more" className="scroll-mt-20 bg-slate-50 py-20 dark:bg-slate-900/40">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-3xl font-bold tracking-tight">More live demos</h2>
            <p className="mb-8 mt-2 max-w-2xl text-slate-600 dark:text-slate-400">Each one is a real grid. Switch the theme in the corner to see both.</p>
            <DemoTabs />
          </div>
        </section>

        <section id="compare" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <h2 className="text-3xl font-bold tracking-tight">tenAG or AG Grid?</h2>
          <p className="mb-8 mt-2 max-w-2xl text-slate-600 dark:text-slate-400">
            AG Grid is excellent and far more mature. tenAG is for projects that want the Enterprise-style features without a commercial license.
          </p>
          <CompareTable />
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            AG Grid columns follow its public documentation; tiers change, so check ag-grid.com before deciding. tenAG is React only and young: expect rough edges and report them.
          </p>
        </section>

        <section id="install" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-24">
          <h2 className="text-3xl font-bold tracking-tight">Up and running in a minute</h2>
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-5 text-slate-100 dark:border-slate-800">
              <div className="mb-3 flex items-center justify-between text-xs text-slate-400"><span>Install</span><CopyButton text="npm install tenag-grid" /></div>
              <pre className="overflow-x-auto font-mono text-sm leading-relaxed"><code>{`npm install tenag-grid
# or: pnpm add tenag-grid
# peers: react, react-dom`}</code></pre>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-5 text-slate-100 dark:border-slate-800">
              <div className="mb-3 flex items-center justify-between text-xs text-slate-400"><span>Use</span><CopyButton text={usage} /></div>
              <pre className="overflow-x-auto font-mono text-[13px] leading-relaxed"><code>{usage}</code></pre>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-10 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5">
          <p>MIT © tenAG contributors. Not affiliated with AG Grid.</p>
          <div className="flex gap-5">
            <a className="hover:text-slate-900 dark:hover:text-white" href={GITHUB}>GitHub</a>
            <a className="hover:text-slate-900 dark:hover:text-white" href={NPM}>npm</a>
            <a className="hover:text-slate-900 dark:hover:text-white" href={`${GITHUB}/blob/main/CONTRIBUTING.md`}>Contribute</a>
          </div>
        </div>
      </footer>
    </>
  );
}

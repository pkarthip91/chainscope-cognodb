"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  CircleDot,
  Database,
  Factory,
  GitBranch,
  Globe2,
  Network,
  RefreshCcw,
  Route,
  Search,
  ShieldAlert,
  Sparkles,
  Zap
} from "lucide-react";
import DependencyGraph from "./DependencyGraph";
import ThemeToggle from "./ThemeToggle";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Skeleton } from "./ui/skeleton";

async function getJson(url) {
  const response = await fetch(url, { cache: "no-store" });
  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.error || "Request failed");
    error.detail = data.detail;
    throw error;
  }

  return data;
}

function SeverityBadge({ value }) {
  const normalized = String(value || "Low").toLowerCase();
  const variant = normalized === "high" ? "danger" : normalized === "medium" ? "warning" : "success";
  return <Badge variant={variant}>{value || "Low"}</Badge>;
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [events, setEvents] = useState([]);
  const [risks, setRisks] = useState([]);
  const [productId, setProductId] = useState("");
  const [eventId, setEventId] = useState("");
  const [graph, setGraph] = useState({ nodes: [], edges: [], paths: [] });
  const [impact, setImpact] = useState({ event: null, products: [], paths: [] });
  const [loading, setLoading] = useState(true);
  const [graphLoading, setGraphLoading] = useState(false);
  const [impactLoading, setImpactLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadBaseData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [summaryData, productData, eventData, riskData] = await Promise.all([
        getJson("/api/summary"),
        getJson("/api/products"),
        getJson("/api/events"),
        getJson("/api/risks")
      ]);

      setSummary(summaryData);
      setProducts(productData);
      setEvents(eventData);
      setRisks(riskData);

      const firstProduct = productData[0]?.id || "";
      const firstEvent = eventData[0]?.id || "";
      setProductId((current) => current || firstProduct);
      setEventId((current) => current || firstEvent);
    } catch (err) {
      setError({ message: err.message, detail: err.detail });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    if (!productId) return;

    let cancelled = false;
    setGraphLoading(true);

    getJson(`/api/explore?productId=${encodeURIComponent(productId)}`)
      .then((data) => {
        if (!cancelled) setGraph(data);
      })
      .catch((err) => {
        if (!cancelled) setError({ message: err.message, detail: err.detail });
      })
      .finally(() => {
        if (!cancelled) setGraphLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [productId]);

  const analyzeImpact = useCallback(async () => {
    if (!eventId) return;
    setImpactLoading(true);
    setError(null);

    try {
      const data = await getJson(`/api/impact?eventId=${encodeURIComponent(eventId)}`);
      setImpact(data);
    } catch (err) {
      setError({ message: err.message, detail: err.detail });
    } finally {
      setImpactLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (eventId) analyzeImpact();
  }, [eventId, analyzeImpact]);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === productId),
    [products, productId]
  );

  return (
    <main className="min-h-screen bg-background text-foreground">
      <Header connected={!loading && !error} />

      <div className="mx-auto w-full max-w-[1480px] px-4 pb-14 pt-6 sm:px-6 lg:px-8">
        <Hero />

        {error ? <ErrorBanner error={error} onRetry={loadBaseData} /> : null}

        <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Graph summary">
          {loading ? (
            Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-[118px]" />)
          ) : (
            <>
              <MetricCard icon={Database} label="Graph nodes" value={summary?.nodes || 0} helper="Connected entities" />
              <MetricCard icon={GitBranch} label="Relationships" value={summary?.relationships || 0} helper="Graph connections" />
              <MetricCard icon={Boxes} label="Products" value={summary?.products || 0} helper="Products being traced" />
              <MetricCard icon={ShieldAlert} label="Risk scenarios" value={summary?.events || 0} helper="Disruptions to simulate" />
            </>
          )}
        </section>

        <section id="dependency-explorer" className="mt-5 scroll-mt-24">
          <Card className="overflow-hidden">
            <CardHeader className="gap-5 border-b border-border bg-card/80 lg:flex-row lg:items-end lg:justify-between lg:space-y-0">
              <div>
                <SectionEyebrow number="01" label="Dependency explorer" />
                <CardTitle className="mt-2 text-xl sm:text-2xl">Trace a product across the supply network</CardTitle>
                <CardDescription className="mt-2 max-w-2xl leading-6">
                  Follow the graph from product to component, supplier and operating region. Drag any node to inspect the network your way.
                </CardDescription>
              </div>
              <div className="w-full lg:w-[320px]">
                <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <Search className="h-3.5 w-3.5" /> Select product
                </label>
                <Select value={productId} onValueChange={setProductId}>
                  <SelectTrigger><SelectValue placeholder="Choose a product" /></SelectTrigger>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="grid xl:grid-cols-[minmax(0,1fr)_340px]">
                <div className="min-w-0 border-b border-border xl:border-b-0 xl:border-r">
                  <div className="flex flex-col gap-3 border-b border-border bg-muted/20 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">{selectedProduct?.name || "Product graph"}</h3>
                        <Badge variant="secondary">Interactive</Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">Drag nodes · scroll to zoom · drag canvas to pan · use minimap to navigate</p>
                    </div>
                    <GraphLegend />
                  </div>
                  {graphLoading ? <Skeleton className="h-[620px] rounded-none" /> : <DependencyGraph graph={graph} />}
                </div>

                <aside className="bg-muted/10">
                  <div className="border-b border-border px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold">Dependency paths</h3>
                        <p className="mt-1 text-xs text-muted-foreground">Readable path-by-path explanation</p>
                      </div>
                      <Badge variant="outline">{graph.paths?.length || 0} paths</Badge>
                    </div>
                  </div>
                  <div className="max-h-[620px] space-y-3 overflow-y-auto p-4">
                    {!graphLoading && !graph.paths?.length ? (
                      <EmptyState title="No paths found" description="Try another product in the selector above." />
                    ) : (
                      graph.paths?.slice(0, 12).map((path, index) => (
                        <PathCard path={path} key={`${path.component}-${path.supplier}-${index}`} />
                      ))
                    )}
                  </div>
                </aside>
              </div>
            </CardContent>
          </Card>
        </section>

        <section id="impact-analysis" className="mt-5 scroll-mt-24">
          <Card>
            <CardHeader className="gap-5 lg:flex-row lg:items-end lg:justify-between lg:space-y-0">
              <div>
                <SectionEyebrow number="02" label="Multi-hop impact analysis" />
                <CardTitle className="mt-2 text-xl sm:text-2xl">Simulate a disruption and see downstream impact</CardTitle>
                <CardDescription className="mt-2 max-w-2xl leading-6">
                  The query traverses Risk event → Region → Supplier → Component → Product to reveal indirect exposure.
                </CardDescription>
              </div>
              <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                <div className="w-full lg:w-[360px]">
                  <Select value={eventId} onValueChange={setEventId}>
                    <SelectTrigger><SelectValue placeholder="Choose a risk scenario" /></SelectTrigger>
                    <SelectContent>
                      {events.map((event) => (
                        <SelectItem key={event.id} value={event.id}>{event.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={analyzeImpact} disabled={impactLoading || !eventId} className="gap-2">
                  <Zap className="h-4 w-4" /> {impactLoading ? "Analyzing…" : "Analyze impact"}
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              {impactLoading ? (
                <Skeleton className="h-[260px]" />
              ) : impact.event ? (
                <div className="grid gap-4 xl:grid-cols-[420px_minmax(0,1fr)]">
                  <ScenarioSummary impact={impact} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    {impact.products.length === 0 ? (
                      <div className="sm:col-span-2"><EmptyState title="No products impacted" description="This scenario has no downstream product exposure in the seed dataset." /></div>
                    ) : (
                      impact.products.map((product) => <ImpactProduct key={product.id} product={product} />)
                    )}
                  </div>
                </div>
              ) : (
                <EmptyState title="Select a scenario" description="Choose a risk event above to calculate downstream impact." />
              )}
            </CardContent>
          </Card>
        </section>

        <section id="concentration-risk" className="mt-5 scroll-mt-24">
          <Card>
            <CardHeader className="gap-4 sm:flex-row sm:items-end sm:justify-between sm:space-y-0">
              <div>
                <SectionEyebrow number="03" label="Graph-native risk query" />
                <CardTitle className="mt-2 text-xl sm:text-2xl">Regional concentration risk</CardTitle>
                <CardDescription className="mt-2 max-w-2xl leading-6">
                  Find products with multiple component dependencies tied to the same region — a relationship-heavy query that graph traversal handles naturally.
                </CardDescription>
              </div>
              <Badge variant="secondary" className="w-fit"><Route className="h-3.5 w-3.5" /> Multi-hop query</Badge>
            </CardHeader>
            <CardContent>
              <RiskTable risks={risks} />
            </CardContent>
          </Card>
        </section>

        <footer className="flex flex-col gap-2 px-1 pt-7 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>ChainScope · WEXA AI CognoDB Assignment</span>
          <span>Next.js · Tailwind CSS · shadcn-style components · React Flow · CognoDB</span>
        </footer>
      </div>
    </main>
  );
}

function Header({ connected }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/88 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1480px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <Network className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">ChainScope</p>
            <p className="text-[10px] text-muted-foreground">Supply Chain Risk Explorer</p>
          </div>
        </div>

        <nav className="hidden items-center gap-1 rounded-xl border border-border bg-card p-1 lg:flex">
          <a className="rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground" href="#dependency-explorer">Dependencies</a>
          <a className="rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground" href="#impact-analysis">Impact</a>
          <a className="rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground" href="#concentration-risk">Risk query</a>
        </nav>

        <div className="flex items-center gap-2">
          <Badge variant={connected ? "success" : "secondary"} className="hidden sm:inline-flex">
            <CircleDot className="h-3 w-3" /> {connected ? "CognoDB connected" : "Connecting"}
          </Badge>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden rounded-[28px] border border-indigo-200/70 bg-gradient-to-br from-indigo-50 via-white to-sky-50 px-6 py-9 shadow-card dark:border-indigo-950 dark:from-indigo-950/55 dark:via-card dark:to-sky-950/35 sm:px-9 lg:px-12 lg:py-11">
      <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-indigo-300/20 blur-3xl dark:bg-indigo-500/10" />
      <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-sky-300/20 blur-3xl dark:bg-sky-500/10" />

      <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center">
        <div>
          <Badge variant="outline" className="border-indigo-200 bg-white/80 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" /> Graph-powered supply chain intelligence
          </Badge>
          <h1 className="mt-5 max-w-3xl text-3xl font-bold leading-[1.18] tracking-[-0.035em] sm:text-4xl lg:text-[46px]">
            Understand hidden dependencies before they become disruptions.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-[15px]">
            Explore product dependencies, inspect supplier and regional exposure, and simulate multi-hop disruption scenarios through an interactive CognoDB graph.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild className="gap-2">
              <a href="#dependency-explorer">Explore graph <ArrowRight className="h-4 w-4" /></a>
            </Button>
            <Button asChild variant="outline" className="gap-2 bg-background/70">
              <a href="#impact-analysis"><ShieldAlert className="h-4 w-4" /> Run scenario</a>
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          <HeroStep icon={Search} step="1" title="Choose a product" text="Start from a product and reveal its dependency chain." />
          <HeroStep icon={Network} step="2" title="Explore connections" text="Drag nodes, zoom the canvas and follow graph relationships." />
          <HeroStep icon={ShieldAlert} step="3" title="Test disruptions" text="See which products are affected through indirect graph paths." />
        </div>
      </div>
    </section>
  );
}

function HeroStep({ icon: Icon, step, title, text }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur dark:border-white/5 dark:bg-white/5">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-4 w-4" /></div>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Step {step}</p>
        <p className="mt-1 text-xs font-semibold">{title}</p>
        <p className="mt-1 text-[10px] leading-5 text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

function ErrorBanner({ error, onRetry }) {
  return (
    <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200 sm:flex-row sm:items-center">
      <AlertTriangle className="h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{error.message}</p>
        <p className="mt-1 text-xs opacity-80">{error.detail || "Please check your CognoDB connection and try again."}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-2 border-rose-200 bg-white/70 dark:border-rose-900 dark:bg-transparent">
        <RefreshCcw className="h-3.5 w-3.5" /> Retry
      </Button>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, helper }) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="flex items-center gap-4 p-5">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
        <div>
          <p className="text-2xl font-bold tracking-[-0.04em]">{value}</p>
          <p className="mt-0.5 text-xs font-semibold">{label}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{helper}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function SectionEyebrow({ number, label }) {
  return (
    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
      <span className="grid h-6 w-6 place-items-center rounded-lg bg-primary/10">{number}</span>
      <span>{label}</span>
    </div>
  );
}

function GraphLegend() {
  const items = [
    ["Product", "bg-orange-400"],
    ["Component", "bg-sky-400"],
    ["Supplier", "bg-violet-400"],
    ["Region", "bg-emerald-400"]
  ];
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[10px] text-muted-foreground">
      {items.map(([label, dot]) => <span key={label} className="flex items-center gap-1.5"><i className={`h-2 w-2 rounded-full ${dot}`} />{label}</span>)}
    </div>
  );
}

function PathCard({ path }) {
  return (
    <article className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Component</p>
          <h4 className="mt-1 truncate text-xs font-semibold">{path.component}</h4>
        </div>
        <SeverityBadge value={path.criticality} />
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px]">
        <Factory className="h-3.5 w-3.5 shrink-0 text-violet-500" />
        <span className="truncate font-medium">{path.supplier}</span>
        <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" />
        <Globe2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
        <span className="truncate">{path.region}</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
        <MiniStat value={`${path.leadTimeDays ?? "—"}d`} label="Lead time" />
        <MiniStat value={`${path.supplyShare ?? "—"}%`} label="Supply share" />
        <MiniStat value={path.regionRisk || "—"} label="Region risk" />
      </div>
    </article>
  );
}

function MiniStat({ value, label }) {
  return <div><p className="text-[11px] font-semibold">{value}</p><p className="mt-0.5 text-[9px] text-muted-foreground">{label}</p></div>;
}

function ScenarioSummary({ impact }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 text-white shadow-card dark:border-slate-700">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-500/15 text-rose-300"><ShieldAlert className="h-5 w-5" /></div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">{impact.event.name}</h3>
            <SeverityBadge value={impact.event.severity} />
          </div>
          <p className="mt-2 text-xs leading-6 text-slate-300">{impact.event.description}</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-800 pt-4">
        <div className="rounded-xl bg-white/5 p-3"><p className="text-xl font-bold">{impact.products.length}</p><p className="mt-1 text-[10px] text-slate-400">Impacted products</p></div>
        <div className="rounded-xl bg-white/5 p-3"><p className="text-xl font-bold">{impact.paths.length}</p><p className="mt-1 text-[10px] text-slate-400">Dependency paths</p></div>
      </div>
    </div>
  );
}

function ImpactProduct({ product }) {
  return (
    <article className="rounded-2xl border border-border bg-muted/20 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{product.category}</p>
          <h3 className="mt-1 text-sm font-semibold">{product.name}</h3>
        </div>
        <SeverityBadge value={product.maxCriticality} />
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">{product.affectedComponents.length} affected component(s)</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {product.affectedComponents.map((component) => (
          <Badge key={component} variant="outline" className="bg-background text-[9px] font-medium">{component}</Badge>
        ))}
      </div>
    </article>
  );
}

function RiskTable({ risks }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-left">
          <thead className="bg-muted/50">
            <tr className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">Region</th>
              <th className="px-4 py-3 font-semibold">Risk</th>
              <th className="px-4 py-3 font-semibold">Exposed components</th>
              <th className="px-4 py-3 font-semibold">Suppliers</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {risks.length ? risks.map((risk) => (
              <tr key={`${risk.productId}-${risk.region}`} className="transition-colors hover:bg-muted/30">
                <td className="px-4 py-4 text-xs font-semibold">{risk.product}</td>
                <td className="px-4 py-4 text-xs"><span className="flex items-center gap-2"><Globe2 className="h-3.5 w-3.5 text-muted-foreground" />{risk.region}</span></td>
                <td className="px-4 py-4"><SeverityBadge value={risk.riskLevel} /></td>
                <td className="px-4 py-4">
                  <p className="text-xs font-semibold">{risk.exposedComponents}</p>
                  <p className="mt-1 max-w-[320px] text-[10px] leading-5 text-muted-foreground">{risk.components.join(", ")}</p>
                </td>
                <td className="px-4 py-4 text-[10px] leading-5 text-muted-foreground">{risk.suppliers.join(", ")}</td>
              </tr>
            )) : (
              <tr><td colSpan="5" className="p-8"><EmptyState title="No concentration risks" description="No products currently match the concentration-risk rule." /></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="grid min-h-[150px] place-items-center rounded-2xl border border-dashed border-border bg-muted/20 p-6 text-center">
      <div>
        <div className="mx-auto grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 text-primary"><CheckCircle2 className="h-4 w-4" /></div>
        <p className="mt-3 text-xs font-semibold">{title}</p>
        <p className="mt-1 text-[10px] leading-5 text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

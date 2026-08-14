export default function Loading() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 text-foreground">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center shadow-card">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-[3px] border-muted border-t-primary" />
        <p className="mt-4 text-sm font-semibold">Loading ChainScope…</p>
        <p className="mt-1 text-xs text-muted-foreground">Connecting to your graph data.</p>
      </div>
    </main>
  );
}

"use client";

import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Button } from "../components/ui/button";

export default function GlobalError({ reset }) {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-card">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-lg font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">The page could not be loaded. Please try again.</p>
        <Button className="mt-5 gap-2" onClick={() => reset()}><RefreshCcw className="h-4 w-4" /> Retry</Button>
      </div>
    </main>
  );
}

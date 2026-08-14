import { NextResponse } from "next/server";

export function ok(data, status = 200) {
  return NextResponse.json(data, { status });
}

export function apiError(error, message = "Database request failed") {
  console.error(error);

  const isConfigError = error?.message?.includes("Missing CognoDB environment variables");

  return NextResponse.json(
    {
      error: isConfigError ? "CognoDB is not configured" : message,
      detail: isConfigError
        ? "Add COGNODB_URI, COGNODB_USERNAME and COGNODB_PASSWORD to your environment."
        : "The graph database may be temporarily unreachable. Please retry in a moment.",
    },
    { status: isConfigError ? 503 : 502 }
  );
}

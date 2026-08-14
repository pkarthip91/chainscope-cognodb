import { apiError, ok } from "../../../lib/api";
import { runQuery } from "../../../lib/neo4j";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const records = await runQuery(`
      MATCH (p:Product)
      RETURN p
      ORDER BY p.name
    `);

    return ok(
      records.map((record) => ({
        ...record.get("p").properties,
      }))
    );
  } catch (error) {
    return apiError(error, "Could not load products");
  }
}

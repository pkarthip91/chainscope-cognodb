import { apiError, ok } from "../../../lib/api";
import { runQuery } from "../../../lib/neo4j";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const records = await runQuery(`
      MATCH (n)
      WITH count(n) AS nodes
      OPTIONAL MATCH ()-[r]->()
      WITH nodes, count(r) AS relationships
      OPTIONAL MATCH (p:Product)
      WITH nodes, relationships, count(p) AS products
      OPTIONAL MATCH (e:RiskEvent)
      RETURN nodes, relationships, products, count(e) AS events
    `);

    const first = records[0];
    return ok({
      nodes: first?.get("nodes") || 0,
      relationships: first?.get("relationships") || 0,
      products: first?.get("products") || 0,
      events: first?.get("events") || 0,
    });
  } catch (error) {
    return apiError(error, "Could not load graph summary");
  }
}

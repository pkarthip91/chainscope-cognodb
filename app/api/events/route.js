import { apiError, ok } from "../../../lib/api";
import { runQuery } from "../../../lib/neo4j";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const records = await runQuery(`
      MATCH (e:RiskEvent)-[:AFFECTS]->(r:Region)
      RETURN e, collect(r.name) AS regions
      ORDER BY e.severity DESC, e.name
    `);

    return ok(
      records.map((record) => ({
        ...record.get("e").properties,
        regions: record.get("regions"),
      }))
    );
  } catch (error) {
    return apiError(error, "Could not load risk scenarios");
  }
}

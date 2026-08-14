import { apiError, ok } from "../../../lib/api";
import { runQuery } from "../../../lib/neo4j";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const records = await runQuery(`
      MATCH (p:Product)-[:USES]->(c:Component)-[:SUPPLIED_BY]->(s:Supplier)-[:OPERATES_IN]->(r:Region)
      WITH p, r, count(DISTINCT c) AS exposedComponents,
           collect(DISTINCT c.name) AS components,
           collect(DISTINCT s.name) AS suppliers
      WHERE exposedComponents >= 2
      RETURN p.id AS productId, p.name AS product,
             r.name AS region, r.riskLevel AS riskLevel,
             exposedComponents, components, suppliers
      ORDER BY exposedComponents DESC, product
      LIMIT 12
    `);

    return ok(
      records.map((record) => ({
        productId: record.get("productId"),
        product: record.get("product"),
        region: record.get("region"),
        riskLevel: record.get("riskLevel"),
        exposedComponents: record.get("exposedComponents"),
        components: record.get("components"),
        suppliers: record.get("suppliers"),
      }))
    );
  } catch (error) {
    return apiError(error, "Could not calculate concentration risks");
  }
}

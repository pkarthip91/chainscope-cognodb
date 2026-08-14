import { apiError, ok } from "../../../lib/api";
import { runQuery } from "../../../lib/neo4j";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId");

  if (!eventId) {
    return ok({ error: "eventId is required" }, 400);
  }

  try {
    const records = await runQuery(
      `
        MATCH (e:RiskEvent {id: $eventId})-[:AFFECTS]->(r:Region)
        MATCH (r)<-[:OPERATES_IN]-(s:Supplier)<-[sb:SUPPLIED_BY]-(c:Component)<-[u:USES]-(p:Product)
        RETURN e, r, s, c, p, sb, u
        ORDER BY p.name, c.name
      `,
      { eventId }
    );

    if (!records.length) {
      return ok({ event: null, products: [], paths: [] });
    }

    const productMap = new Map();
    const paths = [];
    let event = null;

    for (const record of records) {
      const e = record.get("e").properties;
      const r = record.get("r").properties;
      const s = record.get("s").properties;
      const c = record.get("c").properties;
      const p = record.get("p").properties;
      const sb = record.get("sb")?.properties || {};
      const u = record.get("u")?.properties || {};

      event = e;

      if (!productMap.has(p.id)) {
        productMap.set(p.id, {
          ...p,
          affectedComponents: new Set(),
          maxCriticality: "Low",
        });
      }

      const product = productMap.get(p.id);
      product.affectedComponents.add(c.name);
      if (u.criticality === "High") product.maxCriticality = "High";
      else if (u.criticality === "Medium" && product.maxCriticality !== "High") {
        product.maxCriticality = "Medium";
      }

      paths.push({
        product: p.name,
        component: c.name,
        supplier: s.name,
        region: r.name,
        criticality: u.criticality || "Unknown",
        leadTimeDays: sb.leadTimeDays || null,
      });
    }

    return ok({
      event,
      products: [...productMap.values()].map((product) => ({
        ...product,
        affectedComponents: [...product.affectedComponents],
      })),
      paths,
    });
  } catch (error) {
    return apiError(error, "Could not calculate disruption impact");
  }
}

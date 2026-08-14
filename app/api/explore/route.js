import { apiError, ok } from "../../../lib/api";
import { runQuery } from "../../../lib/neo4j";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");

  if (!productId) {
    return ok({ error: "productId is required" }, 400);
  }

  try {
    const records = await runQuery(
      `
        MATCH (p:Product {id: $productId})
        OPTIONAL MATCH (p)-[u:USES]->(c:Component)
        OPTIONAL MATCH (c)-[sb:SUPPLIED_BY]->(s:Supplier)
        OPTIONAL MATCH (s)-[op:OPERATES_IN]->(r:Region)
        RETURN p, c, s, r, u, sb, op
        ORDER BY c.name, s.name
      `,
      { productId }
    );

    if (!records.length) {
      return ok({ nodes: [], edges: [], paths: [] });
    }

    const nodeMap = new Map();
    const edgeMap = new Map();
    const paths = [];

    function addNode(entity, kind) {
      if (!entity) return;
      const props = entity.properties;
      nodeMap.set(props.id, {
        id: props.id,
        label: props.name,
        kind,
        meta: props,
      });
    }

    function addEdge(source, target, type, properties = {}) {
      if (!source || !target) return;
      const key = `${source.properties.id}-${target.properties.id}-${type}`;
      edgeMap.set(key, {
        id: key,
        source: source.properties.id,
        target: target.properties.id,
        type,
        properties,
      });
    }

    for (const record of records) {
      const p = record.get("p");
      const c = record.get("c");
      const s = record.get("s");
      const r = record.get("r");
      const u = record.get("u");
      const sb = record.get("sb");
      const op = record.get("op");

      addNode(p, "Product");
      addNode(c, "Component");
      addNode(s, "Supplier");
      addNode(r, "Region");

      addEdge(p, c, "USES", u?.properties || {});
      addEdge(c, s, "SUPPLIED_BY", sb?.properties || {});
      addEdge(s, r, "OPERATES_IN", op?.properties || {});

      if (c && s && r) {
        paths.push({
          product: p.properties.name,
          component: c.properties.name,
          supplier: s.properties.name,
          region: r.properties.name,
          criticality: u?.properties?.criticality || "Unknown",
          leadTimeDays: sb?.properties?.leadTimeDays || null,
          supplyShare: sb?.properties?.share || null,
          regionRisk: r.properties.riskLevel,
        });
      }
    }

    return ok({
      nodes: [...nodeMap.values()],
      edges: [...edgeMap.values()],
      paths,
    });
  } catch (error) {
    return apiError(error, "Could not explore this product graph");
  }
}

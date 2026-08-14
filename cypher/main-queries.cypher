// 1) Product dependency exploration: 3-hop traversal
MATCH (p:Product {id: $productId})
OPTIONAL MATCH (p)-[u:USES]->(c:Component)
OPTIONAL MATCH (c)-[sb:SUPPLIED_BY]->(s:Supplier)
OPTIONAL MATCH (s)-[:OPERATES_IN]->(r:Region)
RETURN p, c, s, r, u, sb;

// 2) Disruption blast radius: 4-hop traversal from scenario to impacted products
MATCH (e:RiskEvent {id: $eventId})-[:AFFECTS]->(r:Region)
MATCH (r)<-[:OPERATES_IN]-(s:Supplier)<-[sb:SUPPLIED_BY]-(c:Component)<-[u:USES]-(p:Product)
RETURN e, r, s, c, p, sb, u
ORDER BY p.name, c.name;

// 3) Relationally awkward concentration-risk query
MATCH (p:Product)-[:USES]->(c:Component)-[:SUPPLIED_BY]->(s:Supplier)-[:OPERATES_IN]->(r:Region)
WITH p, r,
     count(DISTINCT c) AS exposedComponents,
     collect(DISTINCT c.name) AS components,
     collect(DISTINCT s.name) AS suppliers
WHERE exposedComponents >= 2
RETURN p.name AS product, r.name AS region, r.riskLevel AS riskLevel,
       exposedComponents, components, suppliers
ORDER BY exposedComponents DESC, product;

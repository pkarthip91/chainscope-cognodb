import dotenv from "dotenv";
import neo4j from "neo4j-driver";

dotenv.config({ path: ".env.local" });
dotenv.config();

const uri = process.env.COGNODB_URI;
const username = process.env.COGNODB_USERNAME || "cognodb";
const password = process.env.COGNODB_PASSWORD;

if (!uri || !password) {
  console.error("Missing COGNODB_URI or COGNODB_PASSWORD. Copy .env.example to .env.local first.");
  process.exit(1);
}

const driver = neo4j.driver(uri, neo4j.auth.basic(username, password), {
  disableLosslessIntegers: true,
});

const products = [
  { id: "prod-atlasbook", name: "AtlasBook Pro", category: "Laptop", description: "High-performance notebook for creative professionals." },
  { id: "prod-pulsephone", name: "PulsePhone X", category: "Smartphone", description: "Premium mobile device with advanced imaging." },
  { id: "prod-homehub", name: "HomeHub Mini", category: "Smart Home", description: "Compact connected-home controller." },
  { id: "prod-visioncam", name: "VisionCam Pro", category: "Security", description: "Connected indoor security camera." },
  { id: "prod-roboclean", name: "RoboClean S1", category: "Home Appliance", description: "Autonomous robotic vacuum cleaner." },
];

const components = [
  { id: "cmp-processor", name: "Compute Processor", type: "Semiconductor" },
  { id: "cmp-memory", name: "LPDDR Memory", type: "Semiconductor" },
  { id: "cmp-display", name: "OLED Display", type: "Display" },
  { id: "cmp-battery", name: "Lithium Battery Pack", type: "Power" },
  { id: "cmp-chassis", name: "Aluminium Chassis", type: "Mechanical" },
  { id: "cmp-sensor", name: "Optical Sensor Array", type: "Sensor" },
  { id: "cmp-pcb", name: "Main Logic Board", type: "Electronics" },
  { id: "cmp-camera", name: "Camera Module", type: "Optics" },
  { id: "cmp-wifi", name: "Wi-Fi Module", type: "Connectivity" },
  { id: "cmp-controller", name: "Motor Controller", type: "Electronics" },
  { id: "cmp-motor", name: "Brushless Motor", type: "Mechanical" },
  { id: "cmp-power", name: "Power Adapter", type: "Power" },
];

const suppliers = [
  { id: "sup-silicon", name: "Silicon Harbor", country: "Taiwan", reliabilityScore: 92 },
  { id: "sup-memory", name: "Nova Memory", country: "South Korea", reliabilityScore: 95 },
  { id: "sup-display", name: "Aster Display", country: "South Korea", reliabilityScore: 91 },
  { id: "sup-battery", name: "VoltEdge Cells", country: "Malaysia", reliabilityScore: 88 },
  { id: "sup-mekong", name: "Mekong Precision", country: "Vietnam", reliabilityScore: 84 },
  { id: "sup-rhein", name: "Rhein Sensorics", country: "Germany", reliabilityScore: 96 },
  { id: "sup-pacific", name: "Pacific Circuits", country: "Taiwan", reliabilityScore: 89 },
  { id: "sup-monterrey", name: "Monterrey Assembly", country: "Mexico", reliabilityScore: 87 },
];

const regions = [
  { id: "reg-taiwan", name: "Taiwan", riskLevel: "High" },
  { id: "reg-korea", name: "South Korea", riskLevel: "Medium" },
  { id: "reg-malaysia", name: "Malaysia", riskLevel: "Low" },
  { id: "reg-vietnam", name: "Vietnam", riskLevel: "Medium" },
  { id: "reg-germany", name: "Germany", riskLevel: "Low" },
  { id: "reg-mexico", name: "Mexico", riskLevel: "Medium" },
];

const riskEvents = [
  { id: "evt-semiconductor", name: "Semiconductor logistics disruption", type: "Logistics", severity: "High", description: "Scenario: outbound semiconductor logistics from Taiwan are constrained for several weeks." },
  { id: "evt-pacific", name: "Pacific shipping delay", type: "Transport", severity: "Medium", description: "Scenario: shipping lead times from South Korea increase materially." },
  { id: "evt-battery", name: "Battery material shortage", type: "Supply", severity: "High", description: "Scenario: battery-cell output in Malaysia is temporarily reduced." },
  { id: "evt-port", name: "Regional port congestion", type: "Logistics", severity: "Medium", description: "Scenario: export handling capacity in Vietnam is constrained." },
  { id: "evt-energy", name: "Energy cost surge", type: "Operations", severity: "Medium", description: "Scenario: energy-intensive manufacturing in Germany faces short-term pressure." },
  { id: "evt-transit", name: "Cross-border transit slowdown", type: "Transport", severity: "Low", description: "Scenario: road-freight processing around Mexico slows temporarily." },
];

const uses = [
  ["prod-atlasbook", "cmp-processor", "High", 1], ["prod-atlasbook", "cmp-memory", "High", 2], ["prod-atlasbook", "cmp-display", "Medium", 1], ["prod-atlasbook", "cmp-battery", "Medium", 1], ["prod-atlasbook", "cmp-chassis", "Low", 1], ["prod-atlasbook", "cmp-wifi", "Medium", 1],
  ["prod-pulsephone", "cmp-processor", "High", 1], ["prod-pulsephone", "cmp-memory", "High", 1], ["prod-pulsephone", "cmp-display", "High", 1], ["prod-pulsephone", "cmp-battery", "High", 1], ["prod-pulsephone", "cmp-camera", "Medium", 2], ["prod-pulsephone", "cmp-pcb", "High", 1],
  ["prod-homehub", "cmp-processor", "Medium", 1], ["prod-homehub", "cmp-wifi", "High", 1], ["prod-homehub", "cmp-pcb", "Medium", 1], ["prod-homehub", "cmp-power", "Medium", 1],
  ["prod-visioncam", "cmp-processor", "Medium", 1], ["prod-visioncam", "cmp-sensor", "High", 1], ["prod-visioncam", "cmp-wifi", "High", 1], ["prod-visioncam", "cmp-pcb", "Medium", 1], ["prod-visioncam", "cmp-chassis", "Low", 1],
  ["prod-roboclean", "cmp-controller", "High", 1], ["prod-roboclean", "cmp-motor", "High", 2], ["prod-roboclean", "cmp-battery", "High", 1], ["prod-roboclean", "cmp-sensor", "Medium", 4], ["prod-roboclean", "cmp-pcb", "High", 1],
].map(([productId, componentId, criticality, quantity]) => ({ productId, componentId, criticality, quantity }));

const suppliedBy = [
  ["cmp-processor", "sup-silicon", 65, 28], ["cmp-processor", "sup-pacific", 35, 32],
  ["cmp-memory", "sup-memory", 100, 24],
  ["cmp-display", "sup-display", 100, 30],
  ["cmp-battery", "sup-battery", 75, 36], ["cmp-battery", "sup-monterrey", 25, 41],
  ["cmp-chassis", "sup-mekong", 100, 22],
  ["cmp-sensor", "sup-rhein", 70, 26], ["cmp-sensor", "sup-monterrey", 30, 33],
  ["cmp-pcb", "sup-pacific", 70, 29], ["cmp-pcb", "sup-mekong", 30, 34],
  ["cmp-camera", "sup-rhein", 100, 27],
  ["cmp-wifi", "sup-pacific", 60, 25], ["cmp-wifi", "sup-mekong", 40, 31],
  ["cmp-controller", "sup-pacific", 100, 30],
  ["cmp-motor", "sup-mekong", 70, 35], ["cmp-motor", "sup-monterrey", 30, 39],
  ["cmp-power", "sup-mekong", 100, 28],
].map(([componentId, supplierId, share, leadTimeDays]) => ({ componentId, supplierId, share, leadTimeDays }));

const operatesIn = [
  ["sup-silicon", "reg-taiwan"], ["sup-memory", "reg-korea"], ["sup-display", "reg-korea"],
  ["sup-battery", "reg-malaysia"], ["sup-mekong", "reg-vietnam"], ["sup-rhein", "reg-germany"],
  ["sup-pacific", "reg-taiwan"], ["sup-monterrey", "reg-mexico"],
].map(([supplierId, regionId]) => ({ supplierId, regionId }));

const affects = [
  ["evt-semiconductor", "reg-taiwan"], ["evt-pacific", "reg-korea"], ["evt-battery", "reg-malaysia"],
  ["evt-port", "reg-vietnam"], ["evt-energy", "reg-germany"], ["evt-transit", "reg-mexico"],
].map(([eventId, regionId]) => ({ eventId, regionId }));

const substitutes = [
  ["cmp-controller", "cmp-pcb", "Partial"],
  ["cmp-power", "cmp-battery", "Indirect"],
].map(([componentId, substituteId, compatibility]) => ({ componentId, substituteId, compatibility }));

async function seed() {
  const session = driver.session({ defaultAccessMode: neo4j.session.WRITE });

  try {
    console.log("Connecting to CognoDB…");
    await driver.verifyConnectivity();
    console.log("Connected. Resetting assignment dataset…");

    await session.run("MATCH (n) DETACH DELETE n");

    // Keep the seed script within portable openCypher features used by CognoDB.
    // The dataset is reset above, so MERGE remains deterministic and replay-safe.
    await session.run("UNWIND $rows AS row MERGE (n:Product {id: row.id}) SET n += row", { rows: products });
    await session.run("UNWIND $rows AS row MERGE (n:Component {id: row.id}) SET n += row", { rows: components });
    await session.run("UNWIND $rows AS row MERGE (n:Supplier {id: row.id}) SET n += row", { rows: suppliers });
    await session.run("UNWIND $rows AS row MERGE (n:Region {id: row.id}) SET n += row", { rows: regions });
    await session.run("UNWIND $rows AS row MERGE (n:RiskEvent {id: row.id}) SET n += row", { rows: riskEvents });

    await session.run(`
      UNWIND $rows AS row
      MATCH (p:Product {id: row.productId}), (c:Component {id: row.componentId})
      CREATE (p)-[:USES {criticality: row.criticality, quantity: row.quantity}]->(c)
    `, { rows: uses });

    await session.run(`
      UNWIND $rows AS row
      MATCH (c:Component {id: row.componentId}), (s:Supplier {id: row.supplierId})
      CREATE (c)-[:SUPPLIED_BY {share: row.share, leadTimeDays: row.leadTimeDays}]->(s)
    `, { rows: suppliedBy });

    await session.run(`
      UNWIND $rows AS row
      MATCH (s:Supplier {id: row.supplierId}), (r:Region {id: row.regionId})
      CREATE (s)-[:OPERATES_IN]->(r)
    `, { rows: operatesIn });

    await session.run(`
      UNWIND $rows AS row
      MATCH (e:RiskEvent {id: row.eventId}), (r:Region {id: row.regionId})
      CREATE (e)-[:AFFECTS]->(r)
    `, { rows: affects });

    await session.run(`
      UNWIND $rows AS row
      MATCH (c:Component {id: row.componentId}), (alt:Component {id: row.substituteId})
      CREATE (c)-[:SUBSTITUTE_FOR {compatibility: row.compatibility}]->(alt)
    `, { rows: substitutes });

    const result = await session.run(`
      MATCH (n)
      WITH count(n) AS nodes
      MATCH ()-[r]->()
      RETURN nodes, count(r) AS relationships
    `);

    const record = result.records[0];
    console.log(`Seed complete: ${record.get("nodes")} nodes, ${record.get("relationships")} relationships.`);
  } finally {
    await session.close();
    await driver.close();
  }
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});

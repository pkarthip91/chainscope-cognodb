import neo4j from "neo4j-driver";

const globalForNeo4j = globalThis;

function createDriver() {
  const uri = process.env.COGNODB_URI;
  const username = process.env.COGNODB_USERNAME || "cognodb";
  const password = process.env.COGNODB_PASSWORD;

  if (!uri || !password) {
    throw new Error(
      "Missing CognoDB environment variables. Set COGNODB_URI and COGNODB_PASSWORD."
    );
  }

  return neo4j.driver(uri, neo4j.auth.basic(username, password), {
    disableLosslessIntegers: true,
    maxConnectionPoolSize: 20,
    connectionAcquisitionTimeout: 10000,
  });
}

export function getDriver() {
  if (!globalForNeo4j.__chainscopeDriver) {
    globalForNeo4j.__chainscopeDriver = createDriver();
  }

  return globalForNeo4j.__chainscopeDriver;
}

export async function runQuery(cypher, params = {}) {
  const driver = getDriver();
  const session = driver.session({ defaultAccessMode: neo4j.session.READ });

  try {
    const result = await session.run(cypher, params);
    return result.records;
  } finally {
    await session.close();
  }
}

export async function verifyDatabase() {
  const driver = getDriver();
  await driver.verifyConnectivity();
}

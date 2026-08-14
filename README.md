# ChainScope — Supply Chain Risk Explorer

ChainScope is a graph-native web application for exploring product supply-chain dependencies and simulating downstream disruption impact. It was built for the WEXA AI CognoDB take-home assignment.

A non-technical user can select a product, visually trace its components → suppliers → regions, choose a disruption scenario, and immediately see which products and components are exposed.

> **Data note:** The companies, products, risk levels, and disruption events in this repository are realistic fictional scenario data created only for the assignment. They are not claims about real organizations or countries.

## Live demo

- **Hosted app:** `ADD_YOUR_VERCEL_URL_HERE`
- **Screen recording:** `ADD_YOUR_RECORDING_URL_HERE`
- **GitHub repository:** `ADD_YOUR_GITHUB_URL_HERE`

## Why a graph database?

The interesting questions in this use case are about **paths and shared dependencies**, not isolated rows:

- Which suppliers and regions sit behind a specific product?
- If a region is disrupted, what products are affected several relationships downstream?
- Which products have multiple component dependencies concentrated in the same region?
- Where do two products share hidden upstream suppliers?

A relational model can represent the same entities, but queries such as a 4-hop blast-radius analysis require several joins across mapping tables and become harder to evolve as new relationship types appear. In CognoDB, the model mirrors the domain directly and the impact query reads like the path we are trying to discover:

```cypher
(:RiskEvent)-[:AFFECTS]->(:Region)<-[:OPERATES_IN]-(:Supplier)<-[:SUPPLIED_BY]-(:Component)<-[:USES]-(:Product)
```

Adding another relationship, such as `SUBSTITUTE_FOR`, does not require redesigning a join-heavy query layer. Graph traversal is the primary operation rather than an implementation detail.

## Graph data model

```mermaid
graph LR
  Product -->|USES| Component
  Component -->|SUPPLIED_BY| Supplier
  Supplier -->|OPERATES_IN| Region
  RiskEvent -->|AFFECTS| Region
  Component -->|SUBSTITUTE_FOR| Component
```

### Node labels

| Label | Example properties |
| --- | --- |
| `Product` | `id`, `name`, `category`, `description` |
| `Component` | `id`, `name`, `type` |
| `Supplier` | `id`, `name`, `country`, `reliabilityScore` |
| `Region` | `id`, `name`, `riskLevel` |
| `RiskEvent` | `id`, `name`, `type`, `severity`, `description` |

### Relationship types

| Relationship | Properties | Meaning |
| --- | --- | --- |
| `USES` | `criticality`, `quantity` | Product depends on component |
| `SUPPLIED_BY` | `share`, `leadTimeDays` | Component is sourced from supplier |
| `OPERATES_IN` | — | Supplier operates in region |
| `AFFECTS` | — | Scenario affects a region |
| `SUBSTITUTE_FOR` | `compatibility` | Potential component alternative |

## Main user flows

1. **Dependency Explorer** — select a product and inspect the interactive network.
2. **Disruption Simulator** — select a risk event and run a 4-hop impact traversal.
3. **Concentration Risk** — identify products with multiple components tied to the same region.
4. **Failure States** — if CognoDB is unavailable or environment variables are missing, the UI shows a clear retryable error instead of silently failing.

## Tech stack

- Next.js App Router
- React
- JavaScript
- Tailwind CSS
- shadcn-style UI components built on Radix Select
- Poppins typography via `@fontsource/poppins`
- Lucide icons
- `next-themes` for light/dark mode (light by default)
- Official `neo4j-driver`
- CognoDB over `bolt+s://`
- openCypher
- React Flow (`@xyflow/react`) for draggable graph visualization and minimap

## Project structure

```text
wexa-chainscope/
├─ app/
│  ├─ api/
│  │  ├─ events/route.js
│  │  ├─ explore/route.js
│  │  ├─ impact/route.js
│  │  ├─ products/route.js
│  │  ├─ risks/route.js
│  │  └─ summary/route.js
│  ├─ error.js
│  ├─ globals.css
│  ├─ layout.js
│  ├─ loading.js
│  └─ page.js
├─ components/
│  ├─ Dashboard.js
│  └─ DependencyGraph.js
├─ cypher/
│  └─ main-queries.cypher
├─ docs/
│  └─ screenshots/
├─ lib/
│  ├─ api.js
│  └─ neo4j.js
├─ scripts/
│  └─ seed.js
├─ .env.example
└─ README.md
```

## CognoDB setup

1. Create a CognoDB Cloud account.
2. Create a free **c0** database instance.
3. Save the generated password immediately; it is shown only once.
4. Copy the `bolt+s://...` connection URI.
5. In this project, copy `.env.example` to `.env.local`.

```bash
cp .env.example .env.local
```

Then set:

```env
COGNODB_URI=bolt+s://<instance-id>.databases.cognodb.cloud
COGNODB_USERNAME=cognodb
COGNODB_PASSWORD=<your-password>
```

Never commit `.env.local`.

## Install and run

```bash
npm install
npm run seed
npm run dev
```

Open:

```text
http://localhost:3000
```

The seed script intentionally resets the database before inserting the assignment dataset, so use a dedicated CognoDB instance.

## Seed data

`scripts/seed.js` creates:

- 5 products
- 12 components
- 8 suppliers
- 6 regions
- 6 disruption scenarios
- typed relationships with realistic properties such as criticality, supply share, lead time and reliability

All seed writes use query parameters (`UNWIND $rows`) rather than string-concatenating data into Cypher.

## Important Cypher queries

### 1. Product dependency traversal

A 3-hop traversal from a product to the regions behind it:

```cypher
MATCH (p:Product {id: $productId})
OPTIONAL MATCH (p)-[u:USES]->(c:Component)
OPTIONAL MATCH (c)-[sb:SUPPLIED_BY]->(s:Supplier)
OPTIONAL MATCH (s)-[:OPERATES_IN]->(r:Region)
RETURN p, c, s, r, u, sb;
```

`$productId` is passed through the official Neo4j driver.

### 2. Multi-hop disruption blast radius

This is the main graph traversal in the app. It crosses four relationships from a scenario to impacted products:

```cypher
MATCH (e:RiskEvent {id: $eventId})-[:AFFECTS]->(r:Region)
MATCH (r)<-[:OPERATES_IN]-(s:Supplier)<-[sb:SUPPLIED_BY]-(c:Component)<-[u:USES]-(p:Product)
RETURN e, r, s, c, p, sb, u
ORDER BY p.name, c.name;
```

The result is used to show affected products, components, criticality and the exact dependency path.

### 3. Relationally awkward concentration query

This finds products with two or more component dependencies concentrated in the same region:

```cypher
MATCH (p:Product)-[:USES]->(c:Component)-[:SUPPLIED_BY]->(s:Supplier)-[:OPERATES_IN]->(r:Region)
WITH p, r,
     count(DISTINCT c) AS exposedComponents,
     collect(DISTINCT c.name) AS components,
     collect(DISTINCT s.name) AS suppliers
WHERE exposedComponents >= 2
RETURN p.name AS product, r.name AS region, r.riskLevel AS riskLevel,
       exposedComponents, components, suppliers
ORDER BY exposedComponents DESC, product;
```

The same queries are also available in `cypher/main-queries.cypher` for easy review.

## Parameterisation and security

- Database URI, username and password come only from environment variables.
- Secrets are excluded by `.gitignore`.
- User-selected IDs are supplied as Neo4j parameters such as `$productId` and `$eventId`.
- Cypher is never built by concatenating user input.
- The database driver is created server-side only; credentials are never sent to the browser.

## Error handling

The server converts connection/configuration failures into safe HTTP responses. The UI displays a visible error panel with a retry action. This covers cases such as:

- missing CognoDB environment variables
- invalid credentials
- unavailable database instance
- transient connection failure

## UI / UX decisions

- The home page starts with a plain-language explanation instead of database terminology.
- Four summary cards establish the size of the graph.
- The dependency graph uses draggable custom React Flow nodes, zoom/pan controls, a working minimap, relationship labels and a reset-view action. It is paired with a readable path list for accessibility and clarity.
- Disruption scenarios show both total impact and affected components.
- Risk severity uses text labels as well as color; meaning is not communicated by color alone.
- Loading skeletons, empty states and retryable error states are implemented.
- Layout adapts to tablet and mobile widths.
- Light mode is the default; the header theme toggle switches to a purpose-designed dark theme.
- Poppins, Lucide icons, consistent cards, badges, select controls and buttons keep the visual language cohesive.

## Screenshots

After running the seeded app, capture and save these screenshots under `docs/screenshots/`, then replace this section with the images:

1. `01-dashboard.png` — hero + summary cards
2. `02-dependency-explorer.png` — selected product graph
3. `03-impact-analysis.png` — disruption scenario results
4. `04-concentration-risk.png` — graph-native risk table
5. `05-error-state.png` — optional but useful to demonstrate graceful failure

Example Markdown after adding the images:

```md
![Dependency explorer](docs/screenshots/02-dependency-explorer.png)
![Impact analysis](docs/screenshots/03-impact-analysis.png)
```

## Deploy to Vercel

1. Push the project to GitHub.
2. Import the repository in Vercel.
3. Add these environment variables in the Vercel project settings:
   - `COGNODB_URI`
   - `COGNODB_USERNAME`
   - `COGNODB_PASSWORD`
4. Deploy.
5. Confirm the CognoDB instance allows the connection and remains running for reviewer access.
6. Put the final Vercel URL at the top of this README.

Do **not** expose database credentials as variables prefixed with `NEXT_PUBLIC_`.

## Screen recording checklist

A 60–90 second recording is enough:

1. Introduce ChainScope and the problem in one sentence.
2. Select a product and show its dependency graph.
3. Explain Product → Component → Supplier → Region.
4. Choose a disruption scenario and click **Analyze impact**.
5. Point out the 4-hop graph traversal and affected products.
6. Show the concentration-risk table.
7. Briefly show the README data model and mention parameterized queries.

## What I would add with more time

- Authentication and saved user scenarios
- Time-based risk events and historical snapshots
- Alternate-supplier recommendation using `SUBSTITUTE_FOR` and supplier capacity
- Automated tests against a disposable graph instance
- Graph path highlighting when a user selects an impacted product
- CSV import for larger datasets

## Interview walkthrough

If asked to explain the architecture:

1. `Dashboard.js` is the client interaction layer.
2. Next.js route handlers are the server/API boundary.
3. `lib/neo4j.js` owns the official Neo4j driver and sessions.
4. Each API route contains one focused, parameterized Cypher query.
5. `scripts/seed.js` creates a deterministic graph dataset.
6. The UI never connects directly to CognoDB, keeping credentials server-side.

The design goal was to keep the graph model obvious enough that every query can be explained from the domain diagram.

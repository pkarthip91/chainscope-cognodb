"use client";

import { memo, useEffect, useMemo } from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Box,
  Factory,
  MapPin,
  PackageSearch,
  RotateCcw
} from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";

const laneConfig = {
  Product: {
    x: 40,
    icon: PackageSearch,
    nodeClass: "border-orange-200 bg-orange-50 text-orange-950 dark:border-orange-900 dark:bg-orange-950/70 dark:text-orange-100",
    iconClass: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
    minimap: "#fb923c"
  },
  Component: {
    x: 380,
    icon: Box,
    nodeClass: "border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-900 dark:bg-sky-950/70 dark:text-sky-100",
    iconClass: "bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300",
    minimap: "#38bdf8"
  },
  Supplier: {
    x: 720,
    icon: Factory,
    nodeClass: "border-violet-200 bg-violet-50 text-violet-950 dark:border-violet-900 dark:bg-violet-950/70 dark:text-violet-100",
    iconClass: "bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300",
    minimap: "#a78bfa"
  },
  Region: {
    x: 1060,
    icon: MapPin,
    nodeClass: "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-100",
    iconClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300",
    minimap: "#34d399"
  }
};

function GraphNode({ data, selected }) {
  const config = laneConfig[data.kind] || laneConfig.Component;
  const Icon = config.icon;

  return (
    <div
      className={cn(
        "group relative w-[230px] rounded-2xl border p-3.5 shadow-sm transition-all",
        "hover:-translate-y-0.5 hover:shadow-md",
        config.nodeClass,
        selected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-[3px] !border-background !bg-slate-400 dark:!bg-slate-500"
      />
      <div className="flex items-center gap-3">
        <div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", config.iconClass)}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-60">{data.kind}</p>
          <p className="mt-0.5 truncate text-[13px] font-semibold leading-5">{data.label}</p>
          {data.meta ? <p className="mt-0.5 truncate text-[10px] opacity-60">{data.meta}</p> : null}
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-[3px] !border-background !bg-slate-400 dark:!bg-slate-500"
      />
    </div>
  );
}

const MemoGraphNode = memo(GraphNode);
const nodeTypes = { graphNode: MemoGraphNode };

function getNodeMeta(node) {
  const meta = node.meta || {};

  if (node.kind === "Product") return meta.category || "Product";
  if (node.kind === "Component") return meta.type || "Component";
  if (node.kind === "Supplier") {
    const reliability = meta.reliabilityScore ? ` · ${meta.reliabilityScore}% reliability` : "";
    return `${meta.country || "Supplier"}${reliability}`;
  }
  if (node.kind === "Region") return `${meta.riskLevel || "Unknown"} risk`;
  return "";
}

function buildNodes(nodes) {
  const grouped = nodes.reduce((acc, node) => {
    acc[node.kind] = acc[node.kind] || [];
    acc[node.kind].push(node);
    return acc;
  }, {});

  const maxLaneSize = Math.max(1, ...Object.values(grouped).map((items) => items.length));
  const rowGap = 135;
  const graphHeight = Math.max(560, maxLaneSize * rowGap + 120);
  const centerY = graphHeight / 2 - 45;

  const counters = {};
  return nodes.map((node) => {
    const config = laneConfig[node.kind] || { x: 40 };
    const laneSize = grouped[node.kind]?.length || 1;
    const index = counters[node.kind] || 0;
    counters[node.kind] = index + 1;

    const y = laneSize === 1
      ? centerY
      : 60 + index * rowGap + Math.max(0, (maxLaneSize - laneSize) * rowGap * 0.18);

    return {
      id: String(node.id),
      type: "graphNode",
      position: { x: config.x, y },
      data: {
        kind: node.kind,
        label: node.label,
        meta: getNodeMeta(node)
      }
    };
  });
}

function buildEdges(edges) {
  return edges.map((edge, index) => ({
    id: String(edge.id || `${edge.source}-${edge.target}-${index}`),
    source: String(edge.source),
    target: String(edge.target),
    type: "smoothstep",
    animated: false,
    label: String(edge.type || "RELATED_TO").replaceAll("_", " "),
    labelStyle: { fontSize: 9, fontWeight: 600, fill: "hsl(var(--muted-foreground))" },
    labelBgPadding: [5, 3],
    labelBgBorderRadius: 6,
    labelBgStyle: { fill: "hsl(var(--card))" },
    markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
    style: { strokeWidth: 1.6, stroke: "#94a3b8" }
  }));
}

function GraphCanvas({ graph }) {
  const initialNodes = useMemo(() => buildNodes(graph?.nodes || []), [graph]);
  const initialEdges = useMemo(() => buildEdges(graph?.edges || []), [graph]);
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const { fitView } = useReactFlow();

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
    const timer = window.setTimeout(() => {
      fitView({ padding: 0.12, duration: 450, maxZoom: 1.05 });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [initialNodes, initialEdges, fitView, setNodes, setEdges]);

  if (!nodes.length) {
    return (
      <div className="grid h-[620px] place-items-center bg-muted/20 px-6 text-center">
        <div>
          <NetworkEmptyIcon />
          <h3 className="mt-4 text-sm font-semibold">No dependency graph yet</h3>
          <p className="mt-1 text-xs text-muted-foreground">Choose a product to load its connected supply network.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="graph-canvas h-[620px] w-full bg-background">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
        panOnDrag
        zoomOnScroll
        zoomOnPinch
        fitView
        fitViewOptions={{ padding: 0.12, maxZoom: 1.05 }}
        minZoom={0.25}
        maxZoom={1.6}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={24} size={1} color="hsl(var(--border))" />
        <Controls position="bottom-left" showInteractive={false} />
        <MiniMap
          position="bottom-right"
          pannable
          zoomable
          nodeColor={(node) => laneConfig[node.data?.kind]?.minimap || "#94a3b8"}
          nodeStrokeWidth={3}
          maskColor="hsl(var(--background) / 0.74)"
          className="!rounded-xl !border !border-border !bg-card !shadow-lg"
        />
        <Panel position="top-right">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2 bg-background/95 shadow-sm backdrop-blur"
            onClick={() => fitView({ padding: 0.12, duration: 450, maxZoom: 1.05 })}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset view
          </Button>
        </Panel>
      </ReactFlow>
    </div>
  );
}

function NetworkEmptyIcon() {
  return (
    <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
      <PackageSearch className="h-5 w-5" />
    </div>
  );
}

export default function DependencyGraph({ graph }) {
  return (
    <ReactFlowProvider>
      <GraphCanvas graph={graph} />
    </ReactFlowProvider>
  );
}

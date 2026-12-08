export interface DiagramPort {
  id: string;
  label: string;
}

export interface DiagramBlock {
  id: string;
  name: string;
  description: string;
  category: string;
  inputs: DiagramPort[];
  outputs: DiagramPort[];
  allowMultiple: boolean;
}

export interface DiagramNode {
  id: string;
  blockId: string;
  position: { x: number; y: number };
}

export interface DiagramEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle: string;
  targetHandle: string;
  label: string;
}

export interface DiagramDocument {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export interface DiagramEvaluation {
  correctBlocks: number;
  missingBlocks: number;
  extraBlocks: number;
  correctConnections: number;
  missingConnections: number;
  extraConnections: number;
  suggestedScore: number;
  suggestedStatus: "correct" | "partially_correct" | "incorrect";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePorts(value: unknown, fallbackId: string, fallbackLabel: string): DiagramPort[] | null {
  if (value === undefined) return [{ id: fallbackId, label: fallbackLabel }];
  if (!Array.isArray(value) || value.length > 12) return null;

  const ports: DiagramPort[] = [];
  const ids = new Set<string>();
  for (const item of value) {
    if (!isRecord(item)) return null;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    const label = typeof item.label === "string" ? item.label.trim() : "";
    if (!id || id.length > 50 || !label || label.length > 80 || ids.has(id)) return null;
    ids.add(id);
    ports.push({ id, label });
  }
  return ports;
}

export function parseDiagramBlocks(value: unknown): DiagramBlock[] | null {
  if (!Array.isArray(value) || value.length < 2 || value.length > 50) return null;
  const blocks: DiagramBlock[] = [];
  const ids = new Set<string>();

  for (const item of value) {
    if (!isRecord(item)) return null;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const description = typeof item.description === "string" ? item.description.trim() : "";
    const category = typeof item.category === "string" ? item.category.trim() : "";
    if (
      !/^[a-zA-Z0-9_-]{1,60}$/.test(id) ||
      ids.has(id) ||
      !name ||
      name.length > 100 ||
      description.length > 500 ||
      category.length > 60 ||
      typeof item.allowMultiple !== "boolean"
    ) {
      return null;
    }

    const inputs = parsePorts(item.inputs, "input", "Input");
    const outputs = parsePorts(item.outputs, "output", "Output");
    if (!inputs || !outputs) return null;

    ids.add(id);
    blocks.push({ id, name, description, category, inputs, outputs, allowMultiple: item.allowMultiple });
  }
  return blocks;
}

export function parseDiagram(value: unknown, blocks: DiagramBlock[]): DiagramDocument | null {
  if (!isRecord(value) || !Array.isArray(value.nodes) || !Array.isArray(value.edges)) return null;
  if (value.nodes.length > 50 || value.edges.length > 200) return null;

  const blocksById = new Map(blocks.map((block) => [block.id, block]));
  const nodeIds = new Set<string>();
  const blockUseCounts = new Map<string, number>();
  const nodes: DiagramNode[] = [];

  for (const item of value.nodes) {
    if (!isRecord(item) || !isRecord(item.position)) return null;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    const blockId = typeof item.blockId === "string" ? item.blockId : "";
    const x = item.position.x;
    const y = item.position.y;
    const block = blocksById.get(blockId);
    if (
      !/^[a-zA-Z0-9_-]{1,100}$/.test(id) ||
      nodeIds.has(id) ||
      !block ||
      typeof x !== "number" ||
      !Number.isFinite(x) ||
      Math.abs(x) > 10000 ||
      typeof y !== "number" ||
      !Number.isFinite(y) ||
      Math.abs(y) > 10000
    ) {
      return null;
    }

    const count = (blockUseCounts.get(blockId) || 0) + 1;
    if (!block.allowMultiple && count > 1) return null;
    blockUseCounts.set(blockId, count);
    nodeIds.add(id);
    nodes.push({ id, blockId, position: { x, y } });
  }

  const edgeIds = new Set<string>();
  const edgeSignatures = new Set<string>();
  const edges: DiagramEdge[] = [];
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  for (const item of value.edges) {
    if (!isRecord(item)) return null;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    const source = typeof item.source === "string" ? item.source : "";
    const target = typeof item.target === "string" ? item.target : "";
    const sourceHandle = typeof item.sourceHandle === "string" ? item.sourceHandle : "output";
    const targetHandle = typeof item.targetHandle === "string" ? item.targetHandle : "input";
    const label = typeof item.label === "string" ? item.label.trim() : "";
    const sourceNode = nodesById.get(source);
    const targetNode = nodesById.get(target);
    const sourceBlock = sourceNode ? blocksById.get(sourceNode.blockId) : undefined;
    const targetBlock = targetNode ? blocksById.get(targetNode.blockId) : undefined;
    if (
      !/^[a-zA-Z0-9_-]{1,100}$/.test(id) ||
      edgeIds.has(id) ||
      !sourceNode ||
      !targetNode ||
      source === target ||
      !sourceBlock?.outputs.some((port) => port.id === sourceHandle) ||
      !targetBlock?.inputs.some((port) => port.id === targetHandle) ||
      label.length > 100
    ) {
      return null;
    }

    const signature = `${source}:${sourceHandle}:${target}:${targetHandle}`;
    if (edgeSignatures.has(signature)) return null;
    edgeIds.add(id);
    edgeSignatures.add(signature);
    edges.push({ id, source, target, sourceHandle, targetHandle, label });
  }

  return { nodes, edges };
}

function countBy<T>(items: T[], keyFor: (item: T) => string) {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(keyFor(item), (counts.get(keyFor(item)) || 0) + 1);
  return counts;
}

export function evaluateDiagram(
  reference: DiagramDocument,
  submitted: DiagramDocument
): DiagramEvaluation {
  const referenceBlocks = countBy(reference.nodes, (node) => node.blockId);
  const submittedBlocks = countBy(submitted.nodes, (node) => node.blockId);
  const blockIds = new Set<string>();
  referenceBlocks.forEach((_count, blockId) => blockIds.add(blockId));
  submittedBlocks.forEach((_count, blockId) => blockIds.add(blockId));
  let correctBlocks = 0;
  let missingBlocks = 0;
  let extraBlocks = 0;
  blockIds.forEach((blockId) => {
    const expected = referenceBlocks.get(blockId) || 0;
    const actual = submittedBlocks.get(blockId) || 0;
    correctBlocks += Math.min(expected, actual);
    missingBlocks += Math.max(expected - actual, 0);
    extraBlocks += Math.max(actual - expected, 0);
  });

  const blocksByNodeId = (diagram: DiagramDocument) =>
    new Map(diagram.nodes.map((node) => [node.id, node.blockId]));
  const referenceNodesById = blocksByNodeId(reference);
  const submittedNodesById = blocksByNodeId(submitted);
  const connectionSignature = (diagram: DiagramDocument, nodesById: Map<string, string>) =>
    diagram.edges.map((edge) =>
      [
        nodesById.get(edge.source),
        edge.sourceHandle,
        nodesById.get(edge.target),
        edge.targetHandle,
        edge.label.trim().toLowerCase(),
      ].join("|")
    );
  const referenceConnections = countBy(
    connectionSignature(reference, referenceNodesById),
    (signature) => signature
  );
  const submittedConnections = countBy(
    connectionSignature(submitted, submittedNodesById),
    (signature) => signature
  );
  const connectionKeys = new Set<string>();
  referenceConnections.forEach((_count, signature) => connectionKeys.add(signature));
  submittedConnections.forEach((_count, signature) => connectionKeys.add(signature));
  let correctConnections = 0;
  let missingConnections = 0;
  let extraConnections = 0;
  connectionKeys.forEach((signature) => {
    const expected = referenceConnections.get(signature) || 0;
    const actual = submittedConnections.get(signature) || 0;
    correctConnections += Math.min(expected, actual);
    missingConnections += Math.max(expected - actual, 0);
    extraConnections += Math.max(actual - expected, 0);
  });

  const expectedItems = reference.nodes.length + reference.edges.length;
  const submittedItems = submitted.nodes.length + submitted.edges.length;
  const itemCount = Math.max(expectedItems, submittedItems, 1);
  const suggestedScore = Math.min(
    100,
    Math.max(0, Math.round(((correctBlocks + correctConnections) / itemCount) * 100))
  );
  return {
    correctBlocks,
    missingBlocks,
    extraBlocks,
    correctConnections,
    missingConnections,
    extraConnections,
    suggestedScore,
    suggestedStatus:
      suggestedScore === 100
        ? "correct"
        : suggestedScore > 0
          ? "partially_correct"
          : "incorrect",
  };
}

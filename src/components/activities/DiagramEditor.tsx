"use client";

import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import type {
  Connection,
  Edge,
  EdgeChange,
  Node,
  NodeChange,
  NodeProps,
} from "@xyflow/react";
import {
  ArrowLeftRight,
  Check,
  Maximize,
  Redo2,
  RotateCcw,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DragEvent, ReactNode } from "react";
import type { DiagramBlock, DiagramDocument, DiagramEdge, DiagramNode } from "@/lib/diagram-activities";

interface DiagramBlockNodeData extends Record<string, unknown> {
  blockId: string;
  name: string;
  description: string;
  category: string;
  inputs: DiagramBlock["inputs"];
  outputs: DiagramBlock["outputs"];
  allowMultiple: boolean;
}

type FlowNode = Node<DiagramBlockNodeData, "diagramBlock">;
type FlowEdge = Edge;
type GraphSnapshot = { nodes: FlowNode[]; edges: FlowEdge[] };

interface DiagramEditorProps {
  blocks: DiagramBlock[];
  value: DiagramDocument;
  onChange?: (diagram: DiagramDocument) => void;
  readOnly?: boolean;
  className?: string;
}

function DiagramBlockNode({ data, selected }: NodeProps<FlowNode>) {
  return (
    <div
      className={`relative w-[224px] overflow-visible rounded-xl border bg-white shadow-sm ${
        selected ? "border-[#0e6fd0] ring-2 ring-[#0e6fd0]/20" : "border-[#cfdae5]"
      }`}
    >
      <div className="rounded-t-xl border-b border-[#e7eef5] bg-[#f5f9ff] px-3 py-2.5">
        {data.category && (
          <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-[#0e6fd0]">
            {data.category}
          </p>
        )}
        <p className="text-xs font-bold leading-snug text-[#0b1f45]">{data.name}</p>
      </div>
      <p className="min-h-12 px-3 py-2 text-[10px] leading-relaxed text-[#5b6e86]">
        {data.description || "Functional block"}
      </p>
      <div className="flex justify-between gap-2 border-t border-[#edf2f8] px-2 py-1.5">
        <div className="space-y-1">
          {data.inputs.map((port, index) => (
            <div key={port.id} className="relative pl-2.5 text-[9px] text-[#58708a]">
              <Handle
                type="target"
                position={Position.Left}
                id={port.id}
                style={{ top: "50%", left: -9 }}
                className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[#0e6fd0]"
              />
              {port.label}
              <span className="ml-1 text-[8px] uppercase text-[#9aa9b8]">in</span>
            </div>
          ))}
        </div>
        <div className="space-y-1 text-right">
          {data.outputs.map((port, index) => (
            <div key={port.id} className="relative pr-2.5 text-[9px] text-[#58708a]">
              <Handle
                type="source"
                position={Position.Right}
                id={port.id}
                style={{ top: "50%", right: -9 }}
                className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[#0e6fd0]"
              />
              <span className="mr-1 text-[8px] uppercase text-[#9aa9b8]">out</span>
              {port.label}
            </div>
          ))}
        </div>
      </div>
      {data.allowMultiple && (
        <span className="absolute -right-2 -top-2 rounded-full bg-[#0e6fd0] px-1.5 py-0.5 text-[8px] font-bold text-white">
          ×
        </span>
      )}
    </div>
  );
}

const nodeTypes = { diagramBlock: DiagramBlockNode };

function toFlowNode(node: DiagramNode, blocksById: Map<string, DiagramBlock>): FlowNode {
  const block = blocksById.get(node.blockId)!;
  return {
    id: node.id,
    type: "diagramBlock",
    position: node.position,
    data: {
      blockId: block.id,
      name: block.name,
      description: block.description,
      category: block.category,
      inputs: block.inputs,
      outputs: block.outputs,
      allowMultiple: block.allowMultiple,
    },
  };
}

function toFlowEdge(edge: DiagramEdge): FlowEdge {
  return {
    ...edge,
    type: "smoothstep",
    markerEnd: { type: MarkerType.ArrowClosed, color: "#0e6fd0" },
    style: { stroke: "#0e6fd0", strokeWidth: 2 },
  };
}

function toDiagramDocument(nodes: FlowNode[], edges: FlowEdge[]): DiagramDocument {
  return {
    nodes: nodes.map((node) => ({
      id: node.id,
      blockId: node.data.blockId,
      position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle || "output",
      targetHandle: edge.targetHandle || "input",
      label: typeof edge.label === "string" ? edge.label : "",
    })),
  };
}

function DiagramEditorCanvas({
  blocks,
  value,
  onChange,
  readOnly,
}: DiagramEditorProps) {
  const blocksById = new Map(blocks.map((block) => [block.id, block]));
  const [nodes, setNodes] = useState<FlowNode[]>(() =>
    value.nodes.filter((node) => blocksById.has(node.blockId)).map((node) => toFlowNode(node, blocksById))
  );
  const [edges, setEdges] = useState<FlowEdge[]>(() => value.edges.map(toFlowEdge));
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [history, setHistory] = useState<{ past: GraphSnapshot[]; future: GraphSnapshot[] }>({
    past: [],
    future: [],
  });
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const historyRef = useRef(history);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const dragStartSnapshot = useRef<GraphSnapshot | null>(null);
  const { fitView, screenToFlowPosition, zoomIn, zoomOut } = useReactFlow<FlowNode, FlowEdge>();

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);
  useEffect(() => {
    edgesRef.current = edges;
  }, [edges]);
  useEffect(() => {
    historyRef.current = history;
  }, [history]);
  useEffect(() => {
    const updatedNodes = value.nodes
      .filter((node) => blocksById.has(node.blockId))
      .map((node) => toFlowNode(node, blocksById));
    const updatedEdges = value.edges.map(toFlowEdge);
    setNodes(updatedNodes);
    setEdges(updatedEdges);
    nodesRef.current = updatedNodes;
    edgesRef.current = updatedEdges;
  }, [value, blocks]);

  const saveGraph = useCallback((nextNodes: FlowNode[], nextEdges: FlowEdge[]) => {
    onChange?.(toDiagramDocument(nextNodes, nextEdges));
  }, [onChange]);

  function recordHistory() {
    const current = historyRef.current;
    const next = {
      past: [
        ...current.past,
        { nodes: structuredClone(nodesRef.current), edges: structuredClone(edgesRef.current) },
      ].slice(-50),
      future: [],
    };
    historyRef.current = next;
    setHistory(next);
  }

  function restoreGraph(snapshot: GraphSnapshot) {
    const restoredNodes = structuredClone(snapshot.nodes);
    const restoredEdges = structuredClone(snapshot.edges);
    nodesRef.current = restoredNodes;
    edgesRef.current = restoredEdges;
    setNodes(restoredNodes);
    setEdges(restoredEdges);
    saveGraph(restoredNodes, restoredEdges);
  }

  function undo() {
    const current = historyRef.current;
    const snapshot = current.past[current.past.length - 1];
    if (!snapshot) return;
    const next = {
      past: current.past.slice(0, -1),
      future: [{ nodes: structuredClone(nodesRef.current), edges: structuredClone(edgesRef.current) }, ...current.future],
    };
    historyRef.current = next;
    setHistory(next);
    restoreGraph(snapshot);
  }

  function redo() {
    const current = historyRef.current;
    const snapshot = current.future[0];
    if (!snapshot) return;
    const next = {
      past: [...current.past, { nodes: structuredClone(nodesRef.current), edges: structuredClone(edgesRef.current) }].slice(-50),
      future: current.future.slice(1),
    };
    historyRef.current = next;
    setHistory(next);
    restoreGraph(snapshot);
  }

  function addBlock(block: DiagramBlock, position: { x: number; y: number }) {
    const currentNodes = nodesRef.current;
    if (!block.allowMultiple && currentNodes.some((node) => node.data.blockId === block.id)) return;
    recordHistory();
    let nodePosition = { ...position };
    const hasOverlap = (candidate: { x: number; y: number }) =>
      currentNodes.some(
        (node) =>
          Math.abs(node.position.x - candidate.x) < 245 &&
          Math.abs(node.position.y - candidate.y) < 165
      );
    for (let attempt = 0; hasOverlap(nodePosition) && attempt < 20; attempt += 1) {
      nodePosition = {
        x: position.x + ((attempt % 4) + 1) * 28,
        y: position.y + (Math.floor(attempt / 4) + 1) * 28,
      };
    }

    const node: FlowNode = {
      id: crypto.randomUUID(),
      type: "diagramBlock",
      position: nodePosition,
      data: {
        blockId: block.id,
        name: block.name,
        description: block.description,
        category: block.category,
        inputs: block.inputs,
        outputs: block.outputs,
        allowMultiple: block.allowMultiple,
      },
    };
    const nextNodes = [...currentNodes, node];
    nodesRef.current = nextNodes;
    setNodes(nextNodes);
    saveGraph(nextNodes, edgesRef.current);
  }

  function onPaletteDragStart(event: DragEvent<HTMLButtonElement>, blockId: string) {
    event.dataTransfer.setData("application/x-diagram-block", blockId);
    event.dataTransfer.effectAllowed = "copy";
  }

  function onCanvasDrop(event: DragEvent<HTMLDivElement>) {
    if (readOnly) return;
    event.preventDefault();
    const blockId = event.dataTransfer.getData("application/x-diagram-block");
    const block = blocksById.get(blockId);
    if (!block) return;
    addBlock(block, screenToFlowPosition({ x: event.clientX, y: event.clientY }));
  }

  function addFromPalette(block: DiagramBlock) {
    if (readOnly || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    addBlock(block, screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }));
  }

  function onNodesChange(changes: NodeChange<FlowNode>[]) {
    const removedIds = changes.filter((change) => change.type === "remove").map((change) => change.id);
    if (removedIds.length) recordHistory();
    const nextNodes = applyNodeChanges(changes, nodesRef.current);
    const nextEdges = removedIds.length
      ? edgesRef.current.filter((edge) => !removedIds.includes(edge.source) && !removedIds.includes(edge.target))
      : edgesRef.current;
    nodesRef.current = nextNodes;
    edgesRef.current = nextEdges;
    setNodes(nextNodes);
    if (removedIds.length) {
      setEdges(nextEdges);
      saveGraph(nextNodes, nextEdges);
    }
  }

  function onEdgesChange(changes: EdgeChange<FlowEdge>[]) {
    if (changes.some((change) => change.type === "remove")) recordHistory();
    const nextEdges = applyEdgeChanges(changes, edgesRef.current);
    edgesRef.current = nextEdges;
    setEdges(nextEdges);
    if (changes.some((change) => change.type === "remove")) saveGraph(nodesRef.current, nextEdges);
  }

  function onConnect(connection: Connection) {
    if (!connection.source || !connection.target || connection.source === connection.target) return;
    recordHistory();
    const nextEdges = addEdge(
      {
        ...connection,
        id: crypto.randomUUID(),
        type: "smoothstep",
        label: "",
        markerEnd: { type: MarkerType.ArrowClosed, color: "#0e6fd0" },
        style: { stroke: "#0e6fd0", strokeWidth: 2 },
      },
      edgesRef.current
    );
    edgesRef.current = nextEdges;
    setEdges(nextEdges);
    saveGraph(nodesRef.current, nextEdges);
  }

  function onNodeDragStart() {
    dragStartSnapshot.current = {
      nodes: structuredClone(nodesRef.current),
      edges: structuredClone(edgesRef.current),
    };
    recordHistory();
  }

  function onNodeDragStop(_event: unknown, draggedNode: FlowNode) {
    const overlaps = nodesRef.current.some(
      (node) =>
        node.id !== draggedNode.id &&
        Math.abs(node.position.x - draggedNode.position.x) < 220 &&
        Math.abs(node.position.y - draggedNode.position.y) < 130
    );
    if (overlaps && dragStartSnapshot.current) {
      const previous = dragStartSnapshot.current.nodes.find((node) => node.id === draggedNode.id);
      if (previous) {
        const reverted = nodesRef.current.map((node) =>
          node.id === draggedNode.id ? { ...node, position: previous.position } : node
        );
        nodesRef.current = reverted;
        setNodes(reverted);
        setNotice("Blocks cannot overlap. The block was returned to its previous position.");
        window.setTimeout(() => setNotice(""), 3500);
      }
    }
    saveGraph(nodesRef.current, edgesRef.current);
    dragStartSnapshot.current = null;
  }

  function reverseSelectedEdge() {
    if (readOnly || !selectedEdgeId) return;
    const edge = edgesRef.current.find((item) => item.id === selectedEdgeId);
    const sourceNode = nodesRef.current.find((node) => node.id === edge?.source);
    const targetNode = nodesRef.current.find((node) => node.id === edge?.target);
    const sourceBlock = targetNode && blocksById.get(targetNode.data.blockId);
    const targetBlock = sourceNode && blocksById.get(sourceNode.data.blockId);
    const sourceHandle = sourceBlock?.outputs[0]?.id;
    const targetHandle = targetBlock?.inputs[0]?.id;
    if (!edge || !sourceHandle || !targetHandle) return;
    recordHistory();
    const nextEdges = edgesRef.current.map((item) =>
      item.id === selectedEdgeId
        ? {
            ...item,
            source: edge.target,
            target: edge.source,
            sourceHandle,
            targetHandle,
          }
        : item
    );
    edgesRef.current = nextEdges;
    setEdges(nextEdges);
    saveGraph(nodesRef.current, nextEdges);
  }

  function resetWorkspace() {
    if (readOnly) return;
    if (nodesRef.current.length === 0 && edgesRef.current.length === 0) return;
    recordHistory();
    nodesRef.current = [];
    edgesRef.current = [];
    setNodes([]);
    setEdges([]);
    setSelectedEdgeId(null);
    saveGraph([], []);
  }

  const currentCounts = new Map<string, number>();
  for (const node of nodes) {
    currentCounts.set(node.data.blockId, (currentCounts.get(node.data.blockId) || 0) + 1);
  }
  const selectedEdge = edges.find((edge) => edge.id === selectedEdgeId);
  const canReverse = Boolean(
    selectedEdge &&
      nodes.find((node) => node.id === selectedEdge.target)?.data.outputs.length &&
      nodes.find((node) => node.id === selectedEdge.source)?.data.inputs.length
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-[#dbe5ef] bg-white">
      {!readOnly && (
        <aside className="border-b border-[#e6edf5] bg-[#f8fbfe] p-4">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-[#0b1f45]">Available blocks</h3>
            <p className="mt-1 text-xs text-[#71839a]">
              Drag a block to the canvas or tap it to add. Connect an output handle to an input handle.
            </p>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {blocks.map((block) => {
              const usedCount = currentCounts.get(block.id) || 0;
              const disabled = !block.allowMultiple && usedCount > 0;
              return (
                <button
                  key={block.id}
                  type="button"
                  draggable={!disabled}
                  disabled={disabled}
                  onDragStart={(event) => onPaletteDragStart(event, block.id)}
                  onClick={() => addFromPalette(block)}
                  className="min-w-40 max-w-52 rounded-xl border border-[#dbe5ef] bg-white p-3 text-left transition-colors hover:border-[#0e6fd0] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span className="block text-xs font-bold text-[#0b1f45]">{block.name}</span>
                  {block.description && (
                    <span className="mt-1 block line-clamp-2 text-[10px] leading-relaxed text-[#71839a]">
                      {block.description}
                    </span>
                  )}
                  {block.allowMultiple && (
                    <span className="mt-1 block text-[9px] font-semibold text-[#0e6fd0]">Reusable</span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      )}

      <div className="flex flex-wrap items-center gap-2 border-b border-[#e6edf5] px-3 py-2">
        {!readOnly && (
          <>
            <EditorButton label="Undo" disabled={!history.past.length} onClick={undo}>
              <Undo2 size={15} />
            </EditorButton>
            <EditorButton label="Redo" disabled={!history.future.length} onClick={redo}>
              <Redo2 size={15} />
            </EditorButton>
            <span className="mx-1 h-5 w-px bg-[#e1e9f1]" />
            <EditorButton
              label="Reverse selected connection"
              disabled={!selectedEdge || !canReverse}
              onClick={reverseSelectedEdge}
            >
              <ArrowLeftRight size={15} />
            </EditorButton>
            <EditorButton label="Reset workspace" onClick={resetWorkspace}>
              <RotateCcw size={15} />
            </EditorButton>
          </>
        )}
        <span className="ml-auto" />
        <EditorButton label="Zoom in" onClick={() => void zoomIn()}>
          <ZoomIn size={15} />
        </EditorButton>
        <EditorButton label="Zoom out" onClick={() => void zoomOut()}>
          <ZoomOut size={15} />
        </EditorButton>
        <EditorButton label="Fit diagram to screen" onClick={() => void fitView({ padding: 0.2 })}>
          <Maximize size={15} />
        </EditorButton>
      </div>

      {notice && <p role="status" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">{notice}</p>}
      <div
        ref={wrapperRef}
        className="h-[460px] min-h-[420px] w-full bg-[#fbfdff] sm:h-[560px] lg:h-[620px]"
        onDragOver={(event) => {
          if (!readOnly) event.preventDefault();
        }}
        onDrop={onCanvasDrop}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={readOnly ? undefined : onNodesChange}
          onEdgesChange={readOnly ? undefined : onEdgesChange}
          onConnect={readOnly ? undefined : onConnect}
          onNodeDragStart={readOnly ? undefined : onNodeDragStart}
          onNodeDragStop={readOnly ? undefined : onNodeDragStop}
          onEdgeClick={(_event, edge) => setSelectedEdgeId(edge.id)}
          onPaneClick={() => setSelectedEdgeId(null)}
          nodesDraggable={!readOnly}
          nodesConnectable={!readOnly}
          elementsSelectable={!readOnly}
          deleteKeyCode={readOnly ? null : ["Backspace", "Delete"]}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          snapToGrid
          snapGrid={[20, 20]}
          connectionLineStyle={{ stroke: "#0e6fd0", strokeWidth: 2 }}
          defaultEdgeOptions={{
            type: "smoothstep",
            markerEnd: { type: MarkerType.ArrowClosed, color: "#0e6fd0" },
            style: { stroke: "#0e6fd0", strokeWidth: 2 },
          }}
          isValidConnection={(connection) =>
            Boolean(connection.source && connection.target && connection.source !== connection.target)
          }
          className="diagram-editor-flow"
        >
          <Background color="#dbe5ef" gap={20} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <div className="flex items-center justify-between border-t border-[#e6edf5] bg-[#f8fbfe] px-4 py-2 text-[10px] text-[#8292a5]">
        <span>{nodes.length} blocks · {edges.length} connections</span>
        <span className="inline-flex items-center gap-1"><Check size={11} /> Directed signal flow</span>
      </div>
    </div>
  );
}

function EditorButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded-lg border border-[#dbe5ef] bg-white text-[#4c6078] hover:border-[#0e6fd0] hover:text-[#0e6fd0] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export default function DiagramEditor(props: DiagramEditorProps) {
  return (
    <ReactFlowProvider>
      <DiagramEditorCanvas {...props} />
    </ReactFlowProvider>
  );
}

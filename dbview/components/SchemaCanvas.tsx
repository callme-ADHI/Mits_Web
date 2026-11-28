'use client'

import React, { useMemo, useCallback, useState, useEffect } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  Node,
  Edge,
  NodeMouseHandler,
} from '@xyflow/react'
import dagre from '@dagrejs/dagre'
import { LayoutGrid, Key } from 'lucide-react'
import { ModelMeta } from '@/lib/schemaIntrospection'
import TableNode, { TableNodeData } from './TableNode'

// Custom node types definition for React Flow
const nodeTypes = {
  table: TableNode,
}

// TODO: Persist node positions to localStorage across sessions

interface SchemaCanvasProps {
  models: ModelMeta[]
}

function layoutGraph(nodes: Node<TableNodeData>[], edges: Edge[]) {
  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  g.setGraph({ rankdir: 'LR', align: 'UL', ranksep: 140, nodesep: 60 })

  nodes.forEach((node) => {
    const fieldCount = node.data.scalarFields?.length || 5
    const height = 44 + fieldCount * 28 + 16
    g.setNode(node.id, { width: 280, height })
  })

  edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target)
  })

  dagre.layout(g)

  const layoutedNodes = nodes.map((node) => {
    const pos = g.node(node.id)
    const fieldCount = node.data.scalarFields?.length || 5
    const height = 44 + fieldCount * 28 + 16
    return {
      ...node,
      position: {
        x: pos ? pos.x - 140 : 0,
        y: pos ? pos.y - height / 2 : 0,
      },
    }
  })

  return { nodes: layoutedNodes, edges }
}

function InnerSchemaCanvas({ models }: SchemaCanvasProps) {
  const { fitView } = useReactFlow()
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  // Construct initial nodes & edges from schema introspection
  const { initialNodes, initialEdges } = useMemo(() => {
    const rawNodes: Node<TableNodeData>[] = models.map((m) => ({
      id: m.name,
      type: 'table',
      position: { x: 0, y: 0 },
      data: {
        name: m.name,
        lowerName: m.lowerName,
        scalarFields: m.scalarFields,
        relationFields: m.relationFields,
        isDimmed: false,
        isConnected: false,
      },
    }))

    const rawEdges: Edge[] = []
    models.forEach((model) => {
      model.relationFields.forEach((rel) => {
        // Only create edge for the owning side where relationFromFields exists
        if (rel.relationFromFields && rel.relationFromFields.length > 0) {
          const fromField = rel.relationFromFields[0]
          const toField = (rel.relationToFields && rel.relationToFields[0]) || 'id'
          const targetModel = rel.type

          // Directed from Parent/Target PK (right) to Child/Source FK (left)
          rawEdges.push({
            id: `edge-${model.name}.${fromField}->${targetModel}.${toField}`,
            source: targetModel,
            target: model.name,
            sourceHandle: `${targetModel}.${toField}-source`,
            targetHandle: `${model.name}.${fromField}-target`,
            type: 'smoothstep',
            animated: false,
            style: {
              stroke: 'var(--dbview-edge-default)',
              strokeWidth: 1.5,
            },
          })
        }
      })
    })

    const { nodes: layoutedNodes, edges: layoutedEdges } = layoutGraph(rawNodes, rawEdges)
    return { initialNodes: layoutedNodes, initialEdges: layoutedEdges }
  }, [models])

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  // Handle auto layout button
  const handleAutoLayout = useCallback(() => {
    const { nodes: newNodes, edges: newEdges } = layoutGraph(nodes, edges)
    setNodes(newNodes)
    setEdges(newEdges)
    setTimeout(() => {
      fitView({ padding: 0.2, duration: 400 })
    }, 50)
  }, [nodes, edges, setNodes, setEdges, fitView])

  // Initial fit view on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.2, duration: 400 })
    }, 100)
    return () => clearTimeout(timer)
  }, [fitView])

  // Handle node selection & dimming
  const handleNodeClick: NodeMouseHandler = useCallback((_, node) => {
    setSelectedNodeId((prev) => (prev === node.id ? null : node.id))
  }, [])

  const handlePaneClick = useCallback(() => {
    setSelectedNodeId(null)
  }, [])

  // Derive styled nodes and edges without setState in an effect
  const { displayNodes, displayEdges } = useMemo(() => {
    if (!selectedNodeId) {
      const mappedNodes = nodes.map((n) => ({
        ...n,
        selected: false,
        data: {
          ...n.data,
          isDimmed: false,
          isConnected: false,
        },
      }))
      const mappedEdges = edges.map((e) => ({
        ...e,
        style: {
          stroke: 'var(--dbview-edge-default)',
          strokeWidth: 1.5,
          opacity: 1,
        },
        zIndex: 0,
      }))
      return { displayNodes: mappedNodes, displayEdges: mappedEdges }
    }

    const connectedEdges = edges.filter(
      (e) => e.source === selectedNodeId || e.target === selectedNodeId
    )
    const connectedEdgeIds = new Set(connectedEdges.map((e) => e.id))
    const connectedNodeIds = new Set<string>([selectedNodeId])

    connectedEdges.forEach((e) => {
      connectedNodeIds.add(e.source)
      connectedNodeIds.add(e.target)
    })

    const mappedNodes = nodes.map((n) => {
      const isSelected = n.id === selectedNodeId
      const isConnected = connectedNodeIds.has(n.id) && !isSelected
      const isDimmed = !connectedNodeIds.has(n.id)

      return {
        ...n,
        selected: isSelected,
        data: {
          ...n.data,
          isDimmed,
          isConnected,
        },
      }
    })

    const mappedEdges = edges.map((e) => {
      const isIncident = connectedEdgeIds.has(e.id)
      return {
        ...e,
        style: {
          stroke: isIncident ? 'var(--dbview-edge-active)' : 'var(--dbview-edge-default)',
          strokeWidth: isIncident ? 2 : 1.5,
          opacity: isIncident ? 1 : 0.25,
        },
        zIndex: isIncident ? 10 : 0,
      }
    })

    return { displayNodes: mappedNodes, displayEdges: mappedEdges }
  }, [nodes, edges, selectedNodeId])

  return (
    <div className="w-full h-full relative flex flex-col bg-[#FAFAFA]">
      {/* Top action bar overlay */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-3">
        <button
          onClick={handleAutoLayout}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0D0D0F] hover:bg-[#161618] text-[#F2F2F2] border border-[#262626] rounded-md text-xs font-medium shadow-sm transition-all hover:border-[#E8384F]/50 active:scale-95 cursor-pointer"
          title="Auto-arrange table cards"
        >
          <LayoutGrid size={13} style={{ color: 'var(--dbview-accent)' }} />
          <span>Auto Layout</span>
        </button>
      </div>

      {/* React Flow canvas */}
      <div className="w-full h-full min-h-[500px]">
        <ReactFlow
          nodes={displayNodes}
          edges={displayEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          onPaneClick={handlePaneClick}
          nodeTypes={nodeTypes}
          fitView
          minZoom={0.2}
          maxZoom={2}
          proOptions={{ hideAttribution: true }}
          className="bg-[#FAFAFA]"
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1.5}
            color="#E5E5E5"
            style={{ backgroundColor: 'var(--dbview-canvas-bg)' }}
          />
          <Controls
            showInteractive={false}
            className="!bg-[#0D0D0F] !border !border-[#262626] !rounded-lg !overflow-hidden !shadow-md [&>button]:!bg-[#0D0D0F] [&>button]:!border-b [&>button]:!border-[#262626] [&>button]:!fill-[#F2F2F2] hover:[&>button]:!bg-[#161618]"
          />
        </ReactFlow>
      </div>

      {/* Bottom legend */}
      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-4 px-3 py-1.5 bg-[#0D0D0F]/90 backdrop-blur-sm border border-[#262626] rounded-md text-[11px] shadow-sm">
        <div className="flex items-center gap-1.5">
          <Key size={11} style={{ color: 'var(--dbview-accent)' }} />
          <span style={{ color: 'var(--dbview-text-muted)' }}>Primary key</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: '#8A8A8E' }}
          />
          <span style={{ color: 'var(--dbview-text-muted)' }}>Non-nullable</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="w-1.5 h-1.5 rounded-full border"
            style={{ borderColor: '#66666A' }}
          />
          <span style={{ color: 'var(--dbview-text-muted)' }}>Nullable</span>
        </div>
      </div>
    </div>
  )
}

export default function SchemaCanvas({ models }: SchemaCanvasProps) {
  return (
    <ReactFlowProvider>
      <InnerSchemaCanvas models={models} />
    </ReactFlowProvider>
  )
}

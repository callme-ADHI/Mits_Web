'use client'

import React from 'react'
import { Handle, Position, NodeProps, Node } from '@xyflow/react'
import { Database, Key } from 'lucide-react'
import { ScalarFieldMeta, RelationFieldMeta } from '@/lib/schemaIntrospection'

export function formatPostgresType(type: string): string {
  switch (type.toLowerCase()) {
    case 'string':
      return 'text'
    case 'boolean':
      return 'bool'
    case 'datetime':
      return 'timestamptz'
    case 'int':
      return 'int4'
    case 'bigint':
      return 'int8'
    case 'float':
      return 'float8'
    case 'decimal':
      return 'numeric'
    case 'json':
      return 'jsonb'
    default:
      return type.toLowerCase()
  }
}

export type TableNodeData = {
  name: string
  lowerName: string
  scalarFields: ScalarFieldMeta[]
  relationFields: RelationFieldMeta[]
  isDimmed?: boolean
  isConnected?: boolean
}

export type TableNodeType = Node<TableNodeData, 'table'>

export function TableNode({ data, selected }: NodeProps<TableNodeType>) {
  const isDimmed = data.isDimmed
  const isConnected = data.isConnected

  return (
    <div
      className={`rounded-lg select-none transition-all duration-200 ${
        isDimmed ? 'opacity-40' : 'opacity-100'
      }`}
      style={{
        backgroundColor: 'var(--dbview-table-bg)',
        border: selected
          ? '1px solid var(--dbview-accent)'
          : isConnected
          ? '1px solid var(--dbview-accent)'
          : '1px solid var(--dbview-table-border)',
        boxShadow: selected
          ? '0 0 24px var(--dbview-accent-glow)'
          : isConnected
          ? '0 0 12px var(--dbview-accent-glow)'
          : '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
        minWidth: '260px',
        maxWidth: '320px',
      }}
    >
      {/* Table Header Strip */}
      <div
        className="px-3.5 py-2.5 rounded-t-lg flex items-center justify-between border-b"
        style={{
          backgroundColor: 'var(--dbview-table-header-bg)',
          borderColor: 'var(--dbview-table-border)',
        }}
      >
        <div className="flex items-center gap-2">
          <Database size={14} style={{ color: 'var(--dbview-accent)' }} />
          <span
            className="font-bold text-xs tracking-wide"
            style={{ color: 'var(--dbview-text)' }}
          >
            {data.name}
          </span>
        </div>
        <span
          className="text-[10px] font-mono px-1.5 py-0.5 rounded"
          style={{
            backgroundColor: '#1E1E22',
            color: 'var(--dbview-text-muted)',
          }}
        >
          {data.scalarFields.length} cols
        </span>
      </div>

      {/* Scalar Columns List */}
      <div className="py-1">
        {data.scalarFields.map((field) => {
          const typeLabel = formatPostgresType(field.type)
          const isHighlighted = selected || isConnected

          return (
            <div
              key={field.name}
              className="relative px-3 py-1.5 flex items-center justify-between text-xs group hover:bg-white/5 transition-colors"
            >
              {/* Target handle on Left */}
              <Handle
                type="target"
                position={Position.Left}
                id={`${data.name}.${field.name}-target`}
                style={{
                  left: -5,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: isHighlighted ? 'var(--dbview-accent)' : '#3F3F46',
                  border: '1.5px solid #18181B',
                }}
              />

              {/* Source handle on Right */}
              <Handle
                type="source"
                position={Position.Right}
                id={`${data.name}.${field.name}-source`}
                style={{
                  right: -5,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: isHighlighted ? 'var(--dbview-accent)' : '#3F3F46',
                  border: '1.5px solid #18181B',
                }}
              />

              {/* Left: Key / Dot + Field Name */}
              <div className="flex items-center gap-2 overflow-hidden pr-2">
                {field.isId ? (
                  <Key
                    size={11}
                    className="shrink-0"
                    style={{ color: 'var(--dbview-accent)' }}
                  />
                ) : field.isRequired ? (
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: '#8A8A8E' }}
                    title="Non-nullable"
                  />
                ) : (
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0 border"
                    style={{ borderColor: '#66666A' }}
                    title="Nullable"
                  />
                )}

                <span
                  className="font-medium truncate text-xs"
                  style={{ color: 'var(--dbview-text)' }}
                  title={field.name}
                >
                  {field.name}
                </span>
              </div>

              {/* Right: Type Badge */}
              <span
                className="font-mono text-[11px] shrink-0"
                style={{ color: 'var(--dbview-text-muted)' }}
              >
                {typeLabel}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
export default TableNode

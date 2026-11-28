import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import {
  getModelMeta,
  filterSensitiveFields,
  SENSITIVE_FIELDS,
} from '@/lib/schemaIntrospection'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ model: string; id: string }>
}

export default async function RecordDetailPage({ params }: PageProps) {
  const { model: rawModel, id: rawId } = await params
  const id = decodeURIComponent(rawId)

  const meta = getModelMeta(rawModel)
  if (!meta) {
    notFound()
  }

  type FindUniqueDelegate = {
    findUnique?: (args: { where: Record<string, unknown> }) => Promise<Record<string, unknown> | null>
    count?: (args: { where: Record<string, unknown> }) => Promise<number>
  }

  const delegate = (prisma as unknown as Record<string, FindUniqueDelegate>)[meta.lowerName]
  if (!delegate || typeof delegate.findUnique !== 'function') {
    notFound()
  }

  let row: Record<string, unknown> | null = null
  try {
    row = await delegate.findUnique({
      where: { [meta.idField]: id },
    })
  } catch (err) {
    console.error('findUnique error:', err)
  }

  if (!row) {
    notFound()
  }

  const cleanRow = filterSensitiveFields(row)
  const columns = meta.scalarFields.filter((f) => !SENSITIVE_FIELDS.has(f.name))

  // Compute relation counts and target links
  const relationsWithCounts = await Promise.all(
    meta.relationFields.map(async (rel) => {
      const relLower = rel.type.charAt(0).toLowerCase() + rel.type.slice(1)
      const relDelegate = (prisma as unknown as Record<string, FindUniqueDelegate>)[relLower]

      if (rel.isList && rel.foreignKeyField && relDelegate && typeof relDelegate.count === 'function') {
        let count = 0
        try {
          count = await relDelegate.count({
            where: { [rel.foreignKeyField]: id },
          })
        } catch (e) {
          console.error(`Count relation error ${rel.name}:`, e)
        }
        return {
          name: rel.name,
          type: rel.type,
          isList: true,
          count,
          link: `/tables/${rel.type}?${rel.foreignKeyField}=${encodeURIComponent(id)}`,
          foreignKeyField: rel.foreignKeyField,
        }
      }

      // Single relation (many-to-one / one-to-one)
      const fk = rel.relationFromFields?.[0]
      const fkVal = fk ? row[fk] : null

      return {
        name: rel.name,
        type: rel.type,
        isList: false,
        count: fkVal ? 1 : 0,
        fkValue: fkVal,
        link: fkVal ? `/tables/${rel.type}/${encodeURIComponent(String(fkVal))}` : null,
        foreignKeyField: fk,
      }
    })
  )

  return (
    <div className="space-y-6">
      {/* Breadcrumb Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
          <Link href="/" className="hover:text-slate-900">
            Models
          </Link>
          <span>/</span>
          <Link href={`/tables/${meta.name}`} className="hover:text-slate-900">
            {meta.name}
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-mono font-medium truncate max-w-xs">
            {id}
          </span>
        </div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <span>{meta.name}</span>
          <span className="text-xs px-2 py-0.5 bg-slate-100 font-mono text-slate-600 rounded">
            {id}
          </span>
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scalar Fields Panel */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Record Fields</h2>
            <span className="text-xs text-slate-500">{columns.length} fields</span>
          </div>

          <div className="divide-y divide-slate-100">
            {columns.map((c) => {
              const val = cleanRow[c.name]
              let display: React.ReactNode = '—'

              if (val !== null && val !== undefined) {
                if (val instanceof Date) {
                  display = val.toISOString()
                } else if (typeof val === 'boolean') {
                  display = (
                    <span
                      className={`inline-block px-2 py-0.5 text-xs font-semibold rounded ${
                        val
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {val ? 'true' : 'false'}
                    </span>
                  )
                } else if (typeof val === 'object') {
                  display = (
                    <pre className="text-xs bg-slate-50 p-2 rounded overflow-x-auto max-h-48 text-slate-800">
                      {JSON.stringify(val, null, 2)}
                    </pre>
                  )
                } else {
                  display = String(val)
                }
              }

              return (
                <div
                  key={c.name}
                  className="px-5 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs"
                >
                  <div className="font-medium text-slate-500 flex items-center gap-1.5">
                    <span>{c.name}</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      ({c.type})
                    </span>
                  </div>
                  <div className="sm:col-span-2 text-slate-900 break-words font-mono text-[11px]">
                    {display}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Relations Panel */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-sm font-semibold text-slate-900">
                Connected Relations
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Navigate foreign keys &amp; linked collections
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {relationsWithCounts.length === 0 ? (
                <div className="p-4 text-xs text-slate-400 text-center">
                  No defined relations
                </div>
              ) : (
                relationsWithCounts.map((rel) => (
                  <div key={rel.name} className="p-4 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {rel.name}
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">
                        {rel.isList ? 'one-to-many' : 'many-to-one'} → {rel.type}
                      </div>
                    </div>

                    <div>
                      {rel.link ? (
                        <Link
                          href={rel.link}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#E8384F] hover:opacity-80 rounded font-medium transition-colors"
                        >
                          <span className="tabular-nums font-semibold">
                            {rel.count}
                          </span>
                          <span>Explore →</span>
                        </Link>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

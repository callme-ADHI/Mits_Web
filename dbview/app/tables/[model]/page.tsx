import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import {
  getModelMeta,
  filterRows,
  SENSITIVE_FIELDS,
} from '@/lib/schemaIntrospection'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ model: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function TableBrowserPage({ params, searchParams }: PageProps) {
  const { model: rawModel } = await params
  const query = await searchParams

  const meta = getModelMeta(rawModel)
  if (!meta) {
    notFound()
  }

  type FindManyDelegate = {
    findMany?: (args: {
      where?: Record<string, unknown>
      take?: number
      skip?: number
      cursor?: Record<string, unknown>
      orderBy?: Record<string, 'asc' | 'desc'>
    }) => Promise<Record<string, unknown>[]>
  }

  const delegate = (prisma as unknown as Record<string, FindManyDelegate>)[meta.lowerName]
  if (!delegate || typeof delegate.findMany !== 'function') {
    notFound()
  }

  // Build where filter dynamically based on DMMF scalar types
  const where: Record<string, unknown> = {}
  for (const field of meta.scalarFields) {
    const rawVal = query[field.name]
    if (typeof rawVal === 'string' && rawVal.trim().length > 0) {
      const val = rawVal.trim()
      if (field.type === 'String') {
        where[field.name] = { contains: val, mode: 'insensitive' }
      } else if (field.type === 'Boolean') {
        where[field.name] = val === 'true'
      } else if (field.type === 'Int') {
        const num = parseInt(val, 10)
        if (!isNaN(num)) where[field.name] = num
      } else if (field.type === 'DateTime') {
        const d = new Date(val)
        if (!isNaN(d.getTime())) where[field.name] = d
      } else {
        where[field.name] = val
      }
    }
  }

  const cursor = typeof query.cursor === 'string' ? query.cursor : undefined
  const take = 50

  const findArgs: {
    where: Record<string, unknown>
    take: number
    skip?: number
    cursor?: Record<string, unknown>
    orderBy: Record<string, 'asc' | 'desc'>
  } = {
    where,
    take: take + 1,
    orderBy: meta.hasCreatedAt ? { createdAt: 'desc' } : { [meta.idField]: 'asc' },
  }

  if (cursor) {
    findArgs.cursor = { [meta.idField]: cursor }
    findArgs.skip = 1
  }

  let rawRows: Record<string, unknown>[] = []
  try {
    rawRows = await delegate.findMany(findArgs)
  } catch (err) {
    console.error('findMany error:', err)
  }

  const hasNextPage = rawRows.length > take
  const pageRows = hasNextPage ? rawRows.slice(0, take) : rawRows
  const cleanRows = filterRows(pageRows)

  const nextCursor = hasNextPage && cleanRows.length > 0
    ? String(cleanRows[cleanRows.length - 1][meta.idField])
    : null

  // Columns to display (excluding sensitive fields)
  const columns = meta.scalarFields.filter((f) => !SENSITIVE_FIELDS.has(f.name))

  // Build query string for Next link
  const nextParams = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (k !== 'cursor' && typeof v === 'string') {
      nextParams.set(k, v)
    }
  }
  if (nextCursor) {
    nextParams.set('cursor', nextCursor)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link href="/" className="hover:text-slate-900">
              Models
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-semibold">{meta.name}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {meta.name}
          </h1>
        </div>

        <Link
          href={`/tables/${meta.name}`}
          className="text-xs px-2.5 py-1.5 border border-slate-200 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-50"
        >
          Reset filters
        </Link>
      </div>

      {/* Filter bar */}
      <form method="GET" className="bg-white p-3 border border-slate-200 rounded-lg flex flex-wrap gap-2 items-center text-xs">
        <span className="font-semibold text-slate-600 mr-1">Filter:</span>
        {columns.slice(0, 4).map((f) => (
          <input
            key={f.name}
            type="text"
            name={f.name}
            placeholder={`${f.name}...`}
            defaultValue={typeof query[f.name] === 'string' ? (query[f.name] as string) : ''}
            className="px-2.5 py-1 border border-slate-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#E8384F]"
          />
        ))}
        <button
          type="submit"
          className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded font-medium transition-colors"
        >
          Apply
        </button>
      </form>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                {columns.map((c) => (
                  <th key={c.name} className="px-4 py-3 whitespace-nowrap">
                    {c.name}
                  </th>
                ))}
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cleanRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="px-4 py-8 text-center text-slate-400 text-sm"
                  >
                    No records found
                  </td>
                </tr>
              ) : (
                cleanRows.map((row, idx) => {
                  const idVal = row[meta.idField]
                  return (
                    <tr
                      key={idVal ? String(idVal) : idx}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {columns.map((c) => {
                        const val = row[c.name]
                        let display: string
                        if (val === null || val === undefined) {
                          display = '—'
                        } else if (val instanceof Date) {
                          display = val.toISOString()
                        } else if (typeof val === 'boolean') {
                          display = val ? 'true' : 'false'
                        } else if (typeof val === 'object') {
                          display = JSON.stringify(val)
                        } else {
                          display = String(val)
                        }

                        const isId = c.name === meta.idField
                        return (
                          <td
                            key={c.name}
                            className={`px-4 py-2.5 max-w-xs truncate ${
                              isId ? 'font-mono text-[#E8384F] font-medium' : ''
                            }`}
                          >
                            {isId && idVal ? (
                              <Link
                                href={`/tables/${meta.name}/${encodeURIComponent(String(idVal))}`}
                                className="hover:underline"
                              >
                                {display}
                              </Link>
                            ) : (
                              <span title={display}>{display}</span>
                            )}
                          </td>
                        )
                      })}
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        {Boolean(idVal) && (
                          <Link
                            href={`/tables/${meta.name}/${encodeURIComponent(String(idVal))}`}
                            className="text-[#E8384F] hover:opacity-80 font-medium"
                          >
                            View →
                          </Link>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div>
            Showing <span className="font-medium text-slate-700">{cleanRows.length}</span> rows
          </div>
          <div className="flex gap-2">
            {cursor && (
              <Link
                href={`/tables/${meta.name}`}
                className="px-3 py-1 bg-white border border-slate-300 rounded hover:bg-slate-100 text-slate-700 font-medium"
              >
                First page
              </Link>
            )}
            {hasNextPage && nextCursor && (
              <Link
                href={`/tables/${meta.name}?${nextParams.toString()}`}
                className="px-3 py-1 bg-slate-900 text-white rounded hover:bg-slate-800 font-medium"
              >
                Next page →
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

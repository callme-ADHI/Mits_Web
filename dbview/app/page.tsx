import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getAllModels } from '@/lib/schemaIntrospection'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const models = getAllModels()

  const modelsWithCounts = await Promise.all(
    models.map(async (m) => {
      let count = 0
      try {
        const delegate = (prisma as unknown as Record<string, { count?: () => Promise<number> }>)[m.lowerName]
        if (delegate && typeof delegate.count === 'function') {
          count = await delegate.count()
        }
      } catch (err) {
        console.error(`Error counting model ${m.name}:`, err)
      }
      return {
        ...m,
        count,
      }
    })
  )

  const totalRows = modelsWithCounts.reduce((acc, m) => acc + m.count, 0)

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Database Models
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Cross-tenant live data explorer &amp; schema overview
          </p>
        </div>
        <div className="text-right">
          <div className="text-lg font-bold text-slate-900 tabular-nums">
            {totalRows.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500">Total Live Rows</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modelsWithCounts.map((m) => (
          <Link
            key={m.name}
            href={`/tables/${m.name}`}
            className="group block bg-white border border-slate-200 rounded-lg p-5 hover:border-[#E8384F]/50 hover:shadow-sm transition-all"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 group-hover:text-[#E8384F] transition-colors">
                  {m.name}
                </h2>
                <div className="text-xs text-slate-500 mt-1 flex gap-3">
                  <span>{m.scalarFields.length} fields</span>
                  <span>•</span>
                  <span>{m.relationFields.length} relations</span>
                </div>
              </div>
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {m.count.toLocaleString()}
              </span>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="font-mono text-[11px] text-slate-400">
                {m.lowerName}
              </span>
              <span className="text-[#E8384F] font-medium group-hover:translate-x-0.5 transition-transform">
                Explore rows →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

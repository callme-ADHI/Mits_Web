import { getAllModels } from '@/lib/schemaIntrospection'
import SchemaCanvas from '@/components/SchemaCanvas'

export const dynamic = 'force-dynamic'

export default function SchemaPage() {
  const models = getAllModels()

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            Schema Visualizer
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Interactive entity-relationship diagram with live foreign-key routing
          </p>
        </div>
        <div className="text-xs text-slate-500 font-medium">
          {models.length} Data Models Defined
        </div>
      </div>

      <div className="w-full h-[calc(100vh-11rem)] min-h-[580px] bg-[#FAFAFA] rounded-xl border border-slate-200 shadow-sm overflow-hidden relative">
        <SchemaCanvas models={models} />
      </div>
    </div>
  )
}

import { Prisma } from '@prisma/client'

export const SENSITIVE_FIELDS = new Set([
  'passwordHash',
  'password',
  'token',
  'secret',
])

export interface ScalarFieldMeta {
  name: string
  type: string
  isId: boolean
  isRequired: boolean
  isUnique: boolean
}

export interface RelationFieldMeta {
  name: string
  type: string
  isList: boolean
  relationName: string
  relationFromFields?: string[]
  relationToFields?: string[]
  foreignKeyField?: string
}

export interface ModelMeta {
  name: string
  lowerName: string
  scalarFields: ScalarFieldMeta[]
  relationFields: RelationFieldMeta[]
  idField: string
  hasCreatedAt: boolean
}

export function getAllModels(): ModelMeta[] {
  const models = Prisma.dmmf.datamodel.models
  return models.map((m) => {
    const scalarFields: ScalarFieldMeta[] = m.fields
      .filter((f) => (f.kind === 'scalar' || f.kind === 'enum') && !SENSITIVE_FIELDS.has(f.name))
      .map((f) => ({
        name: f.name,
        type: f.type,
        isId: !!f.isId,
        isRequired: !!f.isRequired,
        isUnique: !!f.isUnique,
      }))

    const relationFields: RelationFieldMeta[] = m.fields
      .filter((f) => f.kind === 'object')
      .map((f) => {
        let fk: string | undefined
        if (f.relationFromFields && f.relationFromFields.length > 0) {
          fk = f.relationFromFields[0]
        } else {
          // Look up reverse field in the related model
          const relatedModel = models.find((rm) => rm.name === f.type)
          const reverseField = relatedModel?.fields.find(
            (rf) =>
              rf.relationName === f.relationName &&
              rf.relationFromFields &&
              rf.relationFromFields.length > 0
          )
          if (reverseField && reverseField.relationFromFields) {
            fk = reverseField.relationFromFields[0]
          }
        }

        return {
          name: f.name,
          type: f.type,
          isList: !!f.isList,
          relationName: f.relationName ?? '',
          relationFromFields: f.relationFromFields ? [...f.relationFromFields] : [],
          relationToFields: f.relationToFields ? [...f.relationToFields] : [],
          foreignKeyField: fk,
        }
      })

    const idField = scalarFields.find((f) => f.isId)?.name ?? 'id'
    const hasCreatedAt = scalarFields.some((f) => f.name === 'createdAt')

    return {
      name: m.name,
      lowerName: m.name.charAt(0).toLowerCase() + m.name.slice(1),
      scalarFields,
      relationFields,
      idField,
      hasCreatedAt,
    }
  })
}

export function getModelMeta(name: string): ModelMeta | null {
  const all = getAllModels()
  const found = all.find(
    (m) => m.name.toLowerCase() === name.toLowerCase()
  )
  return found ?? null
}

export type GenericRow = Record<string, unknown>

export function filterSensitiveFields<T extends GenericRow>(row: T): GenericRow {
  if (!row || typeof row !== 'object') return row
  const clean: GenericRow = {}
  for (const [key, val] of Object.entries(row)) {
    if (!SENSITIVE_FIELDS.has(key)) {
      clean[key] = val
    }
  }
  return clean
}

export function filterRows<T extends GenericRow>(rows: T[]): GenericRow[] {
  return rows.map(filterSensitiveFields)
}

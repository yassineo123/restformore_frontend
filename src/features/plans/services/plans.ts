import type { Plan, PlanDraft } from '../../../shared/models/app'
import { apiRequest } from '../../../shared/services/api'

const plansPath = () => process.env.EXPO_PUBLIC_PLANS_PATH ?? '/api/plans'

function value(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) if (record[key] !== undefined) return record[key]
  return undefined
}

function parsePlan(data: unknown): Plan {
  if (typeof data !== 'object' || data === null) throw new Error('De backend gaf een ongeldig plan terug.')
  const record = data as Record<string, unknown>
  const id = value(record, 'id', 'planId')
  const name = value(record, 'name')
  const days = value(record, 'days', 'weekdays')
  const start = value(record, 'start', 'startTime')
  const end = value(record, 'end', 'endTime')
  const apps = value(record, 'apps', 'blockedApps')
  const reminder = value(record, 'reminder', 'reminderEnabled')
  const createdAt = value(record, 'createdAt', 'created_at')
  if ((typeof id !== 'string' && typeof id !== 'number') || typeof name !== 'string' || !Array.isArray(days) || !days.every(day => typeof day === 'number')
    || typeof start !== 'string' || typeof end !== 'string' || !Array.isArray(apps) || !apps.every(app => typeof app === 'string') || typeof reminder !== 'boolean') {
    throw new Error('De backend gaf een ongeldig plan terug.')
  }
  const timestamp = typeof createdAt === 'number' ? createdAt : typeof createdAt === 'string' ? Date.parse(createdAt) : NaN
  return { id: String(id), name, days: days as number[], start, end, apps: apps as string[], reminder, createdAt: Number.isFinite(timestamp) ? timestamp : Date.now() }
}

export async function getPlans(): Promise<Plan[]> {
  const data = await apiRequest<unknown>(plansPath())
  const list: unknown[] = Array.isArray(data) ? data : typeof data === 'object' && data !== null && Array.isArray((data as Record<string, unknown>).plans) ? (data as Record<string, unknown>).plans as unknown[] : []
  return list.map(parsePlan)
}

export async function createPlan(draft: PlanDraft): Promise<Plan> {
  return parsePlan(await apiRequest<unknown>(plansPath(), { method: 'POST', body: JSON.stringify(draft) }))
}

export async function updatePlan(id: string, draft: PlanDraft): Promise<Plan> {
  return parsePlan(await apiRequest<unknown>(`${plansPath()}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(draft) }))
}

export async function deletePlan(id: string): Promise<void> {
  await apiRequest<void>(`${plansPath()}/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

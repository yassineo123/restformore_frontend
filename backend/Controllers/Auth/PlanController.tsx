import {request} from "../Httpclient.tsx"

export interface PlanDTO{
    id: number;
    name: string;
    days: number;
    start: string;
    end: string;
    apps: string[];
    reminder: boolean;
    createdAt: Date;
}

export type NewPlan = Omit<PlanDTO, "id">;

export const planController = {
    getById: (id: number) => request<PlanDTO>("GET", 'plans/${id}'),
    create: (plan: NewPlan) => request<NewPlan>("POST", "plans", plan),
    update: (id: number, user: NewPlan) => request<PlanDTO>("PUT", `plans/${id}`, plan),
    delete: (id: number) => request<void>("DELETE", `plans/${id}`),
}
import {request} from "backend/Controllers/Httpclient.tsx"

export interface QuestionDTO{
    id: number;
    vraagtekst: string;
    antwoord: string;
}

export type NewQuestion = Omit<QuestionDTO, "id">;

export const questionController = {
  getById: (id: number) => request<QuestionDTO>("GET", `users/${id}`),
  create: (user: NewQuestion) => request<QuestionDTO>("POST", "users", user),
  update: (id: number, user: NewQuestion) => request<QuestionDTO>("PUT", `users/${id}`, user),
  delete: (id: number) => request<void>("DELETE", `users/${id}`),
}
export type QuestionOption = { id: number; text: string }
export type Question = { id: number; text: string; options: QuestionOption[] }
export type QuestionAnswer = { questionId: number; questionOptionId: number }

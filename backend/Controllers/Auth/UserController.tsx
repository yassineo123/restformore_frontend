import {request} from "../Httpclient.tsx"

export interface UserDTO {
  id: number;
  name: string;
  email: string;
}

export type NewUser = Omit<UserDTO, "id">;

export const userController = {
  getById: (id: number) => request<UserDTO>("GET", `users/${id}`),
  create: (user: NewUser) => request<UserDTO>("POST", "users", user),
  update: (id: number, user: NewUser) => request<UserDTO>("PUT", `users/${id}`, user),
  delete: (id: number) => request<void>("DELETE", `users/${id}`),
};
import {z} from "zod";

export const productSchema = z.object({
  name: z.string().min(2),
  description: z.string().default(""),
  price: z.number().positive(),
  stock: z.number().int().min(0),
})

export const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(8),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
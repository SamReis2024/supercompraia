/**
 * Validações usando Zod
 */

import { z } from 'zod';
import { Product, Category, CATEGORIES, Budget, Settings, CartItem } from '../types';

// Schema para preço (em centavos)
export const PriceSchema = z.number().int().nonnegative();

// Schema para quantidade
export const QuantitySchema = z.number().int().positive();

// Schema para nome de produto
export const ProductNameSchema = z.string().min(1, 'Nome é obrigatório').max(200, 'Nome muito longo');

// Schema para marca
export const BrandSchema = z.string().max(100).optional();

// Schema para unidade
export const UnitSchema = z.string().min(1, 'Unidade é obrigatória').max(20);

// Schema para categoria
export const CategorySchema = z.enum(CATEGORIES);

// Schema para produto
export const ProductSchema = z.object({
  id: z.string().uuid(),
  name: ProductNameSchema,
  brand: BrandSchema,
  unit: UnitSchema,
  price: PriceSchema,
  quantity: QuantitySchema,
  category: CategorySchema,
  createdAt: z.date(),
  updatedAt: z.date(),
  priceHistory: z.array(z.object({
    date: z.date(),
    price: PriceSchema
  }))
});

// Schema para cart item
export const CartItemSchema = z.object({
  productId: z.string().uuid(),
  price: PriceSchema,
  quantity: QuantitySchema
});

// Schema para orçamento
export const BudgetSchema = z.object({
  monthlyLimit: PriceSchema,
  spent: PriceSchema,
  period: z.enum(['weekly', 'monthly', 'custom']),
  startDate: z.date(),
  endDate: z.date()
});

// Schema para configurações
export const SettingsSchema = z.object({
  currency: z.enum(['BRL', 'USD', 'EUR']).default('BRL'),
  theme: z.enum(['light', 'dark', 'system']).default('system'),
  budgetPeriod: z.enum(['weekly', 'monthly', 'custom']).default('monthly'),
  notifications: z.boolean().default(true),
  privacy: z.object({
    autoDelete: z.boolean().default(false),
    deleteAfterDays: z.number().int().min(1).max(365).default(30)
  })
});

// Schema para validação de entrada de imagem
export const ImageInputSchema = z.object({
  file: z.instanceof(File),
  mimeTypes: z.array(z.string()).refine(
    types => types.some(t => t.startsWith('image/')),
    'O arquivo deve ser uma imagem'
  ),
  maxSize: z.number().refine(
    size => size <= 10 * 1024 * 1024, // 10MB máximo
    'A imagem deve ter no máximo 10MB'
  )
});

// Schema para dados da etiqueta OCR
export const LabelDataSchema = z.object({
  rawText: z.string(),
  productName: z.string().min(1),
  brand: z.string().optional(),
  price: PriceSchema,
  unit: z.string().min(1),
  confidence: z.number().min(0).max(100)
});

// Funções de validação reutilizáveis
export const isValidPrice = (price: unknown): price is number => {
  return PriceSchema.safeParse(price).success;
};

export const isValidQuantity = (quantity: unknown): quantity is number => {
  return QuantitySchema.safeParse(quantity).success;
};

export const isValidProductName = (name: unknown): name is string => {
  return ProductNameSchema.safeParse(name).success;
};

export const isValidCartItem = (item: unknown): CartItem | null => {
  const result = CartItemSchema.safeParse(item);
  return result.success ? result.data : null;
};

export const isValidProduct = (product: unknown): Product | null => {
  const result = ProductSchema.safeParse(product);
  return result.success ? result.data : null;
};

export const isValidBudget = (budget: unknown): Budget | null => {
  const result = BudgetSchema.safeParse(budget);
  return result.success ? result.data : null;
};

export const isValidSettings = (settings: unknown): Settings | null => {
  const result = SettingsSchema.safeParse(settings);
  return result.success ? result.data : null;
};
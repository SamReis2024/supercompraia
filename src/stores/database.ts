/**
 * Banco de dados IndexedDB via Dexie.js
 * Todos os valores monetários são armazenados em centavos inteiros
 */

import Dexie, { Table } from 'dexie';
import { Product, PriceHistoryEntry, Purchase, CartItem, Budget, Settings, Cart } from '../types';

// Instância singleton do banco - Dexie v4 API
const db = new Dexie('SuperCompraDB');

db.version(1).stores({
  products: 'id, name, brand, category, price, createdAt, updatedAt',
  purchases: 'id, date, total, itemsCount',
  budget: 'id',
  settings: 'id',
  cart: 'id'
});

db.version(2).stores({
  products: 'id, name, brand, category, price, createdAt, updatedAt, priceHistory.date',
  purchases: 'id, date, total, itemsCount',
  budget: 'id',
  settings: 'id',
  cart: 'id'
});

// Serviços de acesso ao banco

// Produtos
export const ProductService = {
  async getAll(): Promise<Product[]> {
    return await db.table<Product>('products').toArray();
  },

  async getById(id: string): Promise<Product | undefined> {
    return await db.table<Product>('products').get(id);
  },

  async create(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'priceHistory'>): Promise<string> {
    const now = new Date();
    const id = crypto.randomUUID();
    const product: Product = {
      id,
      name: data.name,
      brand: data.brand,
      unit: data.unit,
      price: data.price,
      quantity: data.quantity,
      category: data.category,
      priceHistory: [{ date: now, price: data.price }],
      createdAt: now,
      updatedAt: now
    };
    await db.table<Product>('products').add(product);
    return id;
  },

  async update(id: string, data: Partial<Product>): Promise<void> {
    const updates = {
      ...data,
      updatedAt: new Date()
    };
    await db.table<Product>('products').update(id, updates);
  },

  async delete(id: string): Promise<void> {
    await db.table<Product>('products').delete(id);
  },

  async deleteAll(): Promise<void> {
    await db.table<Product>('products').clear();
  },

  async addPriceHistory(id: string, price: number): Promise<void> {
    const product = await db.table<Product>('products').get(id);
    if (!product) return;

    const entry: PriceHistoryEntry = {
      date: new Date(),
      price
    };

    await db.table<Product>('products').update(id, {
      priceHistory: [...product.priceHistory, entry],
      updatedAt: new Date()
    });
  }
};

// Carrinho
export const CartService = {
  async get(): Promise<Cart> {
    const cart = await db.table<Cart>('cart').toArray();
    return cart[0] ?? { items: [] };
  },

  async save(cart: Cart): Promise<string> {
    const existing = await db.table<Cart>('cart').toArray();
    if (existing[0] && existing[0].id) {
      const { id, ...cartWithoutId } = { ...cart, id: existing[0].id };
      await db.table<Cart>('cart').put(cart);
      return existing[0].id;
    }
    const newId = crypto.randomUUID();
    await db.table<Cart>('cart').add({ ...cart, id: newId });
    return newId;
  },

  async clear(): Promise<void> {
    await db.table<Cart>('cart').clear();
  }
};

// Compras
export const PurchaseService = {
  async getAll(): Promise<Purchase[]> {
    return await db.table<Purchase>('purchases').toArray();
  },

  async getById(id: string): Promise<Purchase | undefined> {
    return await db.table<Purchase>('purchases').get(id);
  },

  async create(total: number, items: CartItem[]): Promise<string> {
    const id = crypto.randomUUID();
    const purchase: Purchase = {
      id,
      date: new Date(),
      total,
      itemsCount: items.length,
      items
    };
    await db.table<Purchase>('purchases').add(purchase);
    return id;
  },

  async delete(id: string): Promise<void> {
    await db.table<Purchase>('purchases').delete(id);
  },

  async deleteAll(): Promise<void> {
    await db.table<Purchase>('purchases').clear();
  }
};

// Orçamento
export const BudgetService = {
  async get(): Promise<Budget | null> {
    const budget = await db.table<Budget>('budget').toArray();
    return budget[0] ?? null;
  },

  async create(monthlyLimit: number): Promise<string> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const budgetItem: Budget = {
      id: crypto.randomUUID(),
      monthlyLimit,
      spent: 0,
      period: 'monthly',
      startDate: startOfMonth,
      endDate: endOfMonth
    };
    await db.table<Budget>('budget').add(budgetItem);
    return budgetItem.id!;
  },

  async updateSpent(id: string, additionalAmount: number): Promise<void> {
    const budget = await db.table<Budget>('budget').get(id);
    if (!budget) return;
    await db.table<Budget>('budget').update(id, {
      spent: budget.spent + additionalAmount
    });
  },

  async update(id: string, data: Partial<Budget>): Promise<void> {
    await db.table<Budget>('budget').update(id, data);
  },

  async reset(): Promise<void> {
    await db.table<Budget>('budget').clear();
  },

  async delete(id: string): Promise<void> {
    await db.table<Budget>('budget').delete(id);
  },

  async deleteAll(): Promise<void> {
    await db.table<Budget>('budget').clear();
  }
};

// Configurações
export const SettingsService = {
  async get(): Promise<Settings | null> {
    const settings = await db.table<Settings>('settings').toArray();
    return settings[0] ?? null;
  },

  async save(settings: Settings): Promise<string> {
    const existing = await db.table<Settings>('settings').toArray();
    if (existing[0] && existing[0].id) {
      const { id, ...rest } = settings;
      const settingsWithoutId = { ...rest };
      await db.table<Settings>('settings').update(existing[0].id, settingsWithoutId);
      return existing[0].id;
    }
    const newId = crypto.randomUUID();
    await db.table<Settings>('settings').add({ ...settings, id: newId });
    return newId;
  },

  async getDefault(): Promise<Settings> {
    return {
      id: crypto.randomUUID(),
      currency: 'BRL',
      theme: 'system',
      budgetPeriod: 'monthly',
      notifications: true,
      privacy: {
        autoDelete: false,
        deleteAfterDays: 30
      }
    };
  },

  async deleteAll(): Promise<void> {
    await db.table<Settings>('settings').clear();
  }
};

// Exportar o banco para uso em componentes
export default db;
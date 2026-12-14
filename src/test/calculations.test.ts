import { describe, it, expect } from 'vitest';
import {
  calculateCartSubtotal,
  calculateCartTotal,
  calculateBudgetBalance,
  isBudgetExceeded,
  formatCurrency,
  addItemToCart,
  removeItemFromCart,
  updateCartItemQuantity,
  clearCart,
  toCents,
  toReal,
  calculatePriceVariation,
  calculatePriceVariationPercent
} from '../utils/calculations';
import { Cart, Budget } from '../types';

describe('Financial Calculations', () => {
  describe('calculateCartSubtotal', () => {
    it('should calculate subtotal correctly', () => {
      const cart: Cart = {
        items: [
          { productId: '1', price: 100, quantity: 2 },
          { productId: '2', price: 250, quantity: 3 }
        ]
      };
      expect(calculateCartSubtotal(cart)).toBe(950); // 200 + 750
    });

    it('should return 0 for empty cart', () => {
      const cart: Cart = { items: [] };
      expect(calculateCartSubtotal(cart)).toBe(0);
    });
  });

  describe('calculateCartTotal', () => {
    it('should return same as subtotal', () => {
      const cart: Cart = {
        items: [
          { productId: '1', price: 500, quantity: 1 }
        ]
      };
      expect(calculateCartTotal(cart)).toBe(500);
    });
  });

  describe('calculateBudgetBalance', () => {
    it('should calculate balance correctly', () => {
      const budget: Budget = {
        monthlyLimit: 10000, // R$ 100
        spent: 3500, // R$ 35
        period: 'monthly',
        startDate: new Date(),
        endDate: new Date()
      };
      expect(calculateBudgetBalance(budget)).toBe(6500);
    });

    it('should return 0 for null budget', () => {
      expect(calculateBudgetBalance(null)).toBe(0);
    });
  });

  describe('isBudgetExceeded', () => {
    it('should return true when over budget', () => {
      const budget: Budget = {
        monthlyLimit: 10000,
        spent: 12000,
        period: 'monthly',
        startDate: new Date(),
        endDate: new Date()
      };
      expect(isBudgetExceeded(budget)).toBe(true);
    });

    it('should return false when within budget', () => {
      const budget: Budget = {
        monthlyLimit: 10000,
        spent: 8000,
        period: 'monthly',
        startDate: new Date(),
        endDate: new Date()
      };
      expect(isBudgetExceeded(budget)).toBe(false);
    });
  });

  describe('formatCurrency', () => {
    it('should format Brazilian Real correctly', () => {
      expect(formatCurrency(1999, 'BRL')).toBe('R$\xa019,99');
      expect(formatCurrency(10000, 'BRL')).toBe('R$\xa0100,00');
    });

    it('should format USD correctly', () => {
      expect(formatCurrency(100, 'USD')).toBe('US$\xa01,00');
    });

    it('should format EUR correctly', () => {
      expect(formatCurrency(100, 'EUR')).toBe('€\xa01,00');
    });
  });

  describe('addItemToCart', () => {
    it('should add new item to empty cart', () => {
      const cart: Cart = { items: [] };
      const updated = addItemToCart(cart, 'product-1', 100, 2);
      expect(updated.items).toHaveLength(1);
      expect(updated.items[0]).toEqual({ productId: 'product-1', price: 100, quantity: 2 });
    });

    it('should increase quantity for existing item', () => {
      const cart: Cart = {
        items: [{ productId: 'product-1', price: 100, quantity: 2 }]
      };
      const updated = addItemToCart(cart, 'product-1', 100, 1);
      expect(updated.items[0].quantity).toBe(3);
    });
  });

  describe('removeItemFromCart', () => {
    it('should remove item from cart', () => {
      const cart: Cart = {
        items: [
          { productId: 'product-1', price: 100, quantity: 1 },
          { productId: 'product-2', price: 200, quantity: 1 }
        ]
      };
      const updated = removeItemFromCart(cart, 'product-1');
      expect(updated.items).toHaveLength(1);
      expect(updated.items[0].productId).toBe('product-2');
    });
  });

  describe('updateCartItemQuantity', () => {
    it('should update quantity', () => {
      const cart: Cart = {
        items: [{ productId: 'product-1', price: 100, quantity: 1 }]
      };
      const updated = updateCartItemQuantity(cart, 'product-1', 5);
      expect(updated.items[0].quantity).toBe(5);
    });

    it('should remove item when quantity is 0', () => {
      const cart: Cart = {
        items: [{ productId: 'product-1', price: 100, quantity: 5 }]
      };
      const updated = updateCartItemQuantity(cart, 'product-1', 0);
      expect(updated.items).toHaveLength(0);
    });
  });

  describe('clearCart', () => {
    it('should return empty cart', () => {
      const result = clearCart();
      expect(result.items).toHaveLength(0);
    });
  });

  describe('toCents and toReal', () => {
    it('should convert real to cents correctly', () => {
      expect(toCents(100.5)).toBe(10050);
      expect(toCents(19.99)).toBe(1999);
      expect(toCents(0.99)).toBe(99);
    });

    it('should convert cents to real correctly', () => {
      expect(toReal(10050)).toBe(100.5);
      expect(toReal(1999)).toBe(19.99);
      expect(toReal(99)).toBe(0.99);
    });
  });

  describe('calculatePriceVariation', () => {
    it('should calculate positive variation', () => {
      expect(calculatePriceVariation(100, 150)).toBe(50);
    });

    it('should calculate negative variation', () => {
      expect(calculatePriceVariation(200, 150)).toBe(-50);
    });
  });

  describe('calculatePriceVariationPercent', () => {
    it('should calculate correct percentage', () => {
      expect(calculatePriceVariationPercent(100, 150)).toBe(50);
      expect(calculatePriceVariationPercent(200, 150)).toBe(-25);
    });

    it('should handle zero old price', () => {
      expect(calculatePriceVariationPercent(0, 100)).toBe(100);
      expect(calculatePriceVariationPercent(0, 0)).toBe(0);
    });
  });
});
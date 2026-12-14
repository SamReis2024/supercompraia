/**
 * Serviços de cálculo financeiro
 * Todos os valores são em centavos inteiros para evitar problemas de ponto flutuante
 */

import { Product, Cart, CartItem, Budget, Purchase, Category, CATEGORIES } from '../types';

// Calcular subtotal de um item
export function calculateItemSubtotal(item: CartItem): number {
  return item.price * item.quantity;
}

// Calcular subtotal do carrinho
export function calculateCartSubtotal(cart: Cart): number {
  return cart.items.reduce((sum, item) => sum + calculateItemSubtotal(item), 0);
}

// Calcular total do carrinho
export function calculateCartTotal(cart: Cart): number {
  return calculateCartSubtotal(cart);
}

// Calcular saldo do orçamento
export function calculateBudgetBalance(budget: Budget | null): number {
  if (!budget) return 0;
  return budget.monthlyLimit - budget.spent;
}

// Calcular se orçamento foi excedido
export function isBudgetExceeded(budget: Budget | null): boolean {
  if (!budget) return false;
  return budget.spent >= budget.monthlyLimit;
}

// Calcular variação de preço (diferença entre preços)
export function calculatePriceVariation(oldPrice: number, newPrice: number): number {
  return newPrice - oldPrice;
}

// Calcular percentual de variação de preço
export function calculatePriceVariationPercent(oldPrice: number, newPrice: number): number {
  if (oldPrice === 0) return newPrice > 0 ? 100 : 0;
  return ((newPrice - oldPrice) / oldPrice) * 100;
}

// Formatar valor monetário (de centavos para moeda brasileira)
export function formatCurrency(value: number, currency: 'BRL' | 'USD' | 'EUR' = 'BRL'): string {
  const valueInReal = value / 100;

  const formatters = {
    BRL: new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }),
    USD: new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'USD'
    }),
    EUR: new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'EUR'
    })
  };

  return formatters[currency].format(valueInReal);
}

// Converter para string com 2 casas decimais
export function formatNumber(value: number): string {
  return (value / 100).toFixed(2);
}

// Adicionar item ao carrinho
export function addItemToCart(cart: Cart, productId: string, price: number, quantity: number = 1): Cart {
  const existingItem = cart.items.find(item => item.productId === productId);

  if (existingItem) {
    return {
      ...cart,
      items: cart.items.map(item =>
        item.productId === productId
          ? { ...item, quantity: item.quantity + quantity }
          : item
      )
    };
  }

  return {
    ...cart,
    items: [...cart.items, { productId, price, quantity }]
  };
}

// Remover item do carrinho
export function removeItemFromCart(cart: Cart, productId: string): Cart {
  return {
    ...cart,
    items: cart.items.filter(item => item.productId !== productId)
  };
}

// Atualizar quantidade de um item no carrinho
export function updateCartItemQuantity(cart: Cart, productId: string, quantity: number): Cart {
  if (quantity <= 0) {
    return removeItemFromCart(cart, productId);
  }

  return {
    ...cart,
    items: cart.items.map(item =>
      item.productId === productId
        ? { ...item, quantity }
        : item
    )
  };
}

// Atualizar preço de um item no carrinho
export function updateCartItemPrice(cart: Cart, productId: string, newPrice: number): Cart {
  return {
    ...cart,
    items: cart.items.map(item =>
      item.productId === productId
        ? { ...item, price: newPrice }
        : item
    )
  };
}

// Limpar o carrinho
export function clearCart(): Cart {
  return { items: [] };
}

// Calcular valor total de uma compra
export function calculatePurchaseTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + calculateItemSubtotal(item), 0);
}

// Obter categoria padrão baseada no nome do produto
export function guessCategory(productName: string): Category {
  const lowerName = productName.toLowerCase();

  if (lowerName.includes('banana') || lowerName.includes('maçã') || lowerName.includes('laranja') ||
      lowerName.includes('abacaxi') || lowerName.includes('morango') || lowerName.includes('fruta')) {
    return 'Frutas e Verduras';
  }

  if (lowerName.includes('carne') || lowerName.includes('bife') || lowerName.includes('coxinha') ||
      lowerName.includes('frango') || lowerName.includes('peixe')) {
    return 'Carnes';
  }

  if (lowerName.includes('leite') || lowerName.includes('queijo') || lowerName.includes('iogurte') ||
      lowerName.includes('manteiga')) {
    return 'Laticínios';
  }

  if (lowerName.includes('pão') || lowerName.includes('bolo') || lowerName.includes('biscoito')) {
    return 'Padaria';
  }

  if (lowerName.includes('água') || lowerName.includes('refrigerante') || lowerName.includes('suco')) {
    return 'Bebidas';
  }

  if (lowerName.includes('lata') || lowerName.includes('enlatado')) {
    return 'Enlatados';
  }

  if (lowerName.includes('congelado') || lowerName.includes('tornozelo')) {
    return 'Congelados';
  }

  return 'Outros';
}

// Validar preço (deve ser positivo em centavos)
export function validatePrice(price: number): boolean {
  return price >= 0;
}

// Validar quantidade
export function validateQuantity(quantity: number): boolean {
  return quantity > 0;
}

// Calcular média de preços
export function calculateAveragePrice(prices: number[]): number {
  if (prices.length === 0) return 0;
  const sum = prices.reduce((acc, price) => acc + price, 0);
  return Math.round(sum / prices.length);
}

// Obter preço mais baixo de um produto
export function getLowestPrice(prices: number[]): number {
  if (prices.length === 0) return 0;
  return Math.min(...prices);
}

// Obter preço mais alto de um produto
export function getHighestPrice(prices: number[]): number {
  if (prices.length === 0) return 0;
  return Math.max(...prices);
}

// Converter real para centavos
export function toCents(value: number): number {
  return Math.round(value * 100);
}

// Converter centavos para real
export function toReal(cents: number): number {
  return cents / 100;
}
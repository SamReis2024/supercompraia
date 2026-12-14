import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import db, { ProductService, CartService, PurchaseService, BudgetService, SettingsService } from '../stores/database';
import { calculateCartTotal } from '../utils/calculations';
import { LabelData, Budget, Settings, Cart, Purchase } from '../types';
import { toast } from 'react-hot-toast';

// Product hooks
export function useProducts() {
  const result = useQuery({
    queryKey: ['products'],
    queryFn: () => ProductService.getAll(),
    staleTime: 1000 * 60 * 5
  });
  return {
    products: result.data ?? [],
    isLoading: result.isLoading,
    error: result.error
  };
}

export function useAddProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: LabelData): Promise<string> => {
      const productId: string = await ProductService.create({
        name: data.productName!,
        brand: data.brand,
        unit: data.unit!,
        price: data.price!,
        quantity: 1,
        category: ''
      });
      return productId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<import('../types').Product> }) => {
      return await ProductService.update(id, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      return await ProductService.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
  });
}

export function useRemoveFromCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (productId: string) => {
      const cart = await CartService.get();
      const updatedCart = {
        ...cart,
        items: cart.items.filter(item => item.productId !== productId)
      };
      await CartService.save(updatedCart);
      return updatedCart;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    }
  });
}

// Cart hooks
export function useCart() {
  const result = useQuery({
    queryKey: ['cart'],
    queryFn: () => CartService.get(),
    staleTime: 1000 * 60 * 5
  });
  return {
    cart: result.data ?? { items: [] },
    isLoading: result.isLoading,
    error: result.error
  };
}

export function useAddToCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ productId, price }: { productId: string; price: number }) => {
      const cart = await CartService.get();
      const existingItem = cart.items.find(item => item.productId === productId);

      const updatedCart = existingItem
        ? {
            ...cart,
            items: cart.items.map(item =>
              item.productId === productId
                ? { ...item, quantity: item.quantity + 1 }
                : item
            )
          }
        : {
            ...cart,
            items: [...cart.items, { productId, price, quantity: 1 }]
          };

      await CartService.save(updatedCart);
      return updatedCart;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    }
  });
}

export function useUpdateQuantity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      const cart = await CartService.get();
      const updatedCart = {
        ...cart,
        items: cart.items.map(item =>
          item.productId === productId
            ? { ...item, quantity }
            : item
        )
      };
      await CartService.save(updatedCart);
      return updatedCart;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    }
  });
}

export function useAddItemToCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ productId, price, quantity }: { productId: string; price: number; quantity: number }) => {
      const cart = await CartService.get();
      const updatedCart = {
        ...cart,
        items: [...cart.items, { productId, price, quantity }]
      };
      await CartService.save(updatedCart);
      return updatedCart;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    }
  });
}

export function useRemoveProductFromCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (productId: string) => {
      const cart = await CartService.get();
      const updatedCart = {
        ...cart,
        items: cart.items.filter(item => item.productId !== productId)
      };
      await CartService.save(updatedCart);
      return updatedCart;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    }
  });
}

export function useRemoveProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      await ProductService.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
  });
}

export function useUpdatePrice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ productId, newPrice }: { productId: string; newPrice: number }): Promise<void> => {
      await ProductService.update(productId, { price: newPrice });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await CartService.clear();
      return { items: [] };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    }
  });
}

// Budget hooks
export function useBudget() {
  const result = useQuery({
    queryKey: ['budget'],
    queryFn: () => BudgetService.get(),
    staleTime: 1000 * 60 * 5
  });
  return {
    budget: result.data ?? null,
    isLoading: result.isLoading,
    error: result.error
  };
}

export function useSetBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (monthlyLimit: number) => {
      return await BudgetService.create(monthlyLimit);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget'] });
    }
  });
}

export function useUpdateBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updates: Partial<Budget>): Promise<void> => {
      const budget = await BudgetService.get();
      if (budget && budget.id) {
        await BudgetService.update(budget.id, updates);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget'] });
    }
  });
}

export function useResetBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      return await BudgetService.reset();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget'] });
    }
  });
}

// Purchase hooks
export function usePurchaseHistory() {
  const result = useQuery({
    queryKey: ['purchases'],
    queryFn: () => PurchaseService.getAll(),
    staleTime: 1000 * 60 * 5
  });
  return {
    purchases: result.data ?? [],
    isLoading: result.isLoading,
    error: result.error
  };
}

export function useSavePurchase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (items: Cart['items']): Promise<string> => {
      const total = calculateCartTotal({ items });
      const purchased = await PurchaseService.create(total, items);

      // Update budget spent
      const budget = await BudgetService.get();
      if (budget && budget.id) {
        await BudgetService.updateSpent(budget.id, total);
      }

      // Clear cart
      await CartService.clear();

      return String(purchased);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['budget'] });
    }
  });
}

export function useDeletePurchase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      await PurchaseService.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
    }
  });
}

// Settings hooks
export function useSettings() {
  const result = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const settings = await SettingsService.get();
      if (!settings) {
        const defaultSettings = await SettingsService.getDefault();
        await SettingsService.save(defaultSettings);
        return defaultSettings;
      }
      return settings;
    },
    staleTime: 1000 * 60 * 5
  });
  return {
    data: result.data,
    isLoading: result.isLoading,
    error: result.error
  };
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updates: Partial<Settings>) => {
      const settings = await SettingsService.get();
      if (settings) {
        return await SettingsService.save({ ...settings, ...updates });
      }
      return null;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    }
  });
}

export function useExportData() {
  return useMutation({
    mutationFn: async () => {
      const [purchases, settings] = await Promise.all([
        PurchaseService.getAll(),
        SettingsService.get()
      ]);

      const data = {
        purchases,
        settings,
        exportedAt: new Date().toISOString()
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `supercompra-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      return data;
    },
    onSuccess: () => {
      toast.success('Dados exportados com sucesso!');
    }
  });
}

export function useDeleteData() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await ProductService.deleteAll();
      await PurchaseService.deleteAll();
      await BudgetService.deleteAll();
      await SettingsService.deleteAll();
      await CartService.clear();
      return true;
    },
    onSuccess: () => {
      queryClient.clear();
      toast.success('Todos os dados foram excluídos!');
    }
  });
}

// Cart summary hook
export function useCartSummary() {
  const { cart } = useCart();

  const total = calculateCartTotal({ items: cart?.items ?? [] });

  return {
    items: cart?.items ?? [],
    total,
    itemCount: cart?.items?.length ?? 0
  };
}

// Last purchase hook
export function useLastPurchase() {
  const { purchases } = usePurchaseHistory();

  const lastPurchase = purchases?.[0] ?? null;

  return {
    lastPurchase
  };
}
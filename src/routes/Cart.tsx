import { ShoppingCart, Trash2 } from 'lucide-react';
import { useCart, useUpdateQuantity, useRemoveProduct, useClearCart } from '../hooks';
import CartItemCard from '../components/CartItemCard';
import type { Budget, CartItem } from '../types';
import { formatCurrency, calculateCartTotal } from '../utils/calculations';
import { toast } from 'react-hot-toast';

interface CartProps {
  budget?: Budget;
}

export default function Cart() {
  const { cart, isLoading } = useCart();
  const cartItems = cart ?? { items: [] };
  const updateQuantity = useUpdateQuantity();
  const removeProduct = useRemoveProduct();
  const clearCart = useClearCart();

  const total = calculateCartTotal(cartItems);

  const handleQuantityChange = (productId: string, quantity: number) => {
    updateQuantity.mutate({ productId, quantity });
  };

  const handleRemove = (productId: string) => {
    removeProduct.mutate(productId);
  };

  const handleClearCart = () => {
    if (window.confirm('Limpar o carrinho? Esta ação não pode ser desfeita.')) {
      clearCart.mutate();
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-900">Carrinho</h2>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          Carregando...
        </div>
      </div>
    );
  }

  const itemsCount = cartItems.items.reduce((sum: number, item: CartItem) => sum + item.quantity, 0);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900">Carrinho de Compras</h2>

      {/* Cart Items */}
      {cartItems.items.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <ShoppingCart className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600 mb-4">Seu carrinho está vazio</p>
          <button
            onClick={() => window.history.back()}
            className="bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700"
          >
            Continuar comprando
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {cartItems.items.map((item: CartItem) => (
            <CartItemCard
              key={item.productId}
              item={item}
              productName={`Produto ${item.productId.substring(0, 8)}`}
              onUpdate={handleQuantityChange}
              onDelete={handleRemove}
            />
          ))}
        </div>
      )}

      {/* Total */}
      {cartItems.items.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-lg font-medium text-gray-700">Subtotal</span>
            <span className="text-xl font-bold text-gray-900">
              {formatCurrency(total, 'BRL')}
            </span>
          </div>

          <button
            onClick={handleClearCart}
            className="w-full bg-red-600 text-white py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-red-700"
          >
            <Trash2 className="w-4 h-4" />
            <span>Limpar carrinho</span>
          </button>
        </div>
      )}
    </div>
  );
}
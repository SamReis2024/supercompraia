import { Trash2, Plus, Minus } from 'lucide-react';
import { formatCurrency } from '../utils/calculations';
import { CartItem } from '../types';

interface CartItemCardProps {
  item: CartItem;
  productName: string;
  onUpdate: (productId: string, quantity: number) => void;
  onDelete: (productId: string) => void;
}

export default function CartItemCard({
  item,
  productName,
  onUpdate,
  onDelete
}: CartItemCardProps) {
  const handleQuantityChange = (newQuantity: number) => {
    onUpdate(item.productId, newQuantity);
  };

  const handleIncrement = () => {
    handleQuantityChange(item.quantity + 1);
  };

  const handleDecrement = () => {
    if (item.quantity > 1) {
      handleQuantityChange(item.quantity - 1);
    }
  };

  const subtotal = item.price * item.quantity;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-3">
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="font-medium text-gray-900">{productName}</h3>
          <span className="text-sm text-gray-500">
            {formatCurrency(item.price, 'BRL')} cada
          </span>
        </div>
        <button
          onClick={() => onDelete(item.productId)}
          className="text-red-600 hover:text-red-700 p-1"
        >
          <Trash2 size={20} />
        </button>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            onClick={handleDecrement}
            className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-300 hover:bg-gray-100"
          >
            <Minus size={16} />
          </button>
          <span className="w-8 text-center font-medium">{item.quantity}</span>
          <button
            onClick={handleIncrement}
            className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-300 hover:bg-gray-100"
          >
            <Plus size={16} />
          </button>
        </div>

        <span className="font-medium text-gray-900">
          {formatCurrency(subtotal, 'BRL')}
        </span>
      </div>
    </div>
  );
}
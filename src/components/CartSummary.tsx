import { ShoppingCart } from 'lucide-react';
import { useCartSummary } from '../hooks';
import { formatCurrency } from '../utils/calculations';
import { Link } from 'react-router-dom';

export default function CartSummary() {
  const { items, total, itemCount } = useCartSummary();

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="bg-blue-50 rounded-lg p-4 mb-4">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm text-blue-600">Total do carrinho</p>
          <p className="text-lg font-bold text-blue-900">
            {formatCurrency(total, 'BRL')}
          </p>
        </div>
        <Link
          to="/cart"
          className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 transition-colors"
        >
          <ShoppingCart className="w-5 h-5" />
        </Link>
      </div>
    </div>
  );
}
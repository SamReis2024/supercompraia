import { Product } from '../types';
import { formatCurrency } from '../utils/calculations';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  showAddButton?: boolean;
}

export default function ProductCard({
  product,
  onAddToCart,
  showAddButton = true
}: ProductCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-medium text-gray-900">{product.name}</h3>
        {product.brand && (
          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
            {product.brand}
          </span>
        )}
      </div>

      <p className="text-sm text-gray-600 mb-2">{product.unit}</p>

      <div className="flex justify-between items-center mb-3">
        <span className="text-lg font-bold text-blue-600">
          {formatCurrency(product.price, 'BRL')}
        </span>
        <span className="text-sm text-gray-500">
          Qtd: {product.quantity}
        </span>
      </div>

      {product.category && (
        <span className="text-xs text-gray-500 mb-3 block">
          Categoria: {product.category}
        </span>
      )}

      {showAddButton && (
        <button
          onClick={() => onAddToCart(product)}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Adicionar ao carrinho
        </button>
      )}
    </div>
  );
}
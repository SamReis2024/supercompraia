import { Link } from 'react-router-dom';
import { Camera, ShoppingCart, PiggyBank, History, TrendingUp } from 'lucide-react';
import BudgetProgress from '../components/BudgetProgress';
import { useBudget, useCartSummary, useLastPurchase } from '../hooks';
import { Budget, CartItem, Product } from '../types';
import { formatCurrency } from '../utils/calculations';

export default function Home() {
  const { budget } = useBudget();
  const { items, total } = useCartSummary();
  const { lastPurchase } = useLastPurchase();

  // Calcular total para esta semana (simples)
  const itemsCount = items.reduce((sum: number, item: CartItem) => sum + item.quantity, 0);

  return (
    <div className="space-y-4">
      {/* Budget Progress */}
      <BudgetProgress budget={budget} />

      {/* Cart Summary */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-4">
        <h2 className="text-lg font-medium text-gray-900 mb-3">Compra Atual</h2>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-sm text-gray-600">Itens</p>
            <p className="text-xl font-bold text-gray-900">{itemsCount}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Subtotal</p>
            <p className="text-xl font-bold text-blue-600">
              {formatCurrency(total, 'BRL')}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Saldo</p>
            <p className="text-xl font-bold text-green-600">
              {budget ? formatCurrency(budget.monthlyLimit - budget.spent, 'BRL') : '-'}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="space-y-3">
        <Link
          to="/camera"
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors"
        >
          <Camera className="w-5 h-5" />
          <span>Adicionar via Câmera</span>
        </Link>

        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/products"
            className="bg-white border border-gray-200 rounded-lg p-4 flex items-center gap-3 hover:shadow-md transition-shadow"
          >
            <ShoppingCart className="w-5 h-5 text-blue-600" />
            <div>
              <p className="font-medium text-gray-900">Produtos</p>
              <p className="text-sm text-gray-500">{items.length} no carrinho</p>
            </div>
          </Link>

          <Link
            to="/budget"
            className="bg-white border border-gray-200 rounded-lg p-4 flex items-center gap-3 hover:shadow-md transition-shadow"
          >
            <PiggyBank className="w-5 h-5 text-green-600" />
            <div>
              <p className="font-medium text-gray-900">Orçamento</p>
              <p className="text-sm text-gray-500">Gerenciar limite</p>
            </div>
          </Link>
        </div>

        <Link
          to="/history"
          className="w-full bg-white border border-gray-200 rounded-lg p-4 flex items-center justify-center gap-3 hover:shadow-md transition-shadow"
        >
          <History className="w-5 h-5 text-purple-600" />
          <span className="font-medium">Ver histórico de compras</span>
          {lastPurchase && (
            <TrendingUp className="w-4 h-4 text-gray-400" />
          )}
        </Link>
      </div>
    </div>
  );
}
import { AlertCircle, CheckCircle2, DollarSign } from 'lucide-react';
import { formatCurrency, calculateBudgetBalance, isBudgetExceeded } from '../utils/calculations';
import { Budget } from '../types';

interface BudgetProgressProps {
  budget: Budget | null;
}

export default function BudgetProgress({ budget }: BudgetProgressProps) {
  if (!budget) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-4">
        <h3 className="font-medium text-gray-900 mb-2">Orçamento</h3>
        <p className="text-gray-600 text-sm">
          Defina um orçamento mensal para controlar suas compras.
        </p>
      </div>
    );
  }

  const balance = calculateBudgetBalance(budget);
  const isExceeded = isBudgetExceeded(budget);
  const progress = budget.monthlyLimit > 0
    ? (budget.spent / budget.monthlyLimit) * 100
    : 0;

  const getStatusIcon = () => {
    if (isExceeded) return <AlertCircle className="w-5 h-5 text-red-600" />;
    if (progress > 80) return <AlertCircle className="w-5 h-5 text-amber-600" />;
    return <CheckCircle2 className="w-5 h-5 text-green-600" />;
  };

  const getStatusColor = () => {
    if (isExceeded) return 'bg-red-500';
    if (progress > 80) return 'bg-amber-500';
    return 'bg-green-500';
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-medium text-gray-900 flex items-center gap-2">
          <DollarSign className="w-5 h-5" />
          Orçamento
        </h3>
        <div className="flex items-center gap-1">
          {getStatusIcon()}
          <span className="text-sm font-medium">
            {isExceeded ? 'Excedido' : progress > 80 ? 'Próximo ao limite' : 'Dentro do limite'}
          </span>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-gray-600">Gasto</span>
          <span className="font-medium">
            {formatCurrency(budget.spent, 'BRL')} / {formatCurrency(budget.monthlyLimit, 'BRL')}
          </span>
        </div>

        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${getStatusColor()}`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      </div>

      <div className={`text-sm font-medium ${isExceeded ? 'text-red-600' : 'text-green-600'}`}>
        Saldo disponível: {formatCurrency(Math.max(0, balance), 'BRL')}
      </div>
    </div>
  );
}
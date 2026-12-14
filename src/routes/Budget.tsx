import { useState } from 'react';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import { useBudget, useSetBudget, useUpdateBudget, useResetBudget } from '../hooks';
import BudgetProgress from '../components/BudgetProgress';
import { formatCurrency, calculateBudgetBalance, isBudgetExceeded } from '../utils/calculations';
import { toast } from 'react-hot-toast';

export default function Budget() {
  const { budget } = useBudget();
  const setBudget = useSetBudget();
  const updateBudget = useUpdateBudget();
  const resetBudget = useResetBudget();
  const [newLimit, setNewLimit] = useState('');

  const handleSetBudget = () => {
    const limit = parseFloat(newLimit.replace(',', '.'));
    if (isNaN(limit) || limit <= 0) {
      toast.error('Digite um valor válido');
      return;
    }

    const cents = Math.round(limit * 100);
    setBudget.mutate(cents, {
      onSuccess: () => {
        setNewLimit('');
        toast.success('Orçamento definido com sucesso!');
      }
    });
  };

  const handleResetBudget = () => {
    if (window.confirm('Deseja resetar o orçamento ao mês atual?')) {
      resetBudget.mutate();
    }
  };

  const balance = budget ? calculateBudgetBalance(budget) : 0;
  const isExceeded = budget ? isBudgetExceeded(budget) : false;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900">Controle de Orçamento</h2>

      {/* Progresso */}
      <BudgetProgress budget={budget ?? null} />

      {/* Definir orçamento */}
      {!budget && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Definir Orçamento Mensal
          </h3>

          <div className="space-y-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">R$</span>
              <input
                type="text"
                placeholder="Ex: 500.00"
                value={newLimit}
                onChange={(e) => setNewLimit(e.target.value)}
                className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              onClick={handleSetBudget}
              className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
            >
              Definir Orçamento
            </button>
          </div>
        </div>
      )}

      {/* Budget Stats */}
      {budget && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 className="font-medium text-gray-900 mb-3">Resumo do Mês</h3>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600">Limite</p>
              <p className="font-medium text-gray-900">
                {formatCurrency(budget.monthlyLimit, 'BRL')}
              </p>
            </div>

            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600">Gasto</p>
              <p className="font-medium text-gray-900">
                {formatCurrency(budget.spent, 'BRL')}
              </p>
            </div>

            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600">Saldo</p>
              <p className={`font-medium ${isExceeded ? 'text-red-600' : 'text-green-600'}`}>
                {formatCurrency(Math.max(0, balance), 'BRL')}
              </p>
            </div>
          </div>

          {/* Alerta de limite */}
          {isExceeded && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-sm text-red-700">
                Você excedeu o orçamento! R$ {((budget.spent - budget.monthlyLimit) / 100).toFixed(2)} acima do limite.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Ações */}
      {budget && (
        <div className="flex gap-2">
          <button
            onClick={() => {
              setNewLimit((budget.monthlyLimit / 100).toFixed(2).replace('.', ','));
            }}
            className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-gray-200"
          >
            <Plus className="w-4 h-4" />
            Ajustar limite
          </button>

          <button
            onClick={handleResetBudget}
            className="flex-1 bg-red-100 text-red-700 py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-red-200"
          >
            <Trash2 className="w-4 h-4" />
            Resetar
          </button>
        </div>
      )}
    </div>
  );
}
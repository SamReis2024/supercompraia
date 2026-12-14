import { useState } from 'react';
import { History as HistoryIcon, Calendar, BarChart3 } from 'lucide-react';
import { usePurchaseHistory, useDeletePurchase } from '../hooks';
import ReceiptCard from '../components/ReceiptCard';
import { formatCurrency, calculatePriceVariationPercent } from '../utils/calculations';
import { toast } from 'react-hot-toast';

interface Purchase {
  id: string;
  date: Date;
  total: number;
  itemsCount: number;
  items: Array<{ productId: string; quantity: number; price: number }>;
}

export default function History() {
  const { purchases, isLoading } = usePurchaseHistory();
  const deletePurchase = useDeletePurchase();
  const [selectedPurchase, setSelectedPurchase] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    if (window.confirm('Deseja realmente excluir esta compra do histórico?')) {
      deletePurchase.mutate(id);
    }
  };

  const handleViewDetails = (id: string) => {
    setSelectedPurchase(selectedPurchase === id ? null : id);
  };

  // Calcular estatísticas
  const totalSpent = purchases.reduce((sum: number, p: Purchase) => sum + p.total, 0);
  const avgPurchase = purchases.length > 0 ? totalSpent / purchases.length : 0;

  // Calcular variação de preços
  const priceVariations = purchases.map((purchase: Purchase) => {
    const firstPrice = purchase.items[0]?.price || 0;
    const lastPrice = purchase.items[purchase.items.length - 1]?.price || 0;
    return calculatePriceVariationPercent(firstPrice / 100, lastPrice / 100);
  });

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900">Histórico de Compras</h2>

      {/* Stats */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-xs text-gray-600">Total Gasto</p>
          <p className="font-bold text-lg text-gray-900">
            {formatCurrency(totalSpent, 'BRL')}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-600">Compras</p>
          <p className="font-bold text-lg text-gray-900">{purchases.length}</p>
        </div>
        <div>
          <p className="text-xs text-gray-600">Média</p>
          <p className="font-bold text-lg text-gray-900">
            {formatCurrency(avgPurchase, 'BRL')}
          </p>
        </div>
      </div>

      {/* Purchase List */}
      {isLoading ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          Carregando histórico...
        </div>
      ) : purchases.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <HistoryIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600">Nenhuma compra registrada ainda</p>
          <p className="text-sm text-gray-500 mt-1">Faça compras e finalize para ver o histórico</p>
        </div>
      ) : (
        <div className="space-y-3">
          {purchases.map((purchase: Purchase) => (
            <ReceiptCard
              key={purchase.id}
              purchase={purchase}
              onClick={() => handleViewDetails(purchase.id)}
            />
          ))}
        </div>
      )}

      {/* Purchase Details Modal */}
      {selectedPurchase && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-4">
            {(() => {
              const purchase = purchases.find((p: Purchase) => p.id === selectedPurchase);
              if (!purchase) return null;

              return (
                <>
                  <h3 className="font-medium text-gray-900 mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Detalhes da Compra
                  </h3>

                  <div className="space-y-3">
                    {purchase.items.map((item: Purchase['items'][number], idx: number) => (
                      <div key={idx} className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Item {idx + 1}</span>
                        <span className="font-medium">{formatCurrency(item.price * item.quantity, 'BRL')}</span>
                      </div>
                    ))}

                    <div className="border-t pt-3">
                      <div className="flex justify-between">
                        <span className="font-medium">Total:</span>
                        <span className="font-bold">{formatCurrency(purchase.total, 'BRL')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={() => setSelectedPurchase(null)}
                      className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      Fechar
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
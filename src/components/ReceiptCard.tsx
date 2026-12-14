import { Calendar, Receipt } from 'lucide-react';
import { Purchase } from '../types';
import { formatCurrency } from '../utils/calculations';

interface ReceiptCardProps {
  purchase: Purchase;
  onClick?: () => void;
}

export default function ReceiptCard({ purchase, onClick }: ReceiptCardProps) {
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-3 cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <Receipt className="w-5 h-5 text-blue-600" />
          <h3 className="font-medium text-gray-900">Compra</h3>
        </div>
        <span className="text-lg font-bold text-gray-900">
          {formatCurrency(purchase.total, 'BRL')}
        </span>
      </div>

      <div className="text-sm text-gray-600 mb-2">
        <Calendar className="inline w-4 h-4 mr-1" />
        {formatDate(purchase.date)}
      </div>

      <div className="text-sm text-gray-600">
        <span className="font-medium">{purchase.itemsCount}</span> produtos
      </div>
    </div>
  );
}
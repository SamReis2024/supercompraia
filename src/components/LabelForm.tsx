import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LabelData, CATEGORIES } from '../types';
import { LabelDataSchema } from '../utils/validation';
import { toast } from 'react-hot-toast';

interface LabelFormProps {
  initialData: LabelData;
  onSubmit: (data: LabelData) => void;
  onCancel: () => void;
}

type LabelFormData = {
  productName: string;
  brand?: string;
  price: number;
  unit: string;
  category: string;
};

export default function LabelForm({ initialData, onSubmit, onCancel }: LabelFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm<LabelFormData>({
    resolver: zodResolver(LabelDataSchema),
    defaultValues: {
      productName: initialData.productName ?? '',
      brand: initialData.brand,
      price: initialData.price ? initialData.price / 100 : 0, // Converte de centavos para real
      unit: initialData.unit || 'un',
      category: ''
    }
  });

  const watchPrice = watch('price');

  const handleFormSubmit = (data: LabelFormData) => {
    if (!data.price || data.price < 0) {
      toast.error('Preço é obrigatório');
      return;
    }

    const formDataWithCents: LabelData = {
      ...initialData,
      productName: data.productName,
      brand: data.brand || undefined,
      price: Math.round(data.price * 100), // Converte para centavos
      unit: data.unit,
      confidence: initialData.confidence
    };
    onSubmit(formDataWithCents);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Nome do Produto
        </label>
        <input
          {...register('productName')}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
            errors.productName ? 'border-red-500' : 'border-gray-300'
          }`}
          defaultValue={initialData.productName ?? ''}
        />
        {errors.productName && (
          <p className="text-xs text-red-600 mt-1">{errors.productName.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Marca
        </label>
        <input
          {...register('brand')}
          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 border-gray-300"
          defaultValue={initialData.brand ?? ''}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Preço
          </label>
          <div className="relative">
            <input
              {...register('price', { valueAsNumber: true })}
              type="number"
              step="0.01"
              min="0"
              defaultValue={initialData.price ? initialData.price / 100 : 0}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                errors.price ? 'border-red-500' : 'border-gray-300'
              } pl-8`}
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
              R$
            </span>
          </div>
          {errors.price && (
            <p className="text-xs text-red-600 mt-1">{errors.price.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Unidade
          </label>
          <select
            {...register('unit')}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 border-gray-300"
            defaultValue={initialData.unit ?? 'un'}
          >
            <option value="un">Unidade</option>
            <option value="kg">Quilograma</option>
            <option value="g">Grama</option>
            <option value="l">Litro</option>
            <option value="ml">Mililitro</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Categoria
        </label>
        <select
          {...register('category')}
          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 border-gray-300"
        >
          <option value="">Selecione...</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Confirmar Produto
        </button>
      </div>
    </form>
  );
}
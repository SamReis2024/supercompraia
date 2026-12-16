import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LabelData, CATEGORIES, DetectedPrices } from '../types';
import { LabelDataSchema } from '../utils/validation';
import { toast } from 'react-hot-toast';
import { formatCurrency } from '../utils/calculations';
import { useState, useMemo } from 'react';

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
  const [priceType, setPriceType] = useState<'retail' | 'wholesale'>('retail');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
    getValues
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

  // Calcular qual preço usar baseado na escolha
  const selectedPrice = useMemo(() => {
    if (!initialData.detectedPrices) return initialData.price;

    if (priceType === 'retail' && initialData.detectedPrices.retail) {
      return initialData.detectedPrices.retail.price / 100;
    }
    if (priceType === 'wholesale' && initialData.detectedPrices.wholesale) {
      return initialData.detectedPrices.wholesale.price / 100;
    }
    return initialData.price;
  }, [initialData, priceType]);

  // Atualizar preço quando o tipo muda
  const handlePriceTypeChange = (type: 'retail' | 'wholesale') => {
    if (!initialData.detectedPrices) return;

    setPriceType(type);
    const newPrice = type === 'retail'
      ? initialData.detectedPrices.retail?.price
      : initialData.detectedPrices.wholesale?.price;

    if (newPrice) {
      setValue('price', newPrice / 100);
    }
  };

  const handleFormSubmit = (data: LabelFormData) => {
    // Preço é obrigatório - não pode ser 0 ou negativo (0 significa OCR não detectou)
    // Quando price é 0, o OCR não conseguiu extrair o preço
    if (!data.price || data.price <= 0) {
      toast.error('Não foi possível extrair o preço da etiqueta. Por favor, insira manualmente.');
      return;
    }

    // Determinar preço final baseado na escolha
    let finalPrice = data.price * 100; // já em centavos
    let unit = data.unit;

    if (initialData.detectedPrices?.wholesale && priceType === 'wholesale') {
      finalPrice = initialData.detectedPrices.wholesale.price;
      unit = initialData.detectedPrices.wholesale.unit;
    }

    const formDataWithCents: LabelData = {
      ...initialData,
      productName: data.productName,
      brand: data.brand || undefined,
      price: finalPrice,
      unit: unit as any,
      confidence: initialData.confidence,
      selectedPriceType: priceType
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

      {/* Seção de escolha de preço (Varejo vs Atacado) */}
      {initialData.detectedPrices?.wholesale && (
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Escolher Tipo de Preço</h3>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => handlePriceTypeChange('retail')}
              className={`w-full p-3 rounded-lg border-2 transition-colors ${
                priceType === 'retail'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="text-left">
                  <div className="font-medium text-gray-900">Preço Varejo (Unidade Única)</div>
                  <div className="text-sm text-gray-500">
                    {initialData.detectedPrices.retail &&
                      `R$ ${(initialData.detectedPrices.retail.price / 100).toFixed(2)}`}
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handlePriceTypeChange('wholesale')}
              className={`w-full p-3 rounded-lg border-2 transition-colors ${
                priceType === 'wholesale'
                  ? 'border-green-500 bg-green-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="text-left">
                  <div className="font-medium text-gray-900">Preço de Atacado</div>
                  <div className="text-sm text-gray-500">
                    {initialData.detectedPrices.wholesale && (
                      <>
                        {`R$ ${(initialData.detectedPrices.wholesale.price / 100).toFixed(2)} por ${initialData.detectedPrices.wholesale.quantity}${initialData.detectedPrices.wholesale.unit}`}
                        {initialData.detectedPrices.retail && (
                          <span className="text-green-600 block">
                            Economia: ~{((initialData.detectedPrices.retail.price - initialData.detectedPrices.wholesale.price) / initialData.detectedPrices.retail.price * 100).toFixed(1)}%
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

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
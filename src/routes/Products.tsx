import { useState } from 'react';
import { Search, Filter, X } from 'lucide-react';
import { useProducts, useRemoveFromCart, useDeleteProduct } from '../hooks';
import ProductCard from '../components/ProductCard';
import { CATEGORIES, Product } from '../types';

export default function Products() {
  const { products } = useProducts();
  const removeProduct = useRemoveFromCart();
  const deleteProduct = useDeleteProduct();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('');

  // Filtrar produtos
  const filteredProducts = products.filter((product: Product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (product.brand && product.brand.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = !filterCategory || product.category === filterCategory;

    return matchesSearch && matchesCategory;
  });

  const handleRemove = (productId: string) => {
    removeProduct.mutate(productId);
  };

  const handleDelete = (productId: string) => {
    if (window.confirm('Deseja realmente excluir este produto do histórico?')) {
      deleteProduct.mutate(productId);
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setFilterCategory('');
  };

  const hasFilters = searchTerm || filterCategory;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900">Produtos</h2>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar produtos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todas as categorias</option>
          {CATEGORIES.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        {hasFilters && (
          <button
            onClick={clearFilters}
            className="mt-2 text-sm text-blue-600 hover:text-blue-700"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* Results */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <p className="text-gray-600">
            {hasFilters ? 'Nenhum produto encontrado com os filtros' : 'Nenhum produto no carrinho'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((product: Product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={() => {}}
              showAddButton={false}
            />
          ))}
        </div>
      )}
    </div>
  );
}
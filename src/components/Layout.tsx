import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Camera,
  ShoppingCart,
  PiggyBank,
  History,
  Settings
} from 'lucide-react';

interface NavItem {
  icon: React.ReactNode;
  label: string;
  href: string;
}

const navItems: NavItem[] = [
  { icon: <Home size={24} />, label: 'Início', href: '/home' },
  { icon: <Camera size={24} />, label: 'Câmera', href: '/camera' },
  { icon: <ShoppingCart size={24} />, label: 'Produtos', href: '/products' },
  { icon: <PiggyBank size={24} />, label: 'Orçamento', href: '/budget' },
  { icon: <History size={24} />, label: 'Histórico', href: '/history' },
  { icon: <Settings size={24} />, label: 'Config', href: '/settings' }
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  // Verifica se deve mostrar a navegação (não na tela de captura)
  const showNav = !location.pathname.includes('camera') || location.pathname === '/home';

  return (
    <div className="app-container">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 px-4 py-3 md:px-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">SuperCompra IA</h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-6">
        {children}
      </main>

      {/* Bottom Navigation (Mobile) */}
      {showNav && (
        <nav className="md:hidden bg-white border-t border-gray-200">
          <div className="flex items-center justify-around py-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors ${
                    isActive
                      ? 'text-blue-600 bg-blue-50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {item.icon}
                  <span className="text-xs mt-1">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      {/* Sidebar (Desktop) */}
      {showNav && (
        <aside className="hidden md:block bg-white border-r border-gray-200 w-16">
          <nav className="flex flex-col items-center py-6 space-y-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`flex flex-col items-center justify-center w-12 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'text-blue-600 bg-blue-50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                  title={item.label}
                >
                  {item.icon}
                </Link>
              );
            })}
          </nav>
        </aside>
      )}
    </div>
  );
}
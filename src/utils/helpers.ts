/**
 * Funções helpers utilitárias
 */

export function cn(...classes: (string | boolean | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(date: Date, format: 'short' | 'long' = 'short') {
  if (format === 'long') {
    return new Intl.DateTimeFormat('pt-BR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }
  return new Intl.DateTimeFormat('pt-BR').format(date);
}

export function calculatePercentage(value: number, total: number): number {
  if (total === 0) return 0;
  return (value / total) * 100;
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function isodateToLocale(date: string): string {
  return new Date(date).toLocaleDateString('pt-BR');
}

export function formatCurrencyDisplay(value: number, currency: 'BRL' | 'USD' | 'EUR' = 'BRL'): string {
  const valueInReal = value / 100;

  const formatters = {
    BRL: new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }),
    USD: new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'USD'
    }),
    EUR: new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'EUR'
    })
  };

  return formatters[currency].format(valueInReal);
}
// Produto
export interface Product {
  id: string;
  name: string;
  brand?: string;
  unit: string;
  price: number; // em centavos
  quantity: number;
  category?: string;
  priceHistory: PriceHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

// Entrada de histórico de preços
export interface PriceHistoryEntry {
  date: Date;
  price: number; // em centavos
}

// Categoria de produtos
export const CATEGORIES = [
  'Frutas e Verduras',
  'Carnes',
  'Peixes e Avena',
  'Laticínios',
  'Padaria',
  'Bebidas',
  'Enlatados',
  'Congelados',
  'Higiene Pessoal',
  'Higiene Doméstica',
  'Limpeza',
  'Pet',
  'Outros'
] as const;

export type Category = (typeof CATEGORIES)[number];

// Item no carrinho
export interface CartItem {
  productId: string;
  quantity: number;
  price: number; // preço de compra em centavos
}

// Carrinho
export interface Cart {
  id?: string;
  items: CartItem[];
}

// Orçamento
export interface Budget {
  id?: string;
  monthlyLimit: number; // em centavos
  spent: number; // em centavos
  period: 'weekly' | 'monthly' | 'custom';
  startDate: Date;
  endDate: Date;
}

// Compra finalizada
export interface Purchase {
  id: string;
  date: Date;
  total: number; // em centavos
  itemsCount: number;
  items: CartItem[];
}

// Configurações do usuário
export interface Settings {
  id?: string;
  currency: 'BRL' | 'USD' | 'EUR';
  theme: 'light' | 'dark' | 'system';
  budgetPeriod: 'weekly' | 'monthly' | 'custom';
  notifications: boolean;
  privacy: {
    autoDelete: boolean;
    deleteAfterDays: number;
  };
}

// Dados da etiqueta reconhecida pelo OCR
export interface LabelData {
  rawText: string;
  productName?: string;
  brand?: string;
  price: number; // em centavos (obrigatório após OCR)
  unit?: string;
  confidence: number;
  // Preços detectados - para permitir escolha entre varejo e atacado
  detectedPrices?: DetectedPrices;
  // Tipo de preço selecionado pelo usuário
  selectedPriceType?: 'retail' | 'wholesale';
}

// Preço de varejo (preço normal da loja)
export interface RetailPrice {
  type: 'retail';
  price: number; // em centavos
  label: string; // texto original da etiqueta (ex: "R$ 5,90")
}

// Preço de atacado (preço em quantidade)
export interface WholesalePrice {
  type: 'wholesale';
  price: number; // em centavos
  quantity: number; // quantidade mínima
  unit: string; // unidade da quantidade (kg, g, l, ml, un)
  label: string; // texto original da etiqueta
}

// Preços detectados na etiqueta
export interface DetectedPrices {
  retail?: RetailPrice;
  wholesale?: WholesalePrice;
  primaryPrice: number; // preço a ser usado (retail por padrão)
}

// Status da câmera
export type CameraStatus = 'idle' | 'activating' | 'ready' | 'capturing' | 'processing' | 'error';

// Status do OCR
export type OCRStatus = 'idle' | 'processing' | 'completed' | 'error';

// Estado da aplicação
export interface AppState {
  products: Product[];
  cart: Cart;
  budget: Budget | null;
  settings: Settings;
  purchaseHistory: Purchase[];
  isOnline: boolean;
}

// Resultado do OCR/Tesseract
export interface OCRResult {
  text: string;
  confidence: number;
}

// API Response types
export interface ProductResponse {
  id: string;
  name: string;
  brand?: string;
  unit: string;
  price: number;
  quantity: number;
  category?: string;
  price_history?: { date: string; price: number }[];
  created_at: string;
  updated_at: string;
}

export interface PurchaseResponse {
  id: string;
  date: string;
  total: number;
  items_count: number;
  items: CartItem[];
}
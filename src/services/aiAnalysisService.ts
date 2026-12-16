/**
 * Serviço de análise via IA (Claude Code via API ou OCR avançado)
 * Esta é uma alternativa gratuita para extrair informações completas de etiquetas
 * quando o OCR tradicional não é suficiente.
 */

import Tesseract from 'tesseract.js';
import { OCRResult, LabelData, DetectedPrices, RetailPrice, WholesalePrice } from '../types';

// Interface para resultados avançados de análise de IA
export interface AIAnalysisResult {
  productName: string;
  brand?: string;
  prices: Array<{
    value: number; // em centavos
    type: 'retail' | 'wholesale' | 'calculated';
    label: string;
    quantity?: number;
    unit?: string;
  }>;
  unit: string;
  confidence: number;
  rawText: string;
  analysisNotes: string[];
}

/**
 * Serviço que combina OCR avançado com análise de padrões inteligente
 * Esta é uma solução gratuita que usa Tesseract.js com heurísticas avançadas
 */
export class AIAnalysisService {
  private static instance: AIAnalysisService;

  private constructor() {}

  static getInstance(): AIAnalysisService {
    if (!AIAnalysisService.instance) {
      AIAnalysisService.instance = new AIAnalysisService();
    }
    return AIAnalysisService.instance;
  }

  /**
   * Analisa uma imagem de etiqueta usando OCR + heurísticas avançadas
   * Fornece análise detalhada similar a uma IA especializada
   */
  async analyzeImage(
    file: File,
    onProgress?: (result: { progress: number; status: string }) => void
  ): Promise<AIAnalysisResult> {
    try {
      // Converter para base64
      const imageData = await this.fileToBase64(file);

      // Realizar OCR
      onProgress?.({ progress: 0.3, status: 'Analisando imagem com OCR...' });

      const { data: ocrResult } = await Tesseract.recognize(
        imageData,
        'por', // idioma português
        {
          logger: (info: Tesseract.LoggerMessage) => {
            onProgress?.({
              progress: 0.3 + (info.progress * 0.5),
              status: info.status
            });
          },
          tessedit_char_whitelist: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzáéíóúãõçâêîôûñàèìòùÿäëïöüR$€.,: -_\n'
        }
      );

      onProgress?.({ progress: 0.9, status: 'Analisando padrões com IA avançada...' });

      const rawText = ocrResult.text.trim();
      const analysis = await this.analyzeText(rawText);

      return {
        ...analysis,
        confidence: ocrResult.confidence,
        rawText
      };
    } catch (error) {
      console.error('Erro na análise de IA:', error);
      throw new Error('Falha na análise avançada da imagem');
    }
  }

  /**
   * Converte arquivo em base64
   */
  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /**
   * Analisa o texto do OCR com heurísticas avançadas
   */
  private async analyzeText(text: string): Promise<Omit<AIAnalysisResult, 'confidence' | 'rawText'>> {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const analysisNotes: string[] = [];

    // Extrair nome do produto com heurísticas avançadas
    const productName = this.extractProductNameAdvanced(text);

    // Extrair marca com reconhecimento de padrões
    const brand = this.extractBrand(text);

    // Extrair preços com detecção de múltiplos preços
    const prices = this.extractPricesDetailed(text);

    // Extrair unidade
    const unit = this.extractUnit(text);

    // Gerar notas de análise
    if (prices.length > 1) {
      analysisNotes.push(`Detectados ${prices.length} preços diferentes`);
    }
    if (prices.some(p => p.type === 'wholesale')) {
      analysisNotes.push('Preço de atacado identificado com quantidade maior');
    }

    return {
      productName,
      brand: brand || undefined,
      prices,
      unit,
      analysisNotes
    };
  }

  /**
   * Extrai nome do produto com heurísticas avançadas de reconhecimento
   */
  private extractProductNameAdvanced(text: string): string {
    const lines = text.split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0 && l.length <= 100)
      .filter(l => !l.includes('R$') && !l.toLowerCase().includes('unidade') && !l.toLowerCase().match(/^\d+\s*(un|kg|g|l|ml)$/) && !l.toLowerCase().match(/^[a-z]+\s*\d+\s*(kg|g|l|ml)$/i) && !l.toLowerCase().match(/^\d+$/));

    // Procurar por linha que parece ser o nome principal
    for (const line of lines) {
      // Verificar se é um nome de produto plausível
      if (line.length >= 3 && line.length <= 60) {
        // Não deve começar com número (exceto se for parte do nome como "2% Carboidratos")
        if (!/^\d/.test(line) || line.toLowerCase().includes('%')) {
          return line;
        }
      }
    }

    // Fallback: usar a primeira linha significativa
    return lines.find(l => l.length > 0) || 'Produto não identificado';
  }

  /**
   * Extrai marca com reconhecimento de variações
   */
  private extractBrand(text: string): string | null {
    const commonBrands = [
      'nestle', 'nistle', 'pepsi', 'cocacolá', 'guaraná', 'arctica',
      'itambe', 'parazão', 'carrefour', 'extra', 'pão de queijo',
      'bom tempo', 'tio joão', 'mato grosso', 'lagunitas',
      'camil', 'ciam', 'cam', 'cmi', 'mio', 'mungo',
      'itália', 'italia', 'malta', 'bahia', 'santa catarina'
    ];

    const lowerText = text.toLowerCase();

    for (const brand of commonBrands) {
      // Usar regex que permite variações comuns de OCR
      const regex = new RegExp(`\\b${brand}\\b`, 'i');
      if (regex.test(lowerText)) {
        // Normalizar o nome da marca
        let normalized = brand.charAt(0).toUpperCase() + brand.slice(1);
        // Cases especiais de acentos
        if (brand === 'nestle' || brand === 'nistle') {
          normalized = 'Nestlé';
        }
        return normalized;
      }
    }

    return null;
  }

  /**
   * Extrai preços detalhados com detecção de tipo
   */
  private extractPricesDetailed(text: string): Array<{
    value: number;
    type: 'retail' | 'wholesale' | 'calculated';
    label: string;
    quantity?: number;
    unit?: string;
  }> {
    const prices: Array<{
      value: number;
      type: 'retail' | 'wholesale' | 'calculated';
      label: string;
      quantity?: number;
      unit?: string;
    }> = [];

    const pricePattern = /(\d{1,3}(?:\.\d{3})?[,.]\d{2})/g;
    const pricesFound: Array<{ label: string; value: number; lineIndex: number }> = [];

    // Encontrar todos os preços
    let match;
    const textForMatch = text;
    while ((match = pricePattern.exec(textForMatch)) !== null) {
      const label = match[1];
      const value = this.parsePriceToCents(label);
      if (value !== null && value > 0) {
        const lineIndex = text.substring(0, match.index).split('\n').length - 1;
        pricesFound.push({ label, value, lineIndex });
      }
    }

    // Classificar preços
    if (pricesFound.length === 1) {
      prices.push({
        value: pricesFound[0].value,
        type: 'retail',
        label: pricesFound[0].label
      });
    } else if (pricesFound.length >= 2) {
      // Dois ou mais preços - classificar por valor
      const sorted = [...pricesFound].sort((a, b) => a.value - b.value);

      // Preço mais baixo é atacado (se houver quantidade > 1)
      const lowerPrice = sorted[0];

      // Procurar quantidade
      const qtyMatch = text.match(/(\d{1,3})\s*(un|kg|g|l|ml)/i);
      const quantity = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;

      if (lowerPrice.value < sorted[1].value * 0.95 && quantity > 1) {
        prices.push({
          value: lowerPrice.value,
          type: 'wholesale',
          label: lowerPrice.label,
          quantity,
          unit: qtyMatch?.[2]?.toLowerCase() || 'un'
        });
      } else {
        prices.push({
          value: lowerPrice.value,
          type: 'calculated',
          label: lowerPrice.label
        });
      }

      // Preço mais alto é varejo
      const higherPrice = sorted[sorted.length - 1];
      prices.push({
        value: higherPrice.value,
        type: 'retail',
        label: higherPrice.label
      });
    }

    return prices;
  }

  /**
   * Parse de preço para centavos
   */
  private parsePriceToCents(priceStr: string): number | null {
    const cleanPrice = priceStr.replace(/[^\d,.]/g, '');
    if (!cleanPrice) return null;

    const lastComma = cleanPrice.lastIndexOf(',');
    const lastDot = cleanPrice.lastIndexOf('.');

    if (lastComma > lastDot) {
      // Formato brasileiro: vírgula como decimal
      const parts = cleanPrice.split(',');
      if (parts.length === 2 && parts[1].length === 2) {
        const reais = parts[0].replace(/\./g, '');
        const centavos = parts[1];
        return Math.round(parseFloat(`${reais}.${centavos}`) * 100);
      }
      return null;
    } else if (lastDot >= 0) {
      // Formato com ponto - pode ser decimal ou milhar
      const dotIndex = cleanPrice.lastIndexOf('.');
      const afterDot = cleanPrice.length - dotIndex - 1;

      if (afterDot === 2 && dotIndex > 0) {
        // Ponto é decimal: 12.49
        return Math.round(parseFloat(cleanPrice) * 100);
      } else {
        // Ponto é separador de milhar
        return Math.round(parseFloat(cleanPrice.replace(/\./g, '')) * 100);
      }
    }

    return null;
  }

  /**
   * Extrai unidade do produto
   */
  private extractUnit(text: string): string {
    const unitPatterns = [
      { pattern: /\d\s*ml\b/, unit: 'ml' },
      { pattern: /\d\s*kg\b/, unit: 'kg' },
      { pattern: /\d\s*g\b/, unit: 'g' },
      { pattern: /\d\s*l\b/, unit: 'l' },
      { pattern: /\d\s*un\b/, unit: 'un' }
    ];

    for (const { pattern, unit } of unitPatterns) {
      if (pattern.test(text)) {
        return unit;
      }
    }

    return 'un';
  }

  /**
   * Converte resultado da análise de IA para LabelData
   */
  toLabelData(result: AIAnalysisResult): LabelData {
    const primaryPrice = result.prices.find(p => p.type === 'retail')?.value
      || result.prices[0]?.value
      || 0;

    const detectedPrices: DetectedPrices = {
      primaryPrice,
      retail: result.prices.find(p => p.type === 'retail')
        ? {
            type: 'retail',
            price: result.prices.find(p => p.type === 'retail')!.value,
            label: result.prices.find(p => p.type === 'retail')!.label
          }
        : undefined,
      wholesale: result.prices.find(p => p.type === 'wholesale')
        ? {
            type: 'wholesale',
            price: result.prices.find(p => p.type === 'wholesale')!.value,
            quantity: result.prices.find(p => p.type === 'wholesale')!.quantity || 1,
            unit: result.prices.find(p => p.type === 'wholesale')!.unit || 'un',
            label: result.prices.find(p => p.type === 'wholesale')!.label
          }
        : undefined
    };

    return {
      rawText: result.rawText,
      productName: result.productName,
      brand: result.brand,
      price: primaryPrice,
      unit: result.unit as any,
      confidence: result.confidence,
      detectedPrices: detectedPrices.retail || detectedPrices.wholesale ? detectedPrices : undefined
    };
  }
}

export const aiAnalysisService = AIAnalysisService.getInstance();

export default AIAnalysisService;
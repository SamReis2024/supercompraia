/**
 * Serviço de OCR usando Tesseract.js
 */

import Tesseract from 'tesseract.js';
import { OCRResult, LabelData } from '../types';

// Função para extrair preço do texto
export function extractPrice(text: string): number | null {
  // Normalizar texto: remover quebras de linha extras e espaços
  const normalizedText = text.replace(/\s+/g, ' ').trim();

  // Padrões comuns de preço no Brasil (mais abrangentes)
  const pricePatterns = [
    // Formato: R$ 10,50 ou R$10,50 (com vírgula como decimal)
    /R\$\s*(\d{1,3}(?:\.\d{3})?,\d{2}|\d+(?:[.,]\d{2})?)/,
    // Formato: 10,50 R$ ou 10.50 $ (sem symbol inicial)
    /(\d+(?:[.,]\d{2}))\s*R\$/i,
    // Formato: 10 reais, 10 reais (português)
    /(\d+(?:[.,]\d{2})?)\s*reais?/i,
    // Formato: $10.50 (dólar americano)
    /\$\s*(\d+(?:[.,]\d{2})?)/,
    // Formato: 10.50 (apenas número com decimal)
    /(?!^[^\d]*\d*$)(?:^|\s)((\d+)\.(\d{2}))(?!\d)/,
  ];

  for (const pattern of pricePatterns) {
    const match = normalizedText.match(pattern);
    if (match) {
      let priceStr = match[1];

      // Limpar qualquer caractere não numérico exceto vírgula e ponto
      priceStr = priceStr.replace(/[^\d,.]/g, '');

      // Determinar se é vírgula ou ponto como decimal
      const lastComma = priceStr.lastIndexOf(',');
      const lastDot = priceStr.lastIndexOf('.');

      if (lastComma > lastDot) {
        // Vírgula é decimal (formato brasileiro: 10,50)
        const parts = priceStr.split(',');
        if (parts.length === 2 && parts[1].length === 2) {
          priceStr = parts[0].replace(/\./g, '') + '.' + parts[1];
        } else {
          priceStr = priceStr.replace(',', '.');
        }
      } else if (lastDot > lastComma) {
        // Ponto é decimal (formato americano: 10.50)
        priceStr = priceStr.replace(/\./g, '');
        if (match[0].includes(',')) {
          // Se também tem vírgula, ela é separadora de milhares
          priceStr = priceStr;
        }
      } else {
        priceStr = priceStr.replace(/[.,]/g, '');
      }

      const price = parseFloat(priceStr);
      if (!isNaN(price) && price >= 0 && price < 1000000) { // Limite razoável R$ 10.000
        return Math.round(price * 100); // Retorna em centavos
      }
    }
  }

  // Último recurso: procurar qualquer número com 2 casas decimais
  // Procura por preços sem R$ - formato XXXX,XX ou XXXX.XX
  const fallbackPatterns = [
    /\b(\d{1,3}(?:\.\d{3})?,\d{2})\b/,  // Formato brasileiro: 10,50 ou 1.234,56
    /\b(\d{1,3}(?:,\d{3})?\.\d{2})\b/,  // Formato americano: 10.50 ou 1,234.50
  ];

  for (const pattern of fallbackPatterns) {
    const match = normalizedText.match(pattern);
    if (match) {
      let priceStr = match[1];

      // Detectar se é formato brasileiro (vírgula como decimal)
      if (priceStr.includes(',') && priceStr.lastIndexOf(',') > priceStr.lastIndexOf('.')) {
        priceStr = priceStr.replace(/\./g, '').replace(',', '.');
      } else if (priceStr.includes('.')) {
        priceStr = priceStr.replace(/,/g, '');
      } else {
        priceStr = priceStr.replace(',', '.');
      }

      const price = parseFloat(priceStr);
      if (!isNaN(price) && price > 0) {
        return Math.round(price * 100);
      }
    }
  }

  return null;
}

// Função para extrair nome do produto do texto
export function extractProductName(text: string): string | null {
  // Normalizar texto
  const normalizedText = text.trim();

  // Remover quebras de linha e dividir em linhas
  const lines = normalizedText.split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0)
    .filter(l => l.length <= 100); // Ignorar linhas muito longas (provavelmente não são nomes)

  // Palavras que NÃO devem estar no nome do produto
  const excludePatterns = [
    /R\$/i,           // Símbolo de real
    /real/i,         // "real" ou "reais"
    /kg/i,           // Quilograma
    /g/i,            // Grama
    /l\/l/i,         // Litro/litro
    /ml/i,           // Mililitro
    /^un(\.?$|idade)?$/i, // "un", "un.", "unidade"
    /unid/i,         // "unid"
    /^\d+$/,         // Apenas números
    /^\s*\d+\s*$/,   // Apenas números com espaços
  ];

  // Procura por linhas que parecem nomes de produtos
  for (const line of lines) {
    // Ignorar linhas com preços
    if (excludePatterns.some(p => p.test(line))) continue;

    // Ignorar linhas que são apenas números
    if (/^\s*\d+(?:[.,]\d{2})?\s*$/.test(line)) continue;

    // Linha válida de nome
    if (line.length >= 2 && line.length <= 60) {
      // Verificar se não é um preço sem símbolo
      if (!/^\d+(?:[.,]\d{2})?$/.test(line)) {
        // Limpar caracteres excessivos
        const cleanName = line
          .replace(/[^\w\s\-áéíóúãõçâêîôûñàèìòùÿäëïöü]/g, '')
          .replace(/\s+/g, ' ')
          .trim();

        if (cleanName.length >= 2) {
          return cleanName;
        }
      }
    }
  }

  // Estratégia alternativa: extrair texto entre preço e unidade
  // Se o texto principal contém preço no início ou fim, ajudar a encontrar o nome
  const firstLine = lines[0] || '';

  // Se a primeira linha tem preço, tentar pegar o restante
  const priceMatch = firstLine.match(/^(R\$\s*[0-9.,]+|\d+(?:[.,]\d{2})?\s*(?:real|R\$|\$)?)/i);
  if (priceMatch) {
    const afterPrice = firstLine.substring(priceMatch[0].length).trim();
    if (afterPrice && afterPrice.length >= 2) {
      return afterPrice;
    }
  }

  // Usar o texto completo se temos certeza que não é apenas preço/unidade
  if (normalizedText.length > 5 && !excludePatterns.some(p => p.test(normalizedText))) {
    const cleaned = normalizedText.substring(0, 100);
    return cleaned;
  }

  return null;
}

// Função para extrair unidade do produto
export function extractUnit(text: string): string | null {
  // Buscar unidades em linhas separadas ou isoladas
  // Procurar por unidades precedidas por número ou em sua própria linha
  const lines = text.split('\n').map(l => l.trim().toLowerCase());

  // Função auxiliar para detectar unidade em uma linha
  const detectUnitInLine = (line: string): string | null => {
    // Verificar se a linha termina com unidade após número
    const unitAfterNumber = line.match(/\d\s*(ml|kg|l|g|un)$/);
    if (unitAfterNumber) return unitAfterNumber[1];

    // Verificar se a linha contém unidade isolada (não parte de outra palavra)
    // Usar regex que exige que a unidade não seja parte de uma palavra maior
    const standaloneUnits = [
      { pattern: /^\s*ml\s*$/, unit: 'ml' },
      { pattern: /^\s*kg\s*$/, unit: 'kg' },
      { pattern: /^\s*l\s*$/, unit: 'l' },
      { pattern: /^\s*g\s*$/, unit: 'g' },
      { pattern: /^\s*un\b\s*$/, unit: 'un' },
      { pattern: /^\s*pacote\b\s*$/, unit: 'pacote' },
      { pattern: /^\s*embalagem\b\s*$/, unit: 'embalagem' },
      { pattern: /^\s*frasco\b\s*$/, unit: 'frasco' },
    ];

    for (const { pattern, unit } of standaloneUnits) {
      if (pattern.test(line)) return unit;
    }

    return null;
  };

  // Procurar em todas as linhas
  for (const line of lines) {
    const unit = detectUnitInLine(line);
    if (unit) return unit;
  }

  // Último recurso: verificar se há alguma unidade mencionada
  // Buscar por unidade após um número
  const globalPatterns = [
    /\d\s*ml\b/,
    /\d\s*kg\b/,
    /\d\s*l\b/,
    /\d\s*g\b/,
    /\d\s*un\b/,
  ];

  for (const pattern of globalPatterns) {
    const match = text.toLowerCase().match(pattern);
    if (match) {
      // Extrair a unidade do match
      const unitMatch = match[0].match(/(ml|kg|l|g|un)$/);
      if (unitMatch) return unitMatch[1];
    }
  }

  return 'un';
}

// Função para extrair marca do texto
export function extractBrand(text: string): string | null {
  const commonBrands = [
    'nestlé', 'pepsi', 'cocacolá', 'pepsi', 'guaraná', 'arctica',
    'itambe', 'parazão', 'carrefour', 'extra', 'pão de queijo',
    'bom tempo', 'tio joão', 'mato grosso', 'lagunitas'
  ];

  const lowerText = text.toLowerCase();

  for (const brand of commonBrands) {
    if (lowerText.includes(brand)) {
      return brand.charAt(0).toUpperCase() + brand.slice(1);
    }
  }

  return null;
}

/**
 * Processa imagem e extrai dados da etiqueta
 */
export async function processImage(
  file: File,
  onProgress?: (result: { progress: number; status: string }) => void
): Promise<LabelData> {
  try {
    // Conversão para base64
    const imageData = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(reader.result as string);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    // Processamento OCR
    const { data: ocrResult } = await Tesseract.recognize(
      imageData,
      'por', // idioma português
      onProgress ? {
        logger: (info: Tesseract.LoggerMessage) => {
          onProgress({ progress: info.progress, status: info.status });
        }
      } : undefined
    );

    const rawText = ocrResult.text.trim();

    // Extrair dados
    const price = extractPrice(rawText);
    const productName = extractProductName(rawText);
    const unit = extractUnit(rawText);
    const brand = extractBrand(rawText);

    // Calcular confiança baseada na qualidade do OCR
    const confidence = ocrResult.confidence;

    if (!productName) {
      throw new Error('Não foi possível extrair o nome do produto. Tente refazer a foto com melhor iluminação.');
    }

    // Se não encontrar preço, usa 0 (precisa ser ajustado manualmente)
    const finalPrice = price ?? 0;

    return {
      rawText,
      productName,
      brand: brand ?? undefined,
      price: finalPrice,
      unit: unit ?? 'un',
      confidence
    };
  } catch (error) {
    console.error('Erro no processamento OCR:', error);
    throw error;
  }
}

/**
 * Interface para o serviço de câmera
 */
export interface CameraService {
  // Verifica se a câmera está disponível
  isAvailable(): Promise<boolean>;

  // Solicita permissão para usar a câmera
  requestPermission(): Promise<boolean>;

  // Captura foto
  capture(): Promise<File>;

  // Processa imagem de um arquivo
  processFile(file: File): Promise<LabelData>;
}

/**
 * Cria o serviço de câmera
 */
export function createCameraService(): CameraService {
  let stream: MediaStream | null = null;
  let videoElement: HTMLVideoElement | null = null;

  return {
    async isAvailable() {
      return 'mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices;
    },

    async requestPermission() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        stream.getTracks().forEach(track => track.stop());
        return true;
      } catch {
        return false;
      }
    },

    async capture(): Promise<File> {
      if (!stream) {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      }

      return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.srcObject = stream;
        video.play();

        video.onloadedmetadata = () => {
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');

          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((blob) => {
              if (blob) {
                const file = new File([blob], 'label.jpg', { type: 'image/jpeg', lastModified: Date.now() });
                resolve(file);
              } else {
                reject(new Error('Falha ao capturar imagem'));
              }
            }, 'image/jpeg', 0.85);
          } else {
            reject(new Error('Canvas não suportado'));
          }
        };

        video.onerror = () => {
          reject(new Error('Erro ao acessar a câmera'));
        };
      });
    },

    async processFile(file: File): Promise<LabelData> {
      return await processImage(file);
    }
  };
}

export default { processImage, createCameraService };
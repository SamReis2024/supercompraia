/**
 * Serviço de OCR usando Tesseract.js
 */

import Tesseract from 'tesseract.js';
import { OCRResult, LabelData } from '../types';

// Função para extrair preço do texto
function extractPrice(text: string): number | null {
  // Padrões comuns de preço no Brasil
  const pricePatterns = [
    /R\$\s*(\d+(?:[.,]\d{2})?)/, // R$ 10,50
    /(\d+(?:[.,]\d{2}))\s*(?:real|Real|R\$)/i,
    /(\d+)\s*reais?\s*(\d{2})?/,
    /\$\((\d+(?:[.,]\d{2})?)/, // $10.50
  ];

  for (const pattern of pricePatterns) {
    const match = text.match(pattern);
    if (match) {
      let priceStr = match[1];
      // Substitui vírgula por ponto para conversão
      priceStr = priceStr.replace(',', '.');
      const price = parseFloat(priceStr);
      if (!isNaN(price) && price >= 0) {
        return Math.round(price * 100); // Retorna em centavos
      }
    }
  }

  return null;
}

// Função para extrair nome do produto do texto
function extractProductName(text: string): string | null {
  // Remove linhas que provavelmente não são nomes (preços, unidades)
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2);

  // Procura por linhas que parecem nomes de produtos
  for (const line of lines) {
    // Ignora linhas que são preços
    if (/\d+[\.,]?\d*\s*(real|R\$|\$)/i.test(line)) continue;
    // Ignora linhas com "unidade", "kg", "g", "l", "ml"
    if (/^(unidade|kg|g|l|ml)$/i.test(line)) continue;

    // Se a linha tiver mais de 3 caracteres e não parecer ser um preço, é um nome possível
    if (line.length >= 3 && !/^\d+$/.test(line)) {
      return line;
    }
  }

  return null;
}

// Função para extrair unidade do produto
function extractUnit(text: string): string | null {
  const units = ['kg', 'g', 'l', 'ml', 'un', 'pacote', 'embalagem', 'frasco'];

  for (const unit of units) {
    if (text.toLowerCase().includes(unit)) {
      return unit;
    }
  }

  return 'un';
}

// Função para extrair marca do texto
function extractBrand(text: string): string | null {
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
        logger: onProgress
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
      throw new Error('Não foi possível extrair o nome do produto. Tente refazer a foto.');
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
/**
 * Serviço de OCR usando Tesseract.js
 */

import Tesseract from 'tesseract.js';
import { OCRResult, LabelData, DetectedPrices, RetailPrice, WholesalePrice } from '../types';

// Função para extrair preço do texto
export function extractPrice(text: string): number | null {
  // Normalizar texto: remover quebras de linha extras e espaços
  const normalizedText = text.replace(/\s+/g, ' ').trim();

  // Padrões comuns de preço no Brasil (mais abrangentes)
  const pricePatterns = [
    // Formato: R$ 10,50 ou R$10,50 (com vírgula como decimal) - padrão brasileiro principal
    /R\$\s*(\d{1,3}(?:\.\d{3})?,\d{2})\b/,
    // Formato: R$ 10.50 (com ponto como decimal - erro comum do OCR)
    /R\$\s*(\d{1,3}(?:\.\d{3})?\.\d{2})\b/,
    // Formato: 10,50 R$ ou 10.50 R$ (sem espaço) - valor antes do R$
    /(\d+(?:[.,]\d{2}))\s*R\$/i,
    // Formato: 10 reais, 10 reais (português)
    /(\d+(?:[.,]\d{2})?)\s*reais?/i,
    // Formato: $10.50 (dólar americano)
    /\$\s*(\d+(?:[.,]\d{2})?)/,
    // Formato: 10.50 (apenas número com decimal - último recurso)
    /(?!^[^\d]*\d*$)(?:^|\s)((\d+)\.(\d{2}))(?!\d)/,
    // Formato: 10,50 apenas (sem símbolo - Brazilian decimal)
    /(?<![\d,])(\d{1,3}(?:\.\d{3})?,\d{2})(?![\d,])/,
    // Formato: número com unidade (ex: 1,8 g = 1,80 grama)
    /(\d+(?:[.,]\d{1})?)\s*(?:g|kg|l|ml)\b/i,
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
        // Ponto é decimal (formato americano: 10.50 ou erro OCR: R$ 12.49)
        // Se tem R$ junto, tratar como reais com decimal
        if (match[0].includes('R$')) {
          // R$ 12.49 - ponto está como decimal
          priceStr = priceStr;
        } else if (lastDot >= priceStr.length - 3 && (priceStr.length - lastDot) === 3) {
          // Só tem duas casas depois do ponto: 12.49
          priceStr = priceStr;
        } else {
          // Pode ser separador de milhares, remover pontos
          priceStr = priceStr.replace(/\./g, '');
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
    // Formato brasileiro: 10,50 ou 1.234,56
    /(\d{1,3}(?:\.\d{3})?,\d{2})(?!\s*[\d,])/g,
    // Formato americano: 10.50 ou 1,234.50 (mas também erro OCR: 12.49 com R$)
    /(\d{1,3}(?:,\d{3})?\.\d{2})(?!\s*[\d,.])/,
    // Formato: número quebrado - capturar qualquer número com ponto/vírgula
    /(?:R\$\s*)?(\d{1,3}(?:[.,]\d{2}))/i,
  ];

  for (const pattern of fallbackPatterns) {
    const match = normalizedText.match(pattern);
    if (match) {
      let priceStr = match[1];

      // Detectar se é formato brasileiro (vírgula como decimal)
      if (priceStr.includes(',') && priceStr.lastIndexOf(',') > priceStr.lastIndexOf('.')) {
        priceStr = priceStr.replace(/\./g, '').replace(',', '.');
      } else if (priceStr.includes('.')) {
        // Ponto como decimal - é o erro comum do OCR que converte vírgula para ponto
        // Exemplo: R$ 12.49 (deve ser 12.49 reais = 1249 centavos)
        priceStr = priceStr.replace(/,/g, '');
      } else {
        priceStr = priceStr.replace(',', '.');
      }

      const price = parseFloat(priceStr);
      if (!isNaN(price) && price > 0 && price < 1000000) {
        return Math.round(price * 100);
      }
    }
  }

  // Último recurso para textos muito curtos ou com OCR ruim
  // Procurar qualquer número que pareça um preço (1-5 dígitos seguido opcionalmente de vírgula/ponto e 2 dígitos)
  const desperatePatterns = [
    // Capturar números como "1,8" ou "1.8" seguidos de unidade
    /(\d+[.,]?\d?)\s*[gklml]/i,
    // Número qualquer com vírgula e 2 dígitos
    /(\d{1,3}[.,]\d{2})/,
  ];

  for (const pattern of desperatePatterns) {
    const match = normalizedText.match(pattern);
    if (match) {
      let priceStr = match[1];
      priceStr = priceStr.replace(',', '.');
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
    /^\s*kg\s*$/,    // Apenas "kg" como linha única (unidade isolada)
    /^\s*g\s*$/,     // Apenas "g" como linha única (unidade isolada)
    /^\s*l\s*$/,     // Apenas "l" como linha única (unidade isolada)
    /^\s*ml\s*$/,    // Apenas "ml" como linha única (unidade isolada)
    /l\/l/i,         // Litro/litro
    /^\s*un\b\s*$/i, // "un", "unidade" como linha única - unidade
    /unidades?/i,    // "unidade(s)" como linha única
    /unid/i,         // "unid"
    /^\d+$/,         // Apenas números
    /^\s*\d+\s*$/,   // Apenas números com espaços
    /^confirmar$/i,  // Botão "Confirmar"
    /^nome do produto$/i, // Título da tela
    /^marca$/i,      // Título da tela
    /^preço$/i,      // Título da tela
    /^unidade$/i,    // Título da tela
    /^categoria$/i,  // Título da tela
    /^cancelar$/i,   // Botão
  ];

  // Nomes de produtos comuns que podem aparecer em etiquetas
  const commonProductNames = [
    'açúcar', 'arroz', 'feijão', 'macarrão', 'óleo', 'leite', 'café', 'chá',
    'banana', 'maçã', 'laranja', 'morango', 'batata', 'cebola', 'alho',
    'carne', 'frango', 'porco', 'peixe', 'omeletes',
    'água', 'refrigerante', 'suco', 'energético', 'cerveja',
    'pão', 'queijo', 'presunto', 'maionese', 'molho',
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
      if (!/^\d+(?:[.,]\d{2})?\s*(?:R?\$|real)?$/i.test(line)) {
        // Limpar caracteres excessivos
        let cleanName = line
          .replace(/[^\w\s\-áéíóúãõçâêîôûñàèìòùÿäëïöü]/g, '')
          .replace(/\s+/g, ' ')
          .trim();

        // Remover prefixos/sufixos comuns de UI que não são produtos
        cleanName = cleanName
          .replace(/^(MEO\s+|WhatsApp\s+Image\s+.*?\s+)/i, '')
          .replace(/(_confirmar|confirmar|_produto|produto|nome.*marca.*preço.*unidade.*categoria.*cancelar)$/i, '')
          .replace(/\[\d{2}:\d{2}\].*$/i, '') // Remover timestamps
          .trim();

        if (cleanName.length >= 2 && cleanName.length <= 60) {
          return cleanName;
        }
      }
    }
  }

  // Estratégia: procurar palavras-chave de nomes de produtos no texto
  // Usar includes em vez de regex para maior confiabilidade com acentos
  const textLower = normalizedText.toLowerCase();

  // Mapa de palavras que podem ser corrompidas pelo OCR
  const fuzzyProductMap: Record<string, string[]> = {
    'arroz': ['arroz', 'as', 'ax', 'arz'],
    'açúcar': ['açúcar', 'acucar', 'acucar', 'asucar'],
    'feijão': ['feijão', 'feijao', 'fejo', 'fejao'],
    'macarrão': ['macarrão', 'macarrão', 'macarao', 'macarao'],
    'óleo': ['óleo', 'oleo', 'ole'],
    'leite': ['leite', 'leit', 'leit'],
    'café': ['café', 'cafe', 'caf'],
    'chá': ['chá', 'cha'],
    'banana': ['banana', 'banan', 'banan'],
    'maçã': ['maçã', 'maca', 'maca'],
    'laranja': ['laranja', 'laran j', 'laranj'],
    'batata': ['batata', 'batat', 'batat'],
    'cebola': ['cebola', 'cebol', 'cebol'],
    'alho': ['alho', 'alh', 'alh'],
    'água': ['água', 'agua', 'agu'],
    'pão': ['pão', 'pao', 'pa'],
    'queijo': ['queijo', 'queijo', 'queij'],
  };

  for (const [productName, variants] of Object.entries(fuzzyProductMap)) {
    // Procurar com variações fuzzy
    for (const variant of variants) {
      if (textLower.includes(variant) ||
          (variants.length > 0 && variants.some(v => textLower.includes(v)))) {
        return productName.trim();
      }
    }

    // Também verificar o nome original
    const cleanProductName = productName.normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (textLower.includes(productName) || textLower.includes(cleanProductName)) {
      return productName.trim();
    }
  }

  // Também tentar extrair da linha que contém um número seguido de letras
  // Ex: "As1,8G LAO" -> pode ser "Arroz 1,8g"
  const corruptedTextPatterns = [
    { pattern: /as\d/i, product: 'arroz' },
    { pattern: /aç?\s*\d/i, product: 'açúcar' },
    { pattern: /fej/i, product: 'feijão' },
    { pattern: /mac/i, product: 'macarrão' },
    { pattern: /ole/i, product: 'óleo' },
    { pattern: /leit/i, product: 'leite' },
    { pattern: /cafe/i, product: 'café' },
    { pattern: /cha\b/i, product: 'chá' },
    { pattern: /banan/i, product: 'banana' },
    { pattern: /maca/i, product: 'maçã' },
    { pattern: /laranj/i, product: 'laranja' },
    { pattern: /batat/i, product: 'batata' },
    { pattern: /cebol/i, product: 'cebola' },
    { pattern: /lah/i, product: 'alho' },
    { pattern: /agu/i, product: 'água' },
    { pattern: /pao/i, product: 'pão' },
    { pattern: /queij/i, product: 'queijo' },
  ];

  for (const { pattern, product } of corruptedTextPatterns) {
    if (pattern.test(textLower)) {
      return product;
    }
  }

  return null;
}

/**
 * Calcula o valor numérico de um preço (em centavos)
 * Suporta formato brasileiro (10,50) e formato com ponto (10.50 - pode ser erro OCR)
 */
function parsePriceToCents(priceStr: string): number | null {
  // Limpar caracteres, manter apenas dígitos, vírgula e ponto
  const cleanPrice = priceStr.replace(/[^\d,.]/g, '');

  if (!cleanPrice) return null;

  const lastComma = cleanPrice.lastIndexOf(',');
  const lastDot = cleanPrice.lastIndexOf('.');

  // Casos especiais: apenas um número puro
  if (lastComma === -1 && lastDot === -1) {
    const val = parseFloat(cleanPrice);
    if (!isNaN(val) && val > 0) return Math.round(val * 100);
  }

  // Formato com vírgula como decimal (formato brasileiro: 10,50)
  if (lastComma > lastDot) {
    const parts = cleanPrice.split(',');
    if (parts.length === 2 && parts[1].length === 2) {
      // Ex: "10,50" -> "10.50"
      const reais = parts[0].replace(/\./g, ''); // Remove pontos de milhar
      const centavos = parts[1];
      const priceValue = parseFloat(`${reais}.${centavos}`);
      if (!isNaN(priceValue) && priceValue > 0) return Math.round(priceValue * 100);
    }
    // Formato com vírgula não padrão, tratar como reais com vírgula
    const priceValue = parseFloat(cleanPrice.replace(',', '.'));
    if (!isNaN(priceValue) && priceValue > 0) return Math.round(priceValue * 100);
    return null;
  }

  // Formato com ponto - pode ser:
  // 1. Decimal americano (erro OCR que converte vírgula para ponto): 10.50
  // 2. Separador de milhar brasileiro: 1.234,56 (mas isso seria detectado acima)
  if (lastDot >= 0) {
    const priceStrNoComma = cleanPrice.replace(/,/g, '');

    // Verificar se o ponto está como decimal (dois dígitos após o ponto)
    const dotIndex = priceStrNoComma.lastIndexOf('.');
    const afterDot = priceStrNoComma.length - dotIndex - 1;

    if (afterDot === 2 && dotIndex > 0) {
      // Ex: "12.49" -> ponto é decimal
      const priceValue = parseFloat(priceStrNoComma);
      if (!isNaN(priceValue) && priceValue > 0) return Math.round(priceValue * 100);
    } else {
      // Ex: "1.249" -> ponto é separador de milhar, remover
      const priceValue = parseFloat(priceStrNoComma.replace(/\./g, ''));
      if (!isNaN(priceValue) && priceValue > 0) return Math.round(priceValue * 100);
    }
  }

  return null;
}

/**
 * Detecta preços de varejo e atacado em uma etiqueta
 * @param text - Texto do OCR
 * @returns Object com preços detectados
 */
export function detectMultiplePrices(text: string): DetectedPrices {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

  // Estratégia: detectar dois preços principais
  // 1. Procurar por pares de preços em contexto de varejo/atacado
  // 2. Se não houver contexto claro, comparar preços encontrados

  // Primeiro, procurar por linha que contenha preços separados por espaço
  // (formato típico de etiquetas: ": 112,49 9,99")
  // Aceita ambos formatos: com vírgula (BR) ou ponto (erro OCR) como decimal
  const pricePairRegex = /(\d{1,3}(?:\.\d{3})?[,.]\d{2})\s+(\d{1,3}(?:\.\d{3})?[,.]\d{2})/;
  const pricePairMatch = text.match(pricePairRegex);
  if (pricePairMatch) {
    // Temos dois preços em uma mesma linha - é o formato de etiqueta com varejo/atacado
    // No Brasil, as etiquetas geralmente mostram:
    // - Preço VAREJO (unidade única ou menor quantidade, mais caro por unidade)
    // - Preço ATACADO (quantidade maior, mais barato por unidade)
    // Ex: "12,49 9,99 6un" -> Varejo R$12,49, Atacado R$9,99 por 6 unidades
    const price1Str = pricePairMatch[1];
    const price2Str = pricePairMatch[2];

    const price1 = parsePriceToCents(price1Str);
    const price2 = parsePriceToCents(price2Str);

    if (price1 !== null && price2 !== null) {
      // Detectar quantidade mínima para o atacado
      let qty = 1;
      let unit = 'un';

      // Procurar por padrões como "FD6", "6UN", "6 un", "6X", "5kg", etc.
      const textLower = text.toLowerCase();

      // 1. Procurar por "FD6" (FARDO 6 unidades) - padrão comum em etiquetas de supermercado
      const fdMatch = textLower.match(/fd\s*(\d{1,3})/i);
      if (fdMatch) {
        qty = parseInt(fdMatch[1], 10);
        unit = 'un';
      } else {
        // 2. Procurar por número + unidade em linhas separadas
        // Procurar especificamente por padrões como "6UN", "6 un", "FD6", etc.
        const unitQtyPattern = /(\d{1,3})\s*(un|kg|g|l|ml)\b/i;
        // Procurar linhas com apenas número + unidade (sem R$)
        for (const line of lines) {
          const match = line.match(unitQtyPattern);
          if (match) {
            const num = parseInt(match[1], 10);
            // Só considerar se o número for > 1 E a unidade não estiver em um preço
            if (num > 1 && !line.includes('R$')) {
              qty = num;
              const foundUnit = match[2]?.toLowerCase();
              if (foundUnit && foundUnit !== 'unidade') {
                unit = foundUnit;
              }
              break;
            }
          }
        }

        // 3. Procurar por "X kg" ou "X un" em linhas curtas
        if (qty === 1) {
          for (const line of lines) {
            // Linhas curtas com quantidade + unidade
            if (line.length <= 10 && !line.includes('R$')) {
              const shortQtyPattern = /(\d{1,3})\s*(un|kg|g|l|ml)/i;
              const match = line.match(shortQtyPattern);
              if (match) {
                const num = parseInt(match[1], 10);
                if (num > 1) {
                  qty = num;
                  const foundUnit = match[2]?.toLowerCase();
                  if (foundUnit) {
                    unit = foundUnit;
                  }
                  break;
                }
              }
            }
          }
        }
      }

      // Determinar qual é o varejo e qual é o atacado
      // Na etiqueta brasileira de supermercado:
      // - O PRIMEIRO preço (price1, à esquerda) é o VAREJA (preço unidade única)
      // - O SEGUNDO preço (price2, à direita) é o ATACADO (preço por quantidade maior)
      // Ex: "12,49 9,99 6un" -> Varejo R$12,49, Atacado R$9,99
      let retailPrice = price1;
      let wholesalePrice = price2;
      let retailLabel = price1Str;
      let wholesaleLabel = price2Str;

      const result: DetectedPrices = {
        retail: {
          type: 'retail',
          price: retailPrice,
          label: retailLabel
        },
        primaryPrice: retailPrice
      };

      // Incluir atacado se houver quantidade maior que 1
      if (qty > 1) {
        result.wholesale = {
          type: 'wholesale',
          price: wholesalePrice,
          quantity: qty,
          unit: unit,
          label: wholesaleLabel
        };
      }

      return result;
    }
  }

  // Alternativa: procurar todos os preços e identificar os dois principais
  // Incluir padrões com vírgula (formato BR) e ponto (formato que OCR erra)
  const prices: Array<{ label: string; price: number; lineIndex: number }> = [];

  // Padrões de preço - considerar vírgula como decimal BR, mas também ponto como erro OCR
  // Formato com vírgula: 12,49 (BR)
  const pricePatterns = [
    /(?:^|\s)(\d{1,3}(?:\.\d{3})?,\d{2})(?![\d,])/gi,
    // Formato com ponto: 12.49 (pode ser erro OCR que converte vírgula para ponto)
    // Regex simples que captura números como 12.49, 9.99, 123.45, etc.
    /(\d{1,3}\.\d{2})(?![\d,])/gi,
  ];

  for (const priceRegex of pricePatterns) {
    let match;
    const textForMatch = text;
    while ((match = priceRegex.exec(textForMatch)) !== null) {
      const priceStr = match[1];
      const priceInCents = parsePriceToCents(priceStr);

      if (priceInCents !== null && priceInCents > 0) {
        const lineIndex = text.substring(0, match.index).split('\n').length - 1;
        // Evitar duplicatas
        if (!prices.some(p => p.price === priceInCents && p.lineIndex === lineIndex)) {
          prices.push({
            label: priceStr,
            price: priceInCents,
            lineIndex
          });
        }
      }
    }
  }

  // Remover preços muito próximos (provavelmente são valores calculados como subtotal)
  // Manter apenas os dois preços mais distintos
  const uniquePrices = prices.filter((p, i) => {
    // Manter se não temos preços anteriormente adicionados
    if (i === 0) return true;
    // Manter se a diferença é significativa (>10% do maior preço encontrado)
    const maxSoFar = Math.max(...prices.slice(0, i).map(p => p.price));
    return Math.abs(p.price - maxSoFar) > maxSoFar * 0.1;
  });

  // Se temos apenas um preço, retorna como varejo
  if (uniquePrices.length === 1) {
    return {
      retail: {
        type: 'retail',
        price: uniquePrices[0].price,
        label: uniquePrices[0].label
      },
      primaryPrice: uniquePrices[0].price
    };
  }

  // Se temos dois preços, determinar varejo/atacado
  if (uniquePrices.length >= 2) {
    // O preço MAIS ALTOS é o varejo
    // O preço MAIS BAIXO é o atacado
    const sorted = uniquePrices.sort((a, b) => b.price - a.price);
    const higherPrice = sorted[0];
    const lowerPrice = sorted[1];

    // Procurar quantidade mínima - procurar especificamente na linha do preço mais baixo (atacado)
    // e também nas linhas adjacentes, procurando por padrões como "6UN", "6 un", "FD6", "12un", "5kg"
    let qty = 1;
    let unit = 'un';

    // Procurar quantidade especificamente nas linhas próximas ao preço atacado, não em todas as linhas
    const lowerPriceLine = lines[lowerPrice.lineIndex];

    // 1. Procurar por "FD6", "FARDO 6", etc. - padrão comum em etiquetas de supermercado
    const textLower = text.toLowerCase();
    const fdMatch = textLower.match(/fd\s*(\d{1,3})/i);
    if (fdMatch) {
      qty = parseInt(fdMatch[1], 10);
      unit = 'un';
    } else {
      // 2. Procurar por "6UN", "6 un", "12 un" - padrão "número + un"
      const unQtyPattern = /(\d{1,3})\s*un\b/i;
      const unMatch = lowerPriceLine?.match(unQtyPattern);
      if (unMatch) {
        const num = parseInt(unMatch[1], 10);
        if (num > 1) {
          qty = num;
          unit = 'un';
        }
      }

      // 3. Procurar por "5kg", "1kg", etc. - padrão "número + kg/g/l/ml"
      if (qty === 1) {
        const unitQtyPattern = /(\d{1,3})\s*(kg|g|l|ml)/i;
        const lowerLineForQty = lowerPriceLine || '';

        // Primeiro na linha do preço atacado
        const unitMatch = lowerLineForQty.match(unitQtyPattern);
        if (unitMatch) {
          const num = parseInt(unitMatch[1], 10);
          if (num > 1) {
            qty = num;
            const foundUnit = unitMatch[2]?.toLowerCase();
            if (foundUnit) {
              unit = foundUnit;
            }
          }
        }

        // Se não encontrou, procurar em linhas adjacentes
        if (qty === 1) {
          for (const offset of [-1, 1]) {
            const adjLineIndex = lowerPrice.lineIndex + offset;
            if (adjLineIndex >= 0 && adjLineIndex < lines.length) {
              const adjLine = lines[adjLineIndex];
              const adjMatch = adjLine.match(unitQtyPattern);
              if (adjMatch) {
                const num = parseInt(adjMatch[1], 10);
                if (num > 1) {
                  qty = num;
                  const foundUnit = adjMatch[2]?.toLowerCase();
                  if (foundUnit) {
                    unit = foundUnit;
                  }
                  break;
                }
              }
            }
          }
        }
      }

      // 4. Procurar por "X kg" ou "X un" em linhas curtas próximas
      if (qty === 1) {
        for (const offset of [-1, 0, 1]) {
          const adjLineIndex = lowerPrice.lineIndex + offset;
          if (adjLineIndex >= 0 && adjLineIndex < lines.length) {
            const adjLine = lines[adjLineIndex];
            // Linhas curtas com quantidade + unidade
            if (adjLine.length <= 10 && !adjLine.toLowerCase().includes('r$')) {
              const shortQtyPattern = /(\d{1,3})\s*(un|kg|g|l|ml)/i;
              const shortMatch = adjLine.match(shortQtyPattern);
              if (shortMatch) {
                const num = parseInt(shortMatch[1], 10);
                if (num > 1) {
                  qty = num;
                  const foundUnit = shortMatch[2]?.toLowerCase();
                  if (foundUnit) {
                    unit = foundUnit;
                  }
                  break;
                }
              }
            }
          }
        }
      }

      // 5. Busca global de quantidade no texto (quando preços estão em linha única)
      // Padrões: "6 un", "6UN", "6 unds", "6 unidades", "6 un.", "FD6", "12un", "5kg"
      if (qty === 1) {
        const globalQtyPatterns = [
          /(\d{1,3})\s*unds?/i,      // 6 unds, 6 unidades
          /compra mínima\s+(\d{1,3})/i, // "compra mínima 6"
          /mínimo\s+(\d{1,3})/i,      // "mínimo 6"
          /(\d{1,3})\s*x\s*(un|kg|g|l|ml)/i, // 6x10kg
        ];

        for (const pattern of globalQtyPatterns) {
          const globalMatch = text.match(pattern);
          if (globalMatch) {
            const num = parseInt(globalMatch[1], 10);
            if (num > 1) {
              qty = num;
              // Extrair unidade se disponível
              const unitMatch = globalMatch[2]?.toLowerCase();
              if (unitMatch) {
                unit = unitMatch;
              }
              break;
            }
          }
        }
      }

      // Verificar se a diferença justifica considerar atacado (> 5%)
      const isAtacado = lowerPrice.price < higherPrice.price * 0.95 && qty > 1;

    const result: DetectedPrices = {
      retail: {
        type: 'retail',
        price: higherPrice.price,
        label: higherPrice.label
      },
      primaryPrice: higherPrice.price
    };

    if (isAtacado) {
      result.wholesale = {
        type: 'wholesale',
        price: lowerPrice.price,
        quantity: qty,
        unit: unit,
        label: lowerPrice.label
      };
    }

    return result;
    }
  }

  // Caso padrão: nenhum preço encontrado
  return {
    primaryPrice: 0
  };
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
    'nestlé', 'pepsi', 'cocacolá', 'guaraná', 'arctica',
    'itambe', 'parazão', 'carrefour', 'extra', 'pão de queijo',
    'bom tempo', 'tio joão', 'mato grosso', 'lagunitas',
    // Marca Camil - famosa marca de arroz brasileira
    'camil', 'ciam', 'cam', 'cmi'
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

    // Detectar preços múltiplos (varejo e atacado)
    const detectedPrices = detectMultiplePrices(rawText);

    // Calcular confiança baseada na qualidade do OCR
    const confidence = ocrResult.confidence;

    if (!productName) {
      throw new Error('Não foi possível extrair o nome do produto. Tente refazer a foto com melhor iluminação.');
    }

    // Se não encontrar preço, usa 0 (precisa ser ajustado manualmente)
    const finalPrice = detectedPrices.primaryPrice > 0 ? detectedPrices.primaryPrice : (price ?? 0);

    return {
      rawText,
      productName,
      brand: brand ?? undefined,
      price: finalPrice,
      unit: unit ?? 'un',
      confidence,
      detectedPrices: detectedPrices.retail || detectedPrices.wholesale ? detectedPrices : undefined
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

export default { processImage, createCameraService, detectMultiplePrices, extractPrice, extractProductName, extractUnit, extractBrand };
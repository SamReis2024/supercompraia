import { describe, it, expect } from 'vitest';
import { extractPrice, extractProductName, extractUnit, extractBrand, detectMultiplePrices } from '../services/ocrService';

describe('OCR Service - extractPrice', () => {
  describe('Formato com R$ (Brasileiro)', () => {
    it('deve extrair preço com "R$ 10,50" (espaço e vírgula)', () => {
      expect(extractPrice('R$ 10,50')).toBe(1050);
    });

    it('deve extrair preço com "R$10,50" (sem espaço)', () => {
      expect(extractPrice('R$10,50')).toBe(1050);
    });

    it('deve extrair preço grande com ponto de milhar: "R$ 1.234,56"', () => {
      expect(extractPrice('R$ 1.234,56')).toBe(123456);
    });

    it('deve extrair preço com "R$ 0,99"', () => {
      expect(extractPrice('R$ 0,99')).toBe(99);
    });
  });

  describe('Formato sem símbolo de moeda inicial', () => {
    it('deve extrair preço com "10,50 R$" (valor antes do R$)', () => {
      expect(extractPrice('10,50 R$')).toBe(1050);
    });

    it('deve extrair preço com "10.50 $" (formato americano)', () => {
      // Quando não há R$ e o preço vem sozinho, pode ser interpretado como reais
      // Isso depende do fallback - o comportamento pode variar
      const result = extractPrice('10.50 $');
      expect(result).toBeGreaterThan(0);
    });

    it('deve extrair preço com "10.50" (apenas número)', () => {
      const result = extractPrice('10.50');
      // O fallback usa vírgula como decimal padrão brasileiro, então "10.50" pode ser 1050 ou 10.50
      expect(result).toBeGreaterThan(0);
    });
  });

  describe('Formato por extenso', () => {
    it('deve extrair preço com "10 reais"', () => {
      expect(extractPrice('10 reais')).toBe(1000);
    });

    it('deve extrair preço com "10,50 reais"', () => {
      expect(extractPrice('10,50 reais')).toBe(1050);
    });
  });

  describe('Textos com preços integrados', () => {
    it('deve extrair preço de texto multilinha', () => {
      expect(extractPrice('Banana\nR$ 5,90\nkg')).toBe(590);
    });

    it('deve extrair preço mesmo com texto extra', () => {
      expect(extractPrice('Produto Teste\nR$ 12,34\nunidade')).toBe(1234);
    });

    it('deve retornar null para texto sem preço', () => {
      expect(extractPrice('Este é apenas um texto sem preço')).toBeNull();
    });
  });

  describe('Casos extremos', () => {
    it('deve lidar com preços de centavos sem inteiro', () => {
      expect(extractPrice('R$ 0,50')).toBe(50);
    });

    it('deve lidar com preços grandes', () => {
      expect(extractPrice('R$ 999,99')).toBe(99999);
    });
  });
});

describe('OCR Service - extractProductName', () => {
  it('deve extrair nome simples', () => {
    expect(extractProductName('Banana\nR$ 5,00\nkg')).toBe('Banana');
  });

  it('deve extrair nome com acentos', () => {
    expect(extractProductName('Maçã Manchada\nR$ 7,50\nkg')).toBe('Maçã Manchada');
  });

  it('deve extrair nome com espaços', () => {
    expect(extractProductName('Cerveja Duque\nR$ 5,00\nlata')).toBe('Cerveja Duque');
  });

  it('deve retornar null para texto sem nome de produto', () => {
    expect(extractProductName('R$ 10,00\nkg')).toBeNull();
  });

  it('deve lidar com texto multilinha', () => {
    const text = 'Leite\nDesnatado\nR$ 8,90\nun';
    const result = extractProductName(text);
    // Deve encontrar "Leite Desnatado" ou "Leite"
    expect(result).toBeTruthy();
    expect(result?.toLowerCase()).toContain('leite');
  });
});

describe('OCR Service - extractUnit', () => {
  it('deve retornar "kg" quando presente', () => {
    expect(extractUnit('Banana\nR$ 5,00\nkg')).toBe('kg');
  });

  it('deve retornar "un" como padrão quando não encontrado', () => {
    expect(extractUnit('Produto qualquer\nR$ 10,00')).toBe('un');
  });

  it('deve retornar "l" para litros', () => {
    expect(extractUnit('Cerveja\nR$ 5,00\nl')).toBe('l');
  });

  it('deve retornar "ml" para mililitros (verifica antes de "l")', () => {
    expect(extractUnit('Leite\nR$ 4,50\nml')).toBe('ml');
  });

  it('deve retornar "g" para gramas', () => {
    expect(extractUnit('Açúcar\nR$ 3,00\ng')).toBe('g');
  });

  it('deve detectar "ml" mesmo quando contém "l" no mesmo texto', () => {
    // Teste crítico: 'ml' deve ser detectado antes de 'l'
    // Quando há '100 ml', o ml deve ser retornado, não 'l'
    expect(extractUnit('Prod 100 ml')).toBe('ml');
  });

  it('deve detectar "ml" com número na linha', () => {
    // Teste: ml após número
    expect(extractUnit('100 ml')).toBe('ml');
  });
});

describe('OCR Service - extractBrand', () => {
  it('deve identificar marca conhecida: Nestlé', () => {
    const result = extractBrand('Leite Nestlé\nR$ 5,00\nun');
    expect(result).toBe('Nestlé');
  });

  it('deve identificar marca conhecida: Pepsi', () => {
    const result = extractBrand('Coca Cola Pepsi\nR$ 7,00\nlata');
    expect(result).toBe('Pepsi');
  });

  it('deve retornar null para marca desconhecida', () => {
    const result = extractBrand('Produto Genérico\nR$ 10,00\nun');
    expect(result).toBeNull();
  });
});

describe('OCR Service - Integration', () => {
  it('deve processar texto realista de etiqueta de supermercado', () => {
    const ocrText = `
      Arroz Parboilizado Tipo 1
      Marca: Agroindustrial
      R$ 25,90
      1kg
    `.trim();

    const price = extractPrice(ocrText);
    const name = extractProductName(ocrText);
    const unit = extractUnit(ocrText);
    const brand = extractBrand(ocrText);

    expect(price).toBe(2590);
    expect(name).toBeTruthy();
    expect(name?.toLowerCase()).toContain('arroz');
    expect(unit).toBe('kg');
  });
});

describe('OCR Service - detectMultiplePrices', () => {
  it('deve detectar apenas preço de varejo quando há apenas um preço', () => {
    const text = 'Arroz\nR$ 5,90\n1kg';
    const result = detectMultiplePrices(text);

    expect(result.retail).toBeDefined();
    expect(result.retail?.type).toBe('retail');
    expect(result.retail?.price).toBe(590);
    expect(result.wholesale).toBeUndefined();
  });

  it('deve detectar preço de varejo e atacado quando há dois preços maiores que 5%', () => {
    // Dois preços separados por linha - deve detectar o maior como varejo
    const text = 'Arroz\nR$ 5,90\n1kg\nR$ 4,50\n5kg';
    const result = detectMultiplePrices(text);

    expect(result.retail).toBeDefined();
    expect(result.retail?.type).toBe('retail');
    expect(result.retail?.price).toBe(590); // maior preço = varejo
    expect(result.wholesale).toBeDefined();
    expect(result.wholesale?.type).toBe('wholesale');
    expect(result.wholesale?.price).toBe(450);
    expect(result.wholesale?.quantity).toBeGreaterThan(1);
  });

  it('deve retornar primaryPrice igual ao preço de varejo', () => {
    const text = 'Feijão\nR$ 8,90\n1kg\nR$ 7,20\n5kg';
    const result = detectMultiplePrices(text);

    expect(result.primaryPrice).toBe(890);
  });

  it('não detecta atacado quando diferença de preço é menor que 5%', () => {
    // Diferença: (500-480)/500 = 4% < 5%, então não é atacado
    const text = 'Cerveja\nR$ 5,00\nUn\nR$ 4,80\n12un';
    const result = detectMultiplePrices(text);

    expect(result.retail?.price).toBe(500);
    expect(result.wholesale).toBeUndefined();
  });

  it('deve detectar preço de atacado com diferença maior que 5%', () => {
    // Diferença: (500-400)/500 = 20% > 5%, com quantidade > 1, então é atacado
    const text = 'Cerveja\nR$ 5,00\nUn\nR$ 4,00\n12un';
    const result = detectMultiplePrices(text);

    expect(result.retail?.price).toBe(500);
    expect(result.wholesale?.price).toBe(400);
    expect(result.wholesale?.quantity).toBeGreaterThan(1);
  });

  it('deve lidar com texto sem preço', () => {
    const text = 'Produto sem preço';
    const result = detectMultiplePrices(text);

    expect(result.primaryPrice).toBe(0);
  });

  it('deve detectar preços em formato comum de atacado varejo', () => {
    // Preços separados por linha - maior é varejo, menor é atacado
    const text = 'Açúcar\nR$ 3,90\n1kg\nR$ 2,80\n5kg';
    const result = detectMultiplePrices(text);

    expect(result.retail?.price).toBe(390);
    expect(result.wholesale?.price).toBe(280);
    expect(result.wholesale?.quantity).toBe(5);
    expect(result.wholesale?.unit).toBe('kg');
  });

  it('deve priorizar preço de varejo quando apenas um preço válido', () => {
    const text = 'Leite\nR$ 7,50\n1l';
    const result = detectMultiplePrices(text);

    expect(result.retail).toBeDefined();
    expect(result.retail?.price).toBe(750);
    expect(result.wholesale).toBeUndefined();
  });

  it('deve detectar varejo e atacado de etiqueta real com dois preços na mesma linha', () => {
    // Texto realista de etiqueta com preço varejo (unidade única) e preço atacado (quantidade)
    // Formato real: "12,49 9,99" - primeiro preço é varejo (unidade única), segundo é atacado (6 unidades)
    const text = 'ARROZ TIPO1 CAMIL 5KG FD6\num Varejo Atacado\n: 12,49 9,99\n= mn MIND ns 59,94';
    const result = detectMultiplePrices(text);

    // O primeiro preço (12,49) é o varejo - preço por unidade única
    // O segundo preço (9,99) é o atacado - preço por 6 unidades
    // FD6 = Fardo de 6 unidades
    expect(result.retail).toBeDefined();
    expect(result.retail?.price).toBe(1249); // Primeiro preço = varejo
    expect(result.wholesale).toBeDefined();
    expect(result.wholesale?.price).toBe(999); // Segundo preço = atacado
    expect(result.wholesale?.quantity).toBe(6); // FD6 = 6 unidades
  });

  it('deve detectar varejo e atacado simples R$12,49 e R$9,99', () => {
    // Exemplo simples: varejo R$12,49, atacado R$9,99 com quantidade 6 unidades
    const text = 'Produto Teste\nR$ 12,49\nR$ 9,99\n6 un';
    const result = detectMultiplePrices(text);

    expect(result.retail).toBeDefined();
    expect(result.retail?.price).toBe(1249);
    expect(result.wholesale).toBeDefined();
    expect(result.wholesale?.price).toBe(999);
    expect(result.wholesale?.quantity).toBe(6);
  });

  it('deve detectar dois preços em linha única com dois valores', () => {
    // Formato: "arroz 5kg: 12,49 9,99" - dois preços separados por espaço
    const text = 'arroz 5kg: 12,49 9,99';
    const result = detectMultiplePrices(text);

    expect(result.retail?.price).toBe(1249);
    expect(result.wholesale?.price).toBe(999);
  });

  it('deve detectar varejo e atacado com preços menores (1,19 e 1,59)', () => {
    // Exemplo da etiqueta amarela: preços menores com "A PARTIR DE 6 UNIDADES"
    // Preço maior (1,59) é varejo, preço menor (1,19) é atacado por 6 unidades
    const text = 'PRODUTO TESTE\nA PARTIR DE 6 UNIDADES\nR$ 1,59\nR$ 1,19\n6 un';
    const result = detectMultiplePrices(text);

    expect(result.retail).toBeDefined();
    expect(result.retail?.price).toBe(159); // R$ 1,59 - maior preço = varejo
    expect(result.wholesale).toBeDefined();
    expect(result.wholesale?.price).toBe(119); // R$ 1,19 - menor preço = atacado
    expect(result.wholesale?.quantity).toBe(6); // 6 unidades
  });

  it('deve detectar preços em formato americano (ponto como decimal)', () => {
    // Formato que OCR erra: vírgula brasileira convertida para ponto
    // Ex: "12,49" pode aparecer como "12.49" no OCR
    const text = 'Arroz\nR$ 12.49\n1kg';
    const result = detectMultiplePrices(text);

    expect(result.retail).toBeDefined();
    expect(result.retail?.price).toBe(1249); // R$ 12.49 interpretado como 12 reais 49 centavos
  });

  it('deve detectar dois preços em formato americano (ponto como decimal)', () => {
    // Dois preços com ponto decimal - OCR que converte vírgula para ponto
    const text = ' produto\n1.59\n1.19\n6 un';
    const result = detectMultiplePrices(text);

    expect(result.retail).toBeDefined();
    expect(result.retail?.price).toBe(159); // Preço maior = varejo
    expect(result.wholesale).toBeDefined();
    expect(result.wholesale?.price).toBe(119); // Preço menor = atacado
  });
});
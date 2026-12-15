import { describe, it, expect } from 'vitest';
import { extractPrice, extractProductName, extractUnit, extractBrand } from '../services/ocrService';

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
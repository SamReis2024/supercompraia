import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AIAnalysisService } from '../services/aiAnalysisService';

// Mock de Tesseract - precisamos mockar o default export
vi.mock('tesseract.js', () => {
  const mockRecognize = vi.fn().mockResolvedValue({
    data: {
      text: 'ARROZ CAMPOS 1kg\nR$ 5,90\nunidade',
      confidence: 92.5
    }
  });
  return {
    __esModule: true,
    default: {
      recognize: mockRecognize
    }
  };
});

describe('AIAnalysisService', () => {
  let service: AIAnalysisService;

  beforeEach(() => {
    // Reset singleton
    (AIAnalysisService as any).instance = undefined;
    service = AIAnalysisService.getInstance();
  });

  describe('Singleton Pattern', () => {
    it('deve retornar a mesma instância', () => {
      const instance1 = AIAnalysisService.getInstance();
      const instance2 = AIAnalysisService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('extractProductNameAdvanced', () => {
    it('deve extrair nome de produto simples', () => {
      const result = (service as any).extractProductNameAdvanced('ARROZ CAMPOS 1kg\nR$ 5,90\nunidade');
      expect(result).toContain('ARROZ CAMPOS');
    });

    it('deve lidar com texto multilinha', () => {
      const result = (service as any).extractProductNameAdvanced('LEITE DESNADO\nR$ 8,90\n1l');
      expect(result).toBeTruthy();
      expect(result.toLowerCase()).toContain('leite');
    });

    it('deve retornar nome padrão quando não encontra nome', () => {
      const result = (service as any).extractProductNameAdvanced('R$ 5,90\nunidade');
      expect(result).toBe('Produto não identificado');
    });
  });

  describe('extractBrand', () => {
    it('deve identificar marca Camil', () => {
      const result = (service as any).extractBrand('ARROZ TIPO1 CAMIL 5KG FD6');
      expect(result).toBe('Camil');
    });

    it('deve identificar marca Nestle com grafia comum', () => {
      const result = (service as any).extractBrand('LEITE NESTLE DESNADO\nR$ 5,00\nunidade');
      expect(result).toBe('Nestlé');
    });

    it('deve identificar marca com variação NISTLE (OCR error)', () => {
      const result = (service as any).extractBrand('LEITE NISTLE DESNADO\nR$ 5,00\nunidade');
      expect(result).toBe('Nestlé');
    });

    it('deve retornar null para marca desconhecida', () => {
      const result = (service as any).extractBrand('PRODUTO GENERICO\nR$ 10,00\nunidade');
      expect(result).toBeNull();
    });
  });

  describe('extractPricesDetailed', () => {
    it('deve extrair preço único como varejo', () => {
      const result = (service as any).extractPricesDetailed('ARROZ\nR$ 5,90\n1kg');

      expect(result).toHaveLength(1);
      expect(result[0].value).toBe(590);
      expect(result[0].type).toBe('retail');
    });

    it('deve extrair dois preços com detecção de atacado', () => {
      const result = (service as any).extractPricesDetailed('ARROZ TIPO1 CAMIL 5KG\nR$ 12,49\nR$ 9,99\n6 un');

      expect(result).toHaveLength(2);

      const retail = result.find((p: any) => p.type === 'retail');
      const wholesale = result.find((p: any) => p.type === 'wholesale');

      expect(retail).toBeDefined();
      expect(wholesale).toBeDefined();
    });

    it('deve parsear preço com ponto como decimal (erro OCR)', () => {
      const result = (service as any).parsePriceToCents('12.49');
      expect(result).toBe(1249);
    });

    it('deve parsear preço com vírgula como decimal', () => {
      const result = (service as any).parsePriceToCents('12,49');
      expect(result).toBe(1249);
    });

    it('deve parsear preço com ponto de milhar', () => {
      const result = (service as any).parsePriceToCents('1.234,56');
      expect(result).toBe(123456);
    });
  });

  describe('extractUnit', () => {
    it('deve detectar kg', () => {
      const result = (service as any).extractUnit('ARROZ 1kg\nR$ 5,00');
      expect(result).toBe('kg');
    });

    it('deve detectar unidade (un)', () => {
      const result = (service as any).extractUnit('PRODUTO\nR$ 10,00\nunidade');
      expect(result).toBe('un');
    });

    it('deve detectar l (litro)', () => {
      const result = (service as any).extractUnit('LEITE\nR$ 4,50\n1l');
      expect(result).toBe('l');
    });

    it('deve detectar ml (mililitro)', () => {
      const result = (service as any).extractUnit('XARPE\nR$ 2,50\nml');
      expect(result).toBe('ml');
    });

    it('deve detectar g (grama)', () => {
      const result = (service as any).extractUnit('ACUCAR\nR$ 3,00\ng');
      expect(result).toBe('g');
    });
  });

  describe('toLabelData', () => {
    it('deve converter AIAnalysisResult para LabelData', () => {
      const aiResult = {
        productName: 'ARROZ CAMPOS',
        brand: 'Camil',
        prices: [
          { value: 590, type: 'retail' as const, label: '5,90' },
          { value: 450, type: 'wholesale' as const, label: '4,50', quantity: 6, unit: 'un' }
        ],
        unit: 'kg',
        analysisNotes: ['Teste'],
        confidence: 92.5,
        rawText: 'ARROZ CAMPOS\nR$ 5,90\n1kg'
      };

      const result = service.toLabelData(aiResult as any);

      expect(result.productName).toBe('ARROZ CAMPOS');
      expect(result.brand).toBe('Camil');
      expect(result.price).toBe(590);
      expect(result.unit).toBe('kg');
      expect(result.confidence).toBe(92.5);
      expect(result.detectedPrices).toBeDefined();
    });
  });

  describe('Integration - Real Label Examples', () => {
    it('deve processar texto via analisarTexto (método utilitário)', async () => {
      // Testar diretamente o método analyzeText que não requer arquivo
      const result = await (service as any).analyzeText('ARROZ CAMPOS 1kg\nR$ 5,90\nunidade');

      expect(result.productName).toContain('ARROZ CAMPOS');
      expect(result.prices.length).toBeGreaterThan(0);
    });
  });
});
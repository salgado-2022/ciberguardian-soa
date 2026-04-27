import { classifyRisk } from './risk-classifier';

describe('RiskClassifier', () => {
  describe('clasificación por detecciones', () => {
    it('clasifica como SEGURO cuando hay 0 detecciones', () => {
      const result = classifyRisk(0, 70);
      expect(result.riskLevel).toBe('SEGURO');
      expect(result.threatType).toBe('clean');
    });

    it('clasifica como SOSPECHOSO cuando hay 1 detección', () => {
      const result = classifyRisk(1, 70);
      expect(result.riskLevel).toBe('SOSPECHOSO');
    });

    it('clasifica como SOSPECHOSO cuando hay 4 detecciones', () => {
      const result = classifyRisk(4, 70);
      expect(result.riskLevel).toBe('SOSPECHOSO');
    });

    it('clasifica como PELIGROSO cuando hay 5 detecciones', () => {
      const result = classifyRisk(5, 70);
      expect(result.riskLevel).toBe('PELIGROSO');
    });

    it('clasifica como PELIGROSO cuando hay 47 detecciones', () => {
      const result = classifyRisk(47, 70);
      expect(result.riskLevel).toBe('PELIGROSO');
    });
  });

  describe('explicaciones en español', () => {
    it('genera explicación segura sin tecnicismos', () => {
      const result = classifyRisk(0, 70);
      expect(result.explanation).toBe(
        'Este enlace parece seguro. No se encontraron amenazas conocidas.',
      );
    });

    it('genera explicación sospechosa con contexto Colombia para phishing', () => {
      const result = classifyRisk(3, 70, 'phishing');
      expect(result.explanation).toContain('Nequi');
      expect(result.explanation).toContain('Daviplata');
      expect(result.explanation).toContain('PSE');
      expect(result.explanation).toContain('3 de 70');
    });

    it('genera explicación sospechosa genérica para amenazas no-phishing', () => {
      const result = classifyRisk(2, 70, 'malware');
      expect(result.explanation).toContain('actividad inusual');
      expect(result.explanation).toContain('2 de 70');
    });

    it('genera explicación peligrosa para phishing con contexto DIAN/PSE', () => {
      const result = classifyRisk(10, 70, 'phishing');
      expect(result.explanation).toContain('DIAN');
      expect(result.explanation).toContain('PSE');
      expect(result.explanation).toContain('10 de 70');
    });

    it('genera explicación peligrosa para malware', () => {
      const result = classifyRisk(15, 70, 'malware');
      expect(result.explanation).toContain('malware');
      expect(result.explanation).toContain('infectarse');
    });

    it('genera explicación peligrosa para ransomware', () => {
      const result = classifyRisk(20, 70, 'ransomware');
      expect(result.explanation).toContain('ransomware');
      expect(result.explanation).toContain('cifrar');
    });

    it('genera explicación peligrosa genérica para otros tipos', () => {
      const result = classifyRisk(8, 70, 'vishing');
      expect(result.explanation).toContain('amenaza');
      expect(result.explanation).toContain('No lo abras');
    });
  });

  describe('inferencia de threatType', () => {
    it('infiere clean cuando no se proporciona threatType y es SEGURO', () => {
      const result = classifyRisk(0, 70);
      expect(result.threatType).toBe('clean');
    });

    it('infiere phishing cuando no se proporciona threatType y es SOSPECHOSO', () => {
      const result = classifyRisk(3, 70);
      expect(result.threatType).toBe('phishing');
    });

    it('infiere phishing cuando no se proporciona threatType y es PELIGROSO', () => {
      const result = classifyRisk(10, 70);
      expect(result.threatType).toBe('phishing');
    });

    it('respeta el threatType proporcionado explícitamente', () => {
      const result = classifyRisk(10, 70, 'ransomware');
      expect(result.threatType).toBe('ransomware');
    });
  });
});

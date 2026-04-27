import { MockVirusTotalClient } from './mock-virustotal-client';

describe('MockVirusTotalClient', () => {
  const client = new MockVirusTotalClient();

  describe('analyzeUrl', () => {
    it('retorna PELIGROSO para URLs con patrón "malware"', async () => {
      const result = await client.analyzeUrl('https://malware-site.com/payload');
      expect(result).toEqual({ positives: 47, total: 70, threatType: 'malware' });
    });

    it('retorna PELIGROSO para URLs con patrón "virus"', async () => {
      const result = await client.analyzeUrl('https://virus-download.net');
      expect(result).toEqual({ positives: 47, total: 70, threatType: 'malware' });
    });

    it('retorna PELIGROSO para URLs con patrón "hack"', async () => {
      const result = await client.analyzeUrl('https://hack-tools.org');
      expect(result).toEqual({ positives: 47, total: 70, threatType: 'malware' });
    });

    it('retorna SOSPECHOSO para URLs con patrón "phishing"', async () => {
      const result = await client.analyzeUrl('https://phishing-nequi.co');
      expect(result).toEqual({ positives: 3, total: 70, threatType: 'phishing' });
    });

    it('retorna SOSPECHOSO para URLs con patrón "suspicious"', async () => {
      const result = await client.analyzeUrl('https://suspicious-link.com');
      expect(result).toEqual({ positives: 3, total: 70, threatType: 'phishing' });
    });

    it('retorna SOSPECHOSO para URLs con patrón "sospechoso"', async () => {
      const result = await client.analyzeUrl('https://enlace-sospechoso.co');
      expect(result).toEqual({ positives: 3, total: 70, threatType: 'phishing' });
    });

    it('retorna SEGURO para URLs sin patrones conocidos', async () => {
      const result = await client.analyzeUrl('https://google.com');
      expect(result).toEqual({ positives: 0, total: 70, threatType: 'clean' });
    });

    it('es case-insensitive en la detección de patrones', async () => {
      const result = await client.analyzeUrl('https://MALWARE-SITE.COM');
      expect(result).toEqual({ positives: 47, total: 70, threatType: 'malware' });
    });
  });

  describe('analyzeFile', () => {
    it('retorna PELIGROSO para hashes con patrón "virus"', async () => {
      const result = await client.analyzeFile('virus-infected-file-hash');
      expect(result).toEqual({ positives: 47, total: 70, threatType: 'malware' });
    });

    it('retorna SOSPECHOSO para hashes con patrón "suspicious"', async () => {
      const result = await client.analyzeFile('suspicious-file-hash');
      expect(result).toEqual({ positives: 3, total: 70, threatType: 'phishing' });
    });

    it('retorna SEGURO para hashes normales', async () => {
      const result = await client.analyzeFile('abc123def456');
      expect(result).toEqual({ positives: 0, total: 70, threatType: 'clean' });
    });
  });
});

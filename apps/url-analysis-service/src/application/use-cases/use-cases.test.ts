import { UrlAnalysis, type IUrlAnalysisRepository } from '@ciberguardian/domain';
import type { IVirusTotalClient, VirusTotalResult } from '../../infrastructure/http/virustotal-client.interface';
import { AnalyzeUrlUseCase } from './analyze-url.use-case';
import { GetAnalysisHistoryUseCase } from './get-analysis-history.use-case';
import { InvalidUrlError } from '../../domain/errors/invalid-url.error';

// ─── Helpers ───

function createMockRepository(overrides: Partial<IUrlAnalysisRepository> = {}): IUrlAnalysisRepository {
  return {
    findByHash: jest.fn().mockResolvedValue(null),
    save: jest.fn().mockImplementation(async (a: UrlAnalysis) => a),
    findRecentByUserId: jest.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockVtClient(overrides: Partial<IVirusTotalClient> = {}): IVirusTotalClient {
  return {
    analyzeUrl: jest.fn().mockResolvedValue({ positives: 0, total: 70, threatType: 'clean' } as VirusTotalResult),
    analyzeFile: jest.fn().mockResolvedValue({ positives: 0, total: 70, threatType: 'clean' } as VirusTotalResult),
    ...overrides,
  };
}

function buildAnalysis(overrides: Partial<Record<string, unknown>> = {}): UrlAnalysis {
  return new UrlAnalysis(
    (overrides.id as string) ?? 'test-id',
    (overrides.url as string) ?? 'https://example.com/',
    (overrides.urlHash as string) ?? 'abc123',
    (overrides.userId as string) ?? 'user-1',
    (overrides.riskLevel as UrlAnalysis['riskLevel']) ?? 'SEGURO',
    (overrides.positives as number) ?? 0,
    (overrides.total as number) ?? 70,
    (overrides.threatType as UrlAnalysis['threatType']) ?? 'clean',
    (overrides.explanation as string) ?? 'Este enlace parece seguro.',
    (overrides.cached as boolean) ?? false,
    (overrides.analyzedAt as Date) ?? new Date('2025-01-01T00:00:00Z'),
  );
}

// ─── AnalyzeUrlUseCase ───

describe('AnalyzeUrlUseCase', () => {
  it('retorna resultado desde caché cuando existe entrada en repositorio', async () => {
    const cached = buildAnalysis({ cached: true });
    const repo = createMockRepository({ findByHash: jest.fn().mockResolvedValue(cached) });
    const vt = createMockVtClient();
    const uc = new AnalyzeUrlUseCase(repo, vt);

    const result = await uc.execute({ url: 'https://example.com', userId: 'user-1' });

    expect(result.cached).toBe(true);
    expect(result.riskLevel).toBe('SEGURO');
    expect(vt.analyzeUrl).not.toHaveBeenCalled();
  });

  it('invoca VirusTotal y persiste cuando no hay caché', async () => {
    const repo = createMockRepository();
    const vt = createMockVtClient({
      analyzeUrl: jest.fn().mockResolvedValue({ positives: 0, total: 70, threatType: 'clean' }),
    });
    const uc = new AnalyzeUrlUseCase(repo, vt);

    const result = await uc.execute({ url: 'https://example.com', userId: 'user-1' });

    expect(result.cached).toBe(false);
    expect(result.riskLevel).toBe('SEGURO');
    expect(result.detections).toBe('0/70');
    expect(result.analysisId).toBeDefined();
    expect(result.analyzedAt).toBeDefined();
    expect(vt.analyzeUrl).toHaveBeenCalled();
    expect(repo.save).toHaveBeenCalled();
  });

  it('clasifica como PELIGROSO cuando hay 5+ detecciones', async () => {
    const repo = createMockRepository();
    const vt = createMockVtClient({
      analyzeUrl: jest.fn().mockResolvedValue({ positives: 47, total: 70, threatType: 'phishing' }),
    });
    const uc = new AnalyzeUrlUseCase(repo, vt);

    const result = await uc.execute({ url: 'https://malware.com', userId: 'user-1' });

    expect(result.riskLevel).toBe('PELIGROSO');
    expect(result.detections).toBe('47/70');
    expect(result.threatType).toBe('phishing');
  });

  it('clasifica como SOSPECHOSO cuando hay entre 1 y 4 detecciones', async () => {
    const repo = createMockRepository();
    const vt = createMockVtClient({
      analyzeUrl: jest.fn().mockResolvedValue({ positives: 3, total: 70, threatType: 'phishing' }),
    });
    const uc = new AnalyzeUrlUseCase(repo, vt);

    const result = await uc.execute({ url: 'https://suspicious.com', userId: 'user-1' });

    expect(result.riskLevel).toBe('SOSPECHOSO');
    expect(result.detections).toBe('3/70');
  });

  it('lanza InvalidUrlError cuando la URL no es http/https', async () => {
    const repo = createMockRepository();
    const vt = createMockVtClient();
    const uc = new AnalyzeUrlUseCase(repo, vt);

    await expect(uc.execute({ url: 'ftp://bad.com', userId: 'user-1' }))
      .rejects.toThrow(InvalidUrlError);
  });

  it('retorna formato AnalysisResultDto correcto', async () => {
    const repo = createMockRepository();
    const vt = createMockVtClient();
    const uc = new AnalyzeUrlUseCase(repo, vt);

    const result = await uc.execute({ url: 'https://safe.com', userId: 'user-1' });

    expect(result).toHaveProperty('analysisId');
    expect(result).toHaveProperty('url');
    expect(result).toHaveProperty('riskLevel');
    expect(result).toHaveProperty('detections');
    expect(result).toHaveProperty('threatType');
    expect(result).toHaveProperty('explanation');
    expect(result).toHaveProperty('cached');
    expect(result).toHaveProperty('analyzedAt');
    expect(typeof result.analyzedAt).toBe('string');
  });
});

// ─── GetAnalysisHistoryUseCase ───

describe('GetAnalysisHistoryUseCase', () => {
  it('retorna historial paginado del usuario', async () => {
    const analyses = [
      buildAnalysis({ id: 'a1', analyzedAt: new Date('2025-01-02T00:00:00Z') }),
      buildAnalysis({ id: 'a2', analyzedAt: new Date('2025-01-01T00:00:00Z') }),
    ];
    const repo = createMockRepository({
      findRecentByUserId: jest.fn().mockResolvedValue(analyses),
    });
    const uc = new GetAnalysisHistoryUseCase(repo);

    const result = await uc.execute({ userId: 'user-1' });

    expect(result.items).toHaveLength(2);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
    expect(result.total).toBe(2);
    expect(repo.findRecentByUserId).toHaveBeenCalledWith('user-1', 20);
  });

  it('retorna lista vacía cuando el usuario no tiene análisis', async () => {
    const repo = createMockRepository();
    const uc = new GetAnalysisHistoryUseCase(repo);

    const result = await uc.execute({ userId: 'user-no-history' });

    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(0);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
  });

  it('mapea correctamente las entidades a AnalysisResultDto', async () => {
    const analysis = buildAnalysis({
      id: 'mapped-id',
      url: 'https://test.com/',
      riskLevel: 'PELIGROSO',
      positives: 10,
      total: 70,
      threatType: 'malware',
      explanation: 'Peligroso',
      cached: false,
      analyzedAt: new Date('2025-06-15T12:00:00Z'),
    });
    const repo = createMockRepository({
      findRecentByUserId: jest.fn().mockResolvedValue([analysis]),
    });
    const uc = new GetAnalysisHistoryUseCase(repo);

    const result = await uc.execute({ userId: 'user-1' });
    const item = result.items[0];

    expect(item.analysisId).toBe('mapped-id');
    expect(item.url).toBe('https://test.com/');
    expect(item.riskLevel).toBe('PELIGROSO');
    expect(item.detections).toBe('10/70');
    expect(item.threatType).toBe('malware');
    expect(item.explanation).toBe('Peligroso');
    expect(item.cached).toBe(false);
    expect(item.analyzedAt).toBe('2025-06-15T12:00:00.000Z');
  });
});

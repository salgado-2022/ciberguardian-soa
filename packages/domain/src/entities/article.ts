import type { ThreatType } from '@ciberguardian/shared-types';

/** Entidad de artículo educativo sobre ciberseguridad */
export class Article {
  constructor(
    public readonly id: string,
    public readonly title: string,
    public readonly content: string,
    public readonly threatType: ThreatType,
    public readonly summary: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

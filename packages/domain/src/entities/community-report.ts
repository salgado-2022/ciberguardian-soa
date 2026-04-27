import type { ColombianCity, ReportChannel } from '@ciberguardian/shared-types';

/** Entidad de reporte comunitario de URL fraudulenta */
export class CommunityReport {
  constructor(
    public readonly id: string,
    public readonly url: string,
    public readonly city: ColombianCity,
    public readonly channel: ReportChannel,
    public readonly description: string | undefined,
    public readonly userId: string,
    public readonly latitude: number,
    public readonly longitude: number,
    public readonly createdAt: Date,
  ) {}
}

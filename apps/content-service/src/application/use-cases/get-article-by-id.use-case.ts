import type { IContentRepository } from '@ciberguardian/domain';
import { Article } from '@ciberguardian/domain';

/**
 * Caso de uso para obtener un artículo educativo por su ID.
 *
 * Validates: Requirements 10.2, 10.3
 */
export class GetArticleByIdUseCase {
  constructor(private readonly contentRepository: IContentRepository) {}

  /**
   * Obtiene un artículo completo por su identificador.
   *
   * @param id Identificador UUID del artículo.
   * @returns El artículo o null si no existe.
   */
  async execute(id: string): Promise<Article | null> {
    return this.contentRepository.getById(id);
  }
}

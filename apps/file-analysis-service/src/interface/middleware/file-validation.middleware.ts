import { type Request, type Response, type NextFunction } from 'express';

/** Extensiones de archivo permitidas (case-insensitive). */
const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'apk', 'exe', 'zip'];

/** Tamaño máximo de archivo: 32 MB. */
const MAX_FILE_SIZE = 32 * 1024 * 1024;

/**
 * Middleware de validación de archivo para multipart/form-data.
 * Verifica que:
 * 1. Se haya enviado un archivo en el campo 'file'.
 * 2. La extensión esté en la lista permitida (PDF, DOCX, APK, EXE, ZIP).
 * 3. El tamaño no exceda 32 MB.
 *
 * Se ejecuta después de multer y antes del use case.
 *
 * Validates: Requirements 5.2, 5.3, 11.5
 */
export function fileValidationMiddleware(req: Request, res: Response, next: NextFunction): void {
  const file = req.file;

  // 1. Verificar que se envió un archivo
  if (!file) {
    res.status(400).json({
      error: {
        code: 'FILE_REQUIRED',
        message: 'Debes enviar un archivo para analizar.',
      },
    });
    return;
  }

  // 2. Validar extensión (case-insensitive)
  const originalName = file.originalname;
  const parts = originalName.split('.');
  const extension = parts.length >= 2 ? parts[parts.length - 1].toLowerCase() : '';

  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    res.status(400).json({
      error: {
        code: 'INVALID_FILE_EXTENSION',
        message: 'Tipo de archivo no permitido. Extensiones válidas: PDF, DOCX, APK, EXE, ZIP.',
      },
    });
    return;
  }

  // 3. Validar tamaño ≤ 32 MB
  if (file.size > MAX_FILE_SIZE) {
    res.status(400).json({
      error: {
        code: 'FILE_TOO_LARGE',
        message: 'El archivo excede el tamaño máximo permitido de 32 MB.',
      },
    });
    return;
  }

  next();
}

import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const MAX_FILES = 300;
const MAX_FILE_SIZE_BYTES = 200 * 1024; // 200 KB per file

const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: MAX_FILES,
    fileSize: MAX_FILE_SIZE_BYTES,
  },
}).array('files', MAX_FILES);

/**
 * Parse multipart "files" and parallel JSON "paths" body field.
 * Browsers strip folder structure from multipart filenames, so the client
 * sends a parallel JSON array of relative paths in the same order.
 */
export function uploadFiles(req, res, next) {
  multerUpload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return next(new AppError(`Upload error: ${err.message}`, 400));
    }
    if (err) {
      return next(err);
    }

    if (!req.files || req.files.length === 0) {
      return next(new AppError('At least one file must be uploaded in "files"', 400));
    }

    if (!req.body?.paths) {
      return next(new AppError('Missing "paths" JSON array matching uploaded files', 400));
    }

    let parsedPaths;
    try {
      parsedPaths =
        typeof req.body.paths === 'string' ? JSON.parse(req.body.paths) : req.body.paths;
    } catch {
      return next(new AppError('"paths" must be a valid JSON array of strings', 400));
    }

    if (
      !Array.isArray(parsedPaths) ||
      parsedPaths.some((item) => typeof item !== 'string')
    ) {
      return next(new AppError('"paths" must be a JSON array of strings', 400));
    }

    if (parsedPaths.length !== req.files.length) {
      return next(
        new AppError(
          `File count (${req.files.length}) does not match paths count (${parsedPaths.length})`,
          400
        )
      );
    }

    req.parsedPaths = parsedPaths;
    return next();
  });
}

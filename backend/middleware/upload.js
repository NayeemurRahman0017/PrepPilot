import multer from 'multer';
import { extname } from 'node:path';


const storage = multer.memoryStorage();

const RESUME_DOCUMENT_MAX_SIZE = 5 * 1024 * 1024;
const RESUME_DOCUMENT_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: RESUME_DOCUMENT_MAX_SIZE, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOC, DOCX, and TXT are allowed.'));
    }
  },
});

const handleResumeDocumentUpload = multer({
  storage,
  limits: {
    fileSize: RESUME_DOCUMENT_MAX_SIZE,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const extension = extname(file.originalname || '').toLowerCase();
    if (RESUME_DOCUMENT_EXTENSIONS.has(extension)) {
      cb(null, true);
    } else {
      const error = new Error('Unsupported file type. Upload a PDF, DOCX, or TXT resume.');
      error.statusCode = 415;
      error.code = 'UNSUPPORTED_FILE_TYPE';
      cb(error);
    }
  },
}).single('resume');

export const resumeDocumentUpload = (req, res, next) => {
  handleResumeDocumentUpload(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      const isTooLarge = error.code === 'LIMIT_FILE_SIZE';
      res.status(isTooLarge ? 413 : 400).json({
        success: false,
        message: isTooLarge
          ? 'The resume file must be 5 MB or smaller.'
          : 'Upload one resume file using the "resume" field.',
        code: error.code,
      });
      return;
    }

    res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || 'Unable to upload the resume file.',
      code: error.code || 'RESUME_UPLOAD_FAILED',
    });
  });
};
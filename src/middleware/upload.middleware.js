const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Configure memory storage for Base64 conversion
const storage = multer.memoryStorage();

// Helper to convert buffer to Base64 data URL
const bufferToBase64 = (buffer, mimetype) => {
  const base64 = buffer.toString('base64');
  return `data:${mimetype};base64,${base64}`;
};

// File filter
const fileFilter = (req, file, cb) => {
  // Allowed mime types for images
  const imageTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp'
  ];

  // Allowed mime types for documents (vendor requests)
  const documentTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png'
  ];

  // Check if it's a document upload
  const isDocumentField = ['idDocument', 'businessDocument', 'documents', 'attachments'].includes(file.fieldname);

  if (isDocumentField) {
    if (documentTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format de fichier non supporté. Utilisez PDF, JPEG ou PNG.'), false);
    }
  } else {
    if (imageTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format de fichier non supporté. Utilisez JPEG, PNG, GIF ou WebP.'), false);
    }
  }
};

// Configure multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB default
    files: 10 // Maximum 10 files per request
  }
});

// Error handling middleware for multer
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Fichier trop volumineux. Taille maximale: 5MB.'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Trop de fichiers. Maximum: 10 fichiers.'
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Champ de fichier inattendu.'
      });
    }
  }

  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'Erreur lors du téléchargement.'
    });
  }

  next();
};

// Single file upload
const uploadSingle = (fieldName) => [
  upload.single(fieldName),
  handleUploadError
];

// Multiple files upload (same field)
const uploadMultiple = (fieldName, maxCount = 10) => [
  upload.array(fieldName, maxCount),
  handleUploadError
];

// Multiple fields upload
const uploadFields = (fields) => [
  upload.fields(fields),
  handleUploadError
];

// Vendor request documents upload
const uploadVendorDocuments = () => [
  upload.fields([
    { name: 'idDocument', maxCount: 1 },
    { name: 'businessDocument', maxCount: 1 }
  ]),
  handleUploadError
];

// Helper to get file URL (kept for backward compatibility)
const getFileUrl = (filename, subfolder = 'products') => {
  if (!filename) return null;
  if (filename.startsWith('data:')) return filename; // Already Base64
  if (filename.startsWith('http')) return filename;
  return `/uploads/${subfolder}/${filename}`;
};

// Helper to delete file (kept for backward compatibility)
const deleteFile = async (filepath) => {
  const fs = require('fs').promises;
  try {
    await fs.unlink(filepath);
    return true;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
};

// Convert uploaded files to Base64
const filesToBase64 = (files) => {
  if (!files) return [];
  const fileArray = Array.isArray(files) ? files : [files];
  return fileArray.map(file => bufferToBase64(file.buffer, file.mimetype));
};

// Convert single file to Base64
const fileToBase64 = (file) => {
  if (!file) return null;
  return bufferToBase64(file.buffer, file.mimetype);
};

module.exports = {
  upload,
  uploadSingle,
  uploadMultiple,
  uploadFields,
  uploadVendorDocuments,
  handleUploadError,
  getFileUrl,
  deleteFile,
  bufferToBase64,
  filesToBase64,
  fileToBase64
};

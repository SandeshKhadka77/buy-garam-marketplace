import path from 'path';
import fs from 'fs';
import express from 'express';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();
const isDev = process.env.NODE_ENV === 'development';
const debugLog = (...args) => {
  if (isDev) console.log(...args);
};

// Get the directory name of the current file
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure directory exists - go up from routes to backend, then to parent for uploads
const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'products');
debugLog('[UPLOAD] Directory:', uploadDir);

if (!fs.existsSync(uploadDir)) {
  try {
    fs.mkdirSync(uploadDir, { recursive: true });
    debugLog('[UPLOAD] Created directory:', uploadDir);
  } catch (err) {
    console.error('[UPLOAD] Failed to create directory:', err);
  }
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    debugLog('[UPLOAD] Saving to:', uploadDir);
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileName = `${path.parse(file.originalname).name}-${uniqueSuffix}${path.extname(file.originalname)}`;
    debugLog('[UPLOAD] File name:', fileName);
    cb(null, fileName);
  },
});

const fileFilter = (req, file, cb) => {
  debugLog('[UPLOAD] Checking file:', file.originalname, 'MIME:', file.mimetype);
  if (!file.mimetype.startsWith('image/')) {
    if (isDev) console.warn('[UPLOAD] Rejected non-image file');
    return cb(new Error('Only image files are allowed'));
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per file
  }
});

// Handle multiple file uploads
router.post('/', protect, admin, (req, res, next) => {
  debugLog('[UPLOAD] POST request received');
  debugLog('[UPLOAD] Content-Type:', req.headers['content-type']);
  
  upload.array('images', 10)(req, res, (err) => {
    if (err) {
      if (isDev) console.error('[UPLOAD] Multer error:', err.message);
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ 
            success: false, 
            message: 'File size exceeds 5MB limit' 
          });
        }
        return res.status(400).json({ 
          success: false, 
          message: err.message 
        });
      }
      return res.status(400).json({ 
        success: false, 
        message: err.message || 'Upload failed'
      });
    }
    
    debugLog('[UPLOAD] Files received:', req.files?.length);
    
    if (!req.files || req.files.length === 0) {
      if (isDev) console.warn('[UPLOAD] No files uploaded');
      return res.status(400).json({ 
        success: false, 
        message: "No files uploaded" 
      });
    }

    try {
      // Return array of uploaded file paths
      const uploadedPaths = req.files.map(file => {
        const relativeFilePath = path.relative(path.join(__dirname, '..', '..'), file.path);
        const filePath = `/${relativeFilePath.replace(/\\/g, "/")}`;
        debugLog('[UPLOAD] Uploaded path:', filePath);
        return filePath;
      });

      debugLog('[UPLOAD] Success - uploaded', uploadedPaths.length, 'files');
      res.json({
        success: true,
        paths: uploadedPaths,
        message: `${uploadedPaths.length} file(s) uploaded successfully`
      });
    } catch (error) {
      if (isDev) console.error('[UPLOAD] Path conversion error:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Upload failed'
      });
    }
  });
});

// DELETE: Remove image file from server
router.delete('/:fileName', protect, admin, (req, res) => {
  try {
    const { fileName } = req.params;
    const filePath = path.join(uploadDir, decodeURIComponent(fileName));
    
    debugLog('[UPLOAD] Delete request for:', fileName);
    
    // Security check: ensure path is within uploadDir
    if (!filePath.startsWith(uploadDir)) {
      if (isDev) console.warn('[UPLOAD] Access denied for:', filePath);
      return res.status(403).json({ 
        success: false, 
        message: "Access denied" 
      });
    }

    if (!fs.existsSync(filePath)) {
      if (isDev) console.warn('[UPLOAD] File not found:', filePath);
      return res.status(404).json({ 
        success: false, 
        message: "File not found" 
      });
    }

    fs.unlinkSync(filePath);
    debugLog('[UPLOAD] File deleted:', filePath);
    
    res.json({ 
      success: true, 
      message: "File deleted successfully" 
    });
  } catch (error) {
    if (isDev) console.error('[UPLOAD] Delete error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

export default router;

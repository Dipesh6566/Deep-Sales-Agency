import multer from "multer";
import path from "path";
import fs from "fs";

// Ensure server/uploads/ exists when running locally
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Local disk storage (used when STORAGE_MODE=local)
const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

// Only accept safe image MIME types
const imageFileFilter = (_req, file, cb) => {
  const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error("Only JPG, PNG, and WEBP images are allowed.");
    err.statusCode = 400;
    cb(err, false);
  }
};

/**
 * Multer middleware for handling image uploads (max 5MB).
 * Usage in route: upload.single("photo") or upload.single("profilePhoto")
 */
export const upload = multer({
  storage: diskStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

/**
 * Converts an uploaded Multer file into a URL stored in MongoDB.
 * Local mode: returns "/uploads/<filename>" (served by Express in app.js).
 * Later when deploying with Cloudinary, we only need to update this function!
 */
export const getImageUrl = (file) => {
  if (!file) return "";
  if (process.env.STORAGE_MODE === "cloudinary") {
    // Ready for Cloudinary integration when deploying
    return file.path;
  }
  return `/uploads/${file.filename}`;
};

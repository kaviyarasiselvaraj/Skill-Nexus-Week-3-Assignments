
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Upload folder
const uploadPath = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

// Serve uploaded images
app.use("/uploads", express.static(uploadPath));

// Allowed image types
const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/jpg",
  "image/gif",
  "image/webp"
];

// Generate a safe image name
function createSafeName(name) {
  return name
    .trim()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadPath);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const customName = createSafeName(req.body.imageName || "");

    const baseName = customName || "Image";

    let filename = `${baseName}${extension}`;
    let counter = 1;

    // Avoid overwriting existing images
    while (fs.existsSync(path.join(uploadPath, filename))) {
      filename = `${baseName}_${counter}${extension}`;
      counter++;
    }

    cb(null, filename);
  }
});

// Validate image type
const fileFilter = (req, file, cb) => {
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, JPEG, PNG, GIF and WEBP images are allowed!"));
  }
};

// Multer configuration
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

// Home route
app.get("/", (req, res) => {
  res.json({
    message: "Image Upload API is running!"
  });
});

// Upload image
app.post("/upload", (req, res) => {
  upload.single("image")(req, res, (err) => {

    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "Image is too large! Maximum size is 10 MB."
        });
      }

      return res.status(400).json({
        message: err.message || "Image upload failed!"
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please choose an image!"
      });
    }

    res.status(200).json({
      message: "Image uploaded successfully!",
      image: {
        filename: req.file.filename,
        imageName: path.parse(req.file.filename).name,
        imageUrl: `http://localhost:${PORT}/uploads/${encodeURIComponent(req.file.filename)}`
      }
    });
  });
});

// Get all uploaded images
app.get("/images", (req, res) => {
  fs.readdir(uploadPath, (err, files) => {

    if (err) {
      return res.status(500).json({
        message: "Unable to load images."
      });
    }

    const images = files
      .filter((file) =>
        [".jpg", ".jpeg", ".png", ".gif", ".webp"].includes(
          path.extname(file).toLowerCase()
        )
      )
      .map((file) => ({
        filename: file,
        imageName: path.parse(file).name,
        imageUrl: `http://localhost:${PORT}/uploads/${encodeURIComponent(file)}`
      }));

    res.json(images);
  });
});

// Delete image
app.delete("/images/:filename", (req, res) => {
  const filename = req.params.filename;

  const validExtensions = [
    ".jpg",
    ".jpeg",
    ".png",
    ".gif",
    ".webp"
  ];

  if (
    path.basename(filename) !== filename ||
    !validExtensions.includes(path.extname(filename).toLowerCase())
  ) {
    return res.status(400).json({
      message: "Invalid image name."
    });
  }

  const filePath = path.join(uploadPath, filename);

  fs.unlink(filePath, (err) => {

    if (err) {
      return res.status(404).json({
        message: "Image not found or unable to delete."
      });
    }

    res.json({
      message: "Image deleted successfully!"
    });
  });
});

// Error handler
app.use((err, req, res, next) => {
  res.status(500).json({
    message: "Something went wrong on the server."
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

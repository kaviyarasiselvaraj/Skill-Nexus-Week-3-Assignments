# Image Upload Feature

## Project Overview

This project is an Image Upload Application developed using React and Node.js. It allows users to select, preview, upload, view, and delete images.

Users can also provide a custom name for each uploaded image.

## Technologies Used

### Frontend
- React.js
- Vite
- CSS
- JavaScript

### Backend
- Node.js
- Express.js
- Multer
- CORS

## Features

- Select images from the computer.
- Preview images before uploading.
- Provide a custom image name.
- Upload and store images using Multer.
- Support JPEG, JPG, PNG, GIF, and WEBP formats.
- Maximum upload size of 10 MB.
- Display all uploaded images.
- Delete uploaded images.
- Preserve uploaded images after refreshing the page.

## Project Structure

```text
2-Image-Upload-Feature/
├── backend/
│   ├── uploads/
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── package.json
│   └── index.html
│
└── README.md
```

## How to Run the Project

### 1. Start the Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs at: `http://localhost:5000`

### 2. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend URL displayed in the terminal.

## Conclusion

This project demonstrates image uploading, file handling, image preview, custom image naming, and image management using React, Node.js, Express, and Multer.
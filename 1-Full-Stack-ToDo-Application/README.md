# Full Stack ToDo Application

## Project Overview

This project is a Full Stack ToDo Application developed using React.js and Flask. It allows users to register, log in, and manage their daily tasks.

Users can add, view, edit, complete, and delete tasks.

## Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Axios
- React Router

### Backend
- Python
- Flask
- Flask-CORS
- MongoDB Atlas
- PyMongo
- JWT Authentication

## Features

- User registration and login.
- Secure password hashing.
- JWT-based authentication.
- Add new tasks.
- View all tasks.
- Edit existing tasks.
- Mark tasks as completed.
- Undo completed tasks.
- Delete tasks.
- Store tasks in MongoDB Atlas.
- User-specific task management.

## Project Structure

```text
1-Full-Stack-ToDo-Application/
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   └── Dashboard.jsx
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── api.js
│   │   └── main.jsx
│   ├── package.json
│   └── index.html
│
├── README.md
└── .gitignore
```

## How to Run the Project

### 1. Start the Backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the backend:

```bash
python -m backend.app
```

### 2. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend URL displayed in the terminal.

## Database

MongoDB Atlas is used to store user information and tasks.

## Conclusion

This project demonstrates full-stack application development, user authentication, REST API integration, and CRUD operations using React.js, Flask, and MongoDB.
# To-Do List REST API

A simple REST API built using Python Flask and MongoDB.

## Features
- Add a new task
- View all tasks
- Update an existing task
- Delete a task

## Technologies Used
- Python
- Flask
- MongoDB Atlas
- PyMongo
- Postman

## Installation

1. Clone the repository.
2. Install dependencies:

   pip install -r requirements.txt

3. Create a `.env` file and add your MongoDB connection string:

   MONGO_URI=your_mongodb_connection_string

4. Run the application:

   python app.py

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Check API status |
| POST | /tasks | Add a task |
| GET | /tasks | Get all tasks |
| PUT | /tasks/task_id | Update a task |
| DELETE | /tasks/task_id | Delete a task |
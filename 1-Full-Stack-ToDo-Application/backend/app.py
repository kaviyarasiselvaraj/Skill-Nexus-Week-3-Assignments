
from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from dotenv import load_dotenv
from bson import ObjectId
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    jwt_required,
    get_jwt_identity
)
from werkzeug.security import generate_password_hash, check_password_hash
import os

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# JWT Configuration
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")
jwt = JWTManager(app)

# MongoDB Connection
client = MongoClient(os.getenv("MONGO_URI"))

# Database collections
auth_db = client["user_auth_db"]
users = auth_db["users"]

todo_db = client["todo_db"]
tasks_collection = todo_db["tasks"]


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Full Stack To-Do API is running!"
    }), 200


# ==============================
# USER REGISTRATION
# ==============================

@app.route("/register", methods=["POST"])
def register():
    data = request.get_json()

    if not data:
        return jsonify({"message": "Invalid JSON data"}), 400

    username = data.get("username")
    email = data.get("email")
    password = data.get("password")

    if not username or not email or not password:
        return jsonify({"message": "All fields are required"}), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters"
        }), 400

    if users.find_one({"email": email}):
        return jsonify({"message": "Email already registered"}), 409

    hashed_password = generate_password_hash(password)

    users.insert_one({
        "username": username,
        "email": email,
        "password": hashed_password
    })

    return jsonify({
        "message": "User registered successfully"
    }), 201


# ==============================
# USER LOGIN
# ==============================

@app.route("/login", methods=["POST"])
def login():
    data = request.get_json()

    if not data:
        return jsonify({"message": "Invalid JSON data"}), 400

    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    user = users.find_one({"email": email})

    if not user or not check_password_hash(user["password"], password):
        return jsonify({
            "message": "Invalid email or password"
        }), 401

    access_token = create_access_token(
        identity=str(user["_id"])
    )

    return jsonify({
        "message": "Login successful",
        "access_token": access_token
    }), 200


# ==============================
# USER PROFILE
# ==============================

@app.route("/profile", methods=["GET"])
@jwt_required()
def profile():
    user_id = get_jwt_identity()

    user = users.find_one({
        "_id": ObjectId(user_id)
    })

    if not user:
        return jsonify({"message": "User not found"}), 404

    return jsonify({
        "username": user["username"],
        "email": user["email"]
    }), 200


# ==============================
# ADD TASK
# ==============================

@app.route("/tasks", methods=["POST"])
@jwt_required()
def add_task():
    user_id = get_jwt_identity()
    data = request.get_json()

    if not data or not data.get("title"):
        return jsonify({
            "error": "Task title is required"
        }), 400

    task = {
        "user_id": user_id,
        "title": data["title"],
        "completed": False
    }

    result = tasks_collection.insert_one(task)

    return jsonify({
        "message": "Task added successfully",
        "task_id": str(result.inserted_id)
    }), 201


# ==============================
# GET USER TASKS
# ==============================

@app.route("/tasks", methods=["GET"])
@jwt_required()
def get_tasks():
    user_id = get_jwt_identity()

    tasks = []

    for task in tasks_collection.find({"user_id": user_id}):
        task["_id"] = str(task["_id"])
        task.pop("user_id", None)
        tasks.append(task)

    return jsonify(tasks), 200


# ==============================
# UPDATE TASK
# ==============================

@app.route("/tasks/<task_id>", methods=["PUT"])
@jwt_required()
def update_task(task_id):
    if not ObjectId.is_valid(task_id):
        return jsonify({"error": "Invalid task ID"}), 400

    user_id = get_jwt_identity()
    data = request.get_json()

    if not data:
        return jsonify({
            "error": "Request data is required"
        }), 400

    update_data = {}

    if "title" in data:
        update_data["title"] = data["title"]

    if "completed" in data:
        if not isinstance(data["completed"], bool):
            return jsonify({
                "error": "Completed must be true or false"
            }), 400
        update_data["completed"] = data["completed"]

    if not update_data:
        return jsonify({
            "error": "No fields to update"
        }), 400

    result = tasks_collection.update_one(
        {
            "_id": ObjectId(task_id),
            "user_id": user_id
        },
        {"$set": update_data}
    )

    if result.matched_count == 0:
        return jsonify({"error": "Task not found"}), 404

    return jsonify({
        "message": "Task updated successfully"
    }), 200


# ==============================
# DELETE TASK
# ==============================

@app.route("/tasks/<task_id>", methods=["DELETE"])
@jwt_required()
def delete_task(task_id):
    if not ObjectId.is_valid(task_id):
        return jsonify({"error": "Invalid task ID"}), 400

    user_id = get_jwt_identity()

    result = tasks_collection.delete_one({
        "_id": ObjectId(task_id),
        "user_id": user_id
    })

    if result.deleted_count == 0:
        return jsonify({"error": "Task not found"}), 404

    return jsonify({
        "message": "Task deleted successfully"
    }), 200


if __name__ == "__main__":
    app.run(debug=True)

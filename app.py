
import sqlite3
from flask import Flask, render_template, request, redirect, url_for, session, flash
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
app.secret_key = "spendwise_secret_key"

DATABASE = "spendwise.db"


# Database Setup
def init_db():

    conn = sqlite3.connect(DATABASE)

    conn.execute("PRAGMA foreign_keys = ON")

    conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            monthly_budget REAL NOT NULL,
            starting_balance REAL NOT NULL,
            cycle_start_date INTEGER NOT NULL,
            saving_limit REAL NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS expenses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            date TEXT NOT NULL,
            description TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id)
            ON DELETE CASCADE
        );
    """)

    # Migration: Add saving_limit to existing users table
    columns = [
        column[1]
        for column in conn.execute("PRAGMA table_info(users)").fetchall()
    ]

    if "saving_limit" not in columns:
        conn.execute("""
            ALTER TABLE users
            ADD COLUMN saving_limit REAL NOT NULL DEFAULT 0
        """)

    conn.commit()
    conn.close()


# Home Route
@app.route("/")
def home():

    if "user_id" not in session:
        return redirect(url_for("login"))

    conn = sqlite3.connect(DATABASE)

    try:
        user = conn.execute("""
            SELECT name, monthly_budget, starting_balance, saving_limit
            FROM users
            WHERE id = ?
        """, (session["user_id"],)).fetchone()

    finally:
        conn.close()

    return render_template(
        "index.html",
        user_name=user[0],
        monthly_budget=user[1],
        starting_balance=user[2],
        saving_limit=user[3]
    )


# Registration Route
@app.route("/register", methods=["GET", "POST"])
def register():

    if request.method == "POST":

        name = request.form["name"]
        email = request.form["email"]
        password = request.form["password"]

        hashed_password = generate_password_hash(password)

        conn = sqlite3.connect(DATABASE)

        try:
            conn.execute("""
                INSERT INTO users
                (name, email, password_hash, monthly_budget,
                 starting_balance, cycle_start_date, saving_limit)
                VALUES (?, ?, ?, 0, 0, 1, 0)
            """, (name, email, hashed_password))

            conn.commit()

            message = "Registration successful!"

        except sqlite3.IntegrityError:
            message = "Email already registered!"

        finally:
            conn.close()

        return render_template("register.html", message=message)

    return render_template("register.html")


# Login Route
@app.route("/login", methods=["GET", "POST"])
def login():

    if request.method == "POST":

        email = request.form["email"]
        password = request.form["password"]

        conn = sqlite3.connect(DATABASE)

        try:
            user = conn.execute("""
                SELECT id, password_hash
                FROM users
                WHERE email = ?
            """, (email,)).fetchone()

        finally:
            conn.close()

        if user and check_password_hash(user[1], password):

            session["user_id"] = user[0]

            return redirect(url_for("home"))

        else:
            message = "Invalid email or password!"
            return render_template("login.html", message=message)

    return render_template("login.html")


# Logout Route
@app.route("/logout")
def logout():

    session.clear()
    return redirect(url_for("login"))


# Profile Route
@app.route("/profile", methods=["GET", "POST"])
def profile():

    if "user_id" not in session:
        return redirect(url_for("login"))

    conn = sqlite3.connect(DATABASE)

    if request.method == "POST":

        try:
            monthly_budget = float(request.form["monthly_budget"])
            starting_balance = float(request.form["starting_balance"])
            saving_limit = float(request.form["saving_limit"])
            cycle_start_date = int(request.form["cycle_start_date"])

            if monthly_budget < 0 or starting_balance < 0 or saving_limit < 0:
                raise ValueError

            if cycle_start_date < 1 or cycle_start_date > 28:
                raise ValueError

            conn.execute("""
                UPDATE users
                SET monthly_budget = ?,
                    starting_balance = ?,
                    cycle_start_date = ?,
                    saving_limit = ?
                WHERE id = ?
            """, (
                monthly_budget,
                starting_balance,
                cycle_start_date,
                saving_limit,
                session["user_id"]
            ))

            conn.commit()
            flash("Financial information saved successfully!", "success")

        except (ValueError, TypeError):
            flash("Please enter valid financial information!", "error")

        finally:
            conn.close()

        return redirect(url_for("profile"))

    try:
        user = conn.execute("""
            SELECT name, email, monthly_budget,
                   starting_balance, cycle_start_date, saving_limit
            FROM users
            WHERE id = ?
        """, (session["user_id"],)).fetchone()

    finally:
        conn.close()

    return render_template(
        "profile.html",
        user_name=user[0],
        user_email=user[1],
        monthly_budget=user[2],
        starting_balance=user[3],
        cycle_start_date=user[4],
        saving_limit=user[5]
    )


# Add Expense API
@app.route("/add_expense", methods=["POST"])
def add_expense():

    if "user_id" not in session:
        return {"error": "Please login first"}, 401

    data = request.get_json()

    amount = data["amount"]
    category = data["category"]
    date = data["date"]
    description = data["description"]

    conn = sqlite3.connect(DATABASE)

    try:
        conn.execute("""
            INSERT INTO expenses
            (user_id, amount, category, date, description)
            VALUES (?, ?, ?, ?, ?)
        """, (
            session["user_id"],
            amount,
            category,
            date,
            description
        ))

        conn.commit()

    finally:
        conn.close()

    return {"message": "Expense added successfully!"}, 201


# Get Expenses API
@app.route("/expenses", methods=["GET"])
def get_expenses():

    if "user_id" not in session:
        return {"error": "Please login first"}, 401

    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row

    try:
        expenses = conn.execute("""
            SELECT id, amount, category, date, description
            FROM expenses
            WHERE user_id = ?
            ORDER BY date DESC
        """, (session["user_id"],)).fetchall()

    finally:
        conn.close()

    return [dict(expense) for expense in expenses]


# Update Expense API
@app.route("/update_expense/<int:expense_id>", methods=["PUT"])
def update_expense(expense_id):

    if "user_id" not in session:
        return {"error": "Please login first"}, 401

    data = request.get_json()

    if not data:
        return {"error": "Invalid request data"}, 400

    amount = data.get("amount")
    category = data.get("category")
    date = data.get("date")
    description = data.get("description", "")

    if not amount or float(amount) <= 0:
        return {"error": "Please enter a valid amount"}, 400

    if not category or not date:
        return {"error": "Please fill all required fields"}, 400

    conn = sqlite3.connect(DATABASE)

    try:
        cursor = conn.execute("""
            UPDATE expenses
            SET amount = ?,
                category = ?,
                date = ?,
                description = ?
            WHERE id = ? AND user_id = ?
        """, (
            amount,
            category,
            date,
            description,
            expense_id,
            session["user_id"]
        ))

        conn.commit()

        if cursor.rowcount == 0:
            return {"error": "Expense not found"}, 404

    finally:
        conn.close()

    return {"message": "Expense updated successfully!"}, 200


# Delete Expense API
@app.route("/delete_expense/<int:expense_id>", methods=["DELETE"])
def delete_expense(expense_id):

    if "user_id" not in session:
        return {"error": "Please login first"}, 401

    conn = sqlite3.connect(DATABASE)

    try:
        cursor = conn.execute("""
            DELETE FROM expenses
            WHERE id = ? AND user_id = ?
        """, (
            expense_id,
            session["user_id"]
        ))

        conn.commit()

        if cursor.rowcount == 0:
            return {"error": "Expense not found"}, 404

    finally:
        conn.close()

    return {"message": "Expense deleted successfully!"}, 200


# Run Application
if __name__ == "__main__":
    init_db()
    app.run(debug=True)

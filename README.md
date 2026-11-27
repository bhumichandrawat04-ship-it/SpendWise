# SpendWise – Personal Finance Management System

SpendWise is a web-based personal finance management application designed to help users record, manage, and review their daily expenses in one place.

The application provides an organized way to track spending, view transaction history, and understand monthly expenses through summaries and reports.

## Features

- **Dashboard:** View total spending, monthly spending, and today's spending.
- **Expense Management:** Add, edit, and delete expense records.
- **Transaction History:** View saved expenses in one place.
- **Search and Filters:** Find transactions using search and available filters.
- **Monthly Reports:** Review monthly spending and category-wise expense summaries.
- **SQLite Database:** Store expense records persistently.

## Technology Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Python, Flask
- **Database:** SQLite

## Project Structure

```text
SpendWise/
├── app.py
├── spendwise.db
├── static/
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── script.js
└── templates/
    ├── index.html
    ├── login.html
    ├── register.html
    └── profile.html
```

## Getting Started

### Prerequisites

- Python installed on your system
- pip package installer

### Run Locally

1. Clone or download this repository.
2. Open the project folder in a terminal.
3. Install Flask:

   ```bash
   pip install flask
   ```

4. Run the application:

   ```bash
   python app.py
   ```

5. Open the local address shown in the terminal in your browser.

## Database

SpendWise uses SQLite to store expense records. The database file included in this repository is `spendwise.db`.

## Project Status

This project is developed as a personal finance management application and is being improved as part of my learning and portfolio work.

## Author

Bhumi Chandrawat 
BCA Student | JECRC University

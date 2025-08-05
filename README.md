[![Open in Visual Studio Code](https://classroom.github.com/assets/open-in-vscode-2e0aaae1b6195c2367325f4f02e2d04e9abb55f0b24a779b69b11b9e10269abc.svg)](https://classroom.github.com/online_ide?assignment_repo_id=19695081&assignment_repo_type=AssignmentRepo)

# Digital Escape Room Platform

## Overview
This project is a web-based platform designed to help educators create, manage, and share interactive digital escape rooms for teaching subjects like chemistry and statistics. The platform supports a point-and-click interface where players can navigate through puzzles, interact with hotspots, and complete challenges in a time-limited environment.

The goal is to enhance learning engagement by gamifying education through customizable escape room experiences.

---

## Tech Stack
- **Frontend:** React (JavaScript, Vite/CRA), TailwindCSS
- **Backend:** Python (FastAPI/Flask), SQLAlchemy
- **Database:** SQLite (default, configurable)
- **Authentication:** JWT (JSON Web Token)
- **Testing:** Pytest (backend)

---

## Features
- **Educator Features:**
  - Create and manage escape rooms
  - Add puzzles, clues, and hotspots linked to backgrounds
  - Set time limits for gameplay
  - Preview game flow before publishing

- **Player Features:**
  - Join rooms using unique codes (similar to Kahoot)
  - Navigate puzzles and interact with hotspots
  - Play in real time with countdown timers

- **General:**
  - Upload and manage background images
  - Support multiple rooms and scenes
  - Clear separation of backend API and frontend UI


## Folder Structure
  - backend/ # API endpoints, services, and database logic
  - frontend/ # React-based user interface
  - uploads/ # Stored background images for puzzles
  - main.py # Entry point for backend server
  - requirements.txt # Python dependencies

---

## Setup Instructions

### Prerequisites
- Node.js and npm
- Python 3.10+
- pip (Python package manager)

### Backend Setup
```bash
python -m venv venv
source venv/bin/activate   # macOS/Linux
venv\Scripts\activate      # Windows

pip install -r requirements.txt
python main.py
```

### Frontend Setup
```bash
cd frontend
npm install # (only the first time)
npm start
```

### Testing in the backend
Naming convention: Test files starts with test_
To run tests from the root diretory:
To run a specific test  
```bash
pytest backend/tests/file_name
```
To run all tests in the backend
```bash
pytest backend/tests
```
To get the backend test coverage
```bash
pytest --cov=backend
```

### Linting
At the root directory
To auto-format the codebase, run:
black .
To check for linting issues:
ruff check .
To auto-fix common issues(e.g., unused imports, formatting, etc.):
ruff check . --fix


### End-to-End tests
Install frontend dependencies (only the first time)
cd frontend
npm install
npx playwright install

In terminal 1, running the backend by:
python main.py
In terminal 2, running the E2E tests by:
npm run test:e2e
This will start the frontend server and run the Playwright tests under e2e-tests/


## API Documentation
If using FastAPI, interactive API documentation is available at:
```bash
http://localhost:8000/docs
```

Otherwise, refer to `backend/presentation/routes.py` for detailed endpoint definitions.

---

## Key API Endpoints

### Authentication
- **POST `/register`** – Register a new user
- **POST `/login`** – User login, returns JWT token

### Room Management
- **POST `/room`** – Create a new room
- **GET `/room/{room_id}`** – Retrieve room details
- **POST `/join`** – Join a room using a unique code

### Hotspots
- **POST `/hotspots/batch`** – Create multiple hotspots for a background
- **GET `/background/{background_id}/hotspots`** – Get hotspots for a specific background

### Backgrounds
- **GET `/background/{room_id}`** – Retrieve backgrounds for a room
- **POST `/background`** – Upload a new background

### Preview
- **GET `/preview/{room_id}`** – Preview game configuration before publishing

### Puzzles & Clues
- **POST `/puzzles`** – Create a new puzzle
- **GET `/puzzles/{puzzle_id}`** – Get puzzle details
- **GET `/clues/{puzzle_id}`** – Retrieve clues for a puzzle

---

## License
This project is licensed under the MIT License.

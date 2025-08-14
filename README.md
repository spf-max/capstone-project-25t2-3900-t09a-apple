[![Open in Visual Studio Code](https://classroom.github.com/assets/open-in-vscode-2e0aaae1b6195c2367325f4f02e2d04e9abb55f0b24a779b69b11b9e10269abc.svg)](https://classroom.github.com/online_ide?assignment_repo_id=19695081&assignment_repo_type=AssignmentRepo)

# Digital Escape Room Platform

## Overview
This project is a web-based platform designed to help educators create, manage, and share interactive digital escape rooms for teaching subjects like chemistry and statistics. The platform supports a point-and-click interface where players can navigate through puzzles, interact with hotspots, and complete challenges in a time-limited environment.

The goal is to enhance learning engagement by gamifying education through customizable escape room experiences.

---

## Tech Stack
- **Frontend:** React (Create React App), Bootstrap, styled-components
- **Backend:** Python (FastAPI/Flask), SQLAlchemy
- **Database:** SQLite (default, configurable)
- **Authentication:** JWT (JSON Web Token)
- **Testing:** Pytest (backend), Jest (frontend), Playwright (E2E)
- **Deployment:** Docker, Docker Compose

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
```
├── backend/              # API endpoints, services, and database logic
├── frontend/             # React-based user interface
├── uploads/              # Stored background images for puzzles
├── main.py               # Entry point for backend server
├── requirements.txt      # Python dependencies
├── docker-compose.yml    # Docker configuration
└── Dockerfile            # Container build instructions
```

---

## Setup Instructions

### Docker Setup (Recommended)
The application can be run using Docker for easy deployment and testing.

#### Building and Running with Docker
```bash
# Build and run the application
docker-compose up --build

# The application will be available at http://localhost:8000
# API documentation available at http://localhost:8000/docs
```

#### Development Mode with Docker
```bash
# Run in development mode with live reloading (on port 8001)
docker-compose --profile dev up

# Development server will be available at http://localhost:8001
```

### Manual Setup (Alternative)

#### Prerequisites
- Node.js and npm
- Python 3.10+
- pip (Python package manager)

#### Backend Setup
```bash
python -m venv venv
source venv/bin/activate   # macOS/Linux
venv\Scripts\activate      # Windows

pip install -r requirements.txt
python main.py
```

#### Frontend Setup
```bash
cd frontend
npm install # (only the first time)
npm start
```

---

## Testing

### Testing Coverage
Our testing strategy ensures robust code quality across all layers:

#### Backend Testing (Python/FastAPI)
- **Coverage:** 85% overall backend coverage
- **Framework:** Pytest with coverage reporting
- **Test Types:** Unit tests, integration tests, API endpoint tests
- **Happy/Sad Cases:** Comprehensive error handling and edge case testing

```bash
# Run all backend tests
pytest backend/tests

# Run specific test file
pytest backend/tests/test_puzzles.py

# Get coverage report
pytest --cov=backend

# Generate HTML coverage report
pytest --cov=backend --cov-report=html
```

#### Frontend Testing (React/Jest)
- **Coverage:** 82.2% overall frontend coverage
- **Framework:** Jest with React Testing Library
- **Test Types:** Component tests, unit tests, integration tests
- **Coverage Details:**
  - Statements: 85.28%
  - Branches: 72.91%
  - Functions: 84.48%
  - Lines: 86.16%

```bash
cd frontend

# Run all frontend tests
npm test

# Run tests with coverage
npm test -- --coverage --watchAll=false

# Run tests in watch mode
npm test -- --watch
```

#### End-to-End Testing (Playwright)
- **Framework:** Playwright for comprehensive user journey testing
- **Coverage:** Critical user flows and integration scenarios

```bash
# Install dependencies (first time only)
npm install
npx playwright install

# Run E2E tests (starts frontend automatically)
At root directory, first run: 
python main.py
At another terminal:
npm run test:e2e

# Run E2E tests with coverage
npm run test:e2e:coverage
```

### Code Quality

#### Linting and Formatting
```bash
# Auto-format Python code
black .

# Check for linting issues
ruff check .

# Auto-fix common issues
ruff check . --fix
```

### Test Architecture and Approach

#### Backend Test Strategy
- **Unit Tests:** Individual service and utility function testing
- **Integration Tests:** Database operations and cross-service interactions
- **API Tests:** Endpoint validation with authentication and authorization
- **Mocking:** External dependencies and database operations are mocked for isolation
- **Error Handling:** Comprehensive testing of error scenarios and edge cases

#### Frontend Test Strategy
- **Component Tests:** Individual React component behavior and rendering
- **User Interaction Tests:** Button clicks, form submissions, modal interactions
- **Context Tests:** Authentication and state management testing
- **API Integration Tests:** Frontend-backend communication with mocked responses
- **Accessibility:** Basic accessibility testing for UI components

#### E2E Test Strategy
- **User Journeys:** Complete workflows from registration to game completion
- **Cross-browser Testing:** Ensures compatibility across different browsers
- **Integration Testing:** Full system testing without mocks

### Test Coverage Goals
- Backend: Target 70%+ coverage with focus on business logic
- Frontend: Target 80%+ coverage with emphasis on user interactions
- E2E: Cover all critical user paths and edge cases

### Testing Best Practices Implemented
- Single Responsibility Principle in test organization
- Clear separation between unit, integration, and E2E tests
- Comprehensive error scenario testing
- Mock external dependencies to ensure test reliability
- Automated test execution in CI/CD pipeline


## API Documentation
If using FastAPI, interactive API documentation is available at:
```bash
http://localhost:8000/docs
```

Otherwise, refer to the route files in `backend/presentation/` directory for detailed endpoint definitions.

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

# Digital Escape Room Platform - Installation Manual

## Table of Contents
1. [System Requirements](#system-requirements)
2. [Docker Installation (Recommended)](#docker-installation-recommended)
3. [Manual Installation](#manual-installation)
4. [Configuration](#configuration)
5. [Testing the Installation](#testing-the-installation)
6. [Troubleshooting](#troubleshooting)
7. [Production Deployment](#production-deployment)

---

## System Requirements

### Minimum Hardware Requirements
- **RAM:** 4GB minimum, 8GB recommended
- **Storage:** 2GB free disk space
- **Network:** Internet connection for downloading dependencies

### Software Requirements

#### For Docker Installation (Recommended)
- **Docker:** Version 20.10.0 or higher
- **Docker Compose:** Version 2.0.0 or higher
- **Operating System:** 
  - Windows 10/11 (with WSL2)
  - macOS 10.15 or higher
  - Linux (Ubuntu 18.04+, CentOS 7+, or equivalent)

#### For Manual Installation
- **Node.js:** Version 18.0 or higher
- **Python:** Version 3.10 or higher
- **npm:** Version 8.0 or higher
- **pip:** Latest version

---

## Docker Installation (Recommended)

Docker provides the easiest and most consistent way to run the Digital Escape Room Platform across different operating systems.

### Step 1: Install Docker

#### Windows
1. Download Docker Desktop from https://www.docker.com/products/docker-desktop/
2. Run the installer and follow the setup wizard
3. Enable WSL2 integration when prompted
4. Restart your computer

#### macOS
1. Download Docker Desktop from https://www.docker.com/products/docker-desktop/
2. Drag Docker.app to your Applications folder
3. Launch Docker Desktop from Applications
4. Complete the onboarding process

#### Linux (Ubuntu/Debian)
```bash
# Update package index
sudo apt-get update

# Install required packages
sudo apt-get install ca-certificates curl gnupg lsb-release

# Add Docker's official GPG key
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

# Set up repository
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker Engine
sudo apt-get update
sudo apt-get install docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Start Docker service
sudo systemctl start docker
sudo systemctl enable docker

# Add your user to docker group (optional, to run without sudo)
sudo usermod -aG docker $USER
```

### Step 2: Verify Docker Installation
```bash
# Check Docker version
docker --version
docker-compose --version

# Test Docker installation
docker run hello-world
```

### Step 3: Download and Run the Application

1. **Extract the project files** to your desired directory
2. **Navigate to the project directory:**
   ```bash
   cd capstone-project-25t2-3900-t09a-apple
   ```

3. **Build and start the application:**
   ```bash
   docker-compose up --build
   ```

4. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

### Step 4: Stop the Application
```bash
# Stop the containers (Ctrl+C in the terminal where docker-compose is running)
# Or run this command in the project directory:
docker-compose down
```

---

## Manual Installation

If you prefer not to use Docker, you can install the application components manually.

### Step 1: Install Node.js

#### Windows
1. Download Node.js from https://nodejs.org/
2. Run the installer (.msi file)
3. Follow the installation wizard
4. Verify installation: Open Command Prompt and run `node --version`

#### macOS
```bash
# Using Homebrew (recommended)
brew install node

# Or download from https://nodejs.org/
```

#### Linux
```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# CentOS/RHEL
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs
```

### Step 2: Install Python

#### Windows
1. Download Python from https://python.org/downloads/
2. Run the installer
3. **Important:** Check "Add Python to PATH" during installation
4. Verify installation: Open Command Prompt and run `python --version`

#### macOS
```bash
# Using Homebrew (recommended)
brew install python@3.10

# Or download from https://python.org/downloads/
```

#### Linux
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install python3.10 python3.10-venv python3-pip

# CentOS/RHEL
sudo yum install python39 python39-pip python39-venv
```

### Step 3: Setup Backend

1. **Navigate to the project directory:**
   ```bash
   cd capstone-project-25t2-3900-t09a-apple
   ```

2. **Create a Python virtual environment:**
   ```bash
   python3 -m venv venv
   ```

3. **Activate the virtual environment:**
   ```bash
   # macOS/Linux
   source venv/bin/activate
   
   # Windows
   venv\Scripts\activate
   ```

4. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

5. **Start the backend server:**
   ```bash
   python3 main.py
   ```

The backend will be available at http://localhost:8000

### Step 4: Setup Frontend

1. **Open a new terminal and navigate to the frontend directory:**
   ```bash
   cd capstone-project-25t2-3900-t09a-apple/frontend
   ```

2. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

3. **Start the frontend development server:**
   ```bash
   npm start
   ```

The frontend will be available at http://localhost:3000

---

## Configuration

### Environment Variables

The application uses the following default configurations that can be customized:

#### Backend Configuration
- **Database:** SQLite (file: `escape_room.db`)
- **Port:** 8000
- **Host:** 0.0.0.0 (Docker) / 127.0.0.1 (Manual)

#### Frontend Configuration
- **API Base URL:** http://localhost:8000 (automatically configured)
- **Port:** 3000

### Customizing Configuration

To modify the default settings, you can:

1. **Backend:** Edit `main.py` or create environment variables
2. **Frontend:** Modify `src/utils/api.js` for API endpoint configuration

---

## Testing the Installation

### 1. Verify Services are Running

#### Docker Installation:
```bash
# Check running containers
docker-compose ps

# You should see:
# - frontend container (port 3000)
# - backend container (port 8000)
```

#### Manual Installation:
- Backend: Visit http://localhost:8000/docs (should show API documentation)
- Frontend: Visit http://localhost:3000 (should show the application login page)

### 2. Test Basic Functionality

1. **Open the application:** http://localhost:3000
2. **Register a new account:**
   - Click "Sign Up"
   - Fill in the required fields
   - Click "Create Account"
3. **Login:**
   - Use your registered credentials
   - You should be redirected to the dashboard
4. **Create a room:**
   - Click "Create New Game"
   - Upload a background image
   - Add some hotspots and puzzles
   - Save the room

### 3. Run Test Suite

#### Backend Tests:
```bash
# For Docker installation
docker-compose exec backend python3 -m pytest backend/tests/ -v

# For manual installation
python3 -m pytest backend/tests/ -v
```

#### Frontend Tests:
```bash
# For Docker installation
docker-compose exec frontend npm test -- --watchAll=false

# For manual installation
cd frontend
npm test -- --watchAll=false
```

---

## Troubleshooting

### Common Issues

#### 1. Port Already in Use
**Error:** "Port 3000/8000 is already in use"
**Solution:**
```bash
# Find and kill process using the port
# macOS/Linux
lsof -ti:3000 | xargs kill -9
lsof -ti:8000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

#### 2. Docker Build Fails
**Error:** Docker build errors
**Solutions:**
- Ensure Docker is running: `docker info`
- Clear Docker cache: `docker system prune -a`
- Restart Docker Desktop
- Check available disk space

#### 3. Permission Denied (Linux)
**Error:** "Permission denied" when running Docker commands
**Solution:**
```bash
# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Or run with sudo
sudo docker-compose up --build
```

#### 4. Node Modules Installation Fails
**Error:** npm install errors
**Solutions:**
```bash
# Clear npm cache
npm cache clean --force

# Remove node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Use a different registry if needed
npm install --registry https://registry.npmjs.org/
```

#### 5. Python Dependencies Installation Fails
**Error:** pip install errors
**Solutions:**
```bash
# Upgrade pip
python3 -m pip install --upgrade pip

# Use a different index
pip install -r requirements.txt -i https://pypi.org/simple/

# Install specific problematic packages individually
pip install <package-name>
```

### Performance Issues

#### Slow Startup
- Ensure adequate RAM (4GB minimum)
- Close unnecessary applications
- Use SSD storage if available

#### High Memory Usage
- Reduce Docker memory allocation in Docker Desktop settings
- Close other browser tabs
- Monitor system resources with `htop` (Linux/macOS) or Task Manager (Windows)

### Getting Help

If you encounter issues not covered in this manual:

1. Check the project README.md for additional information
2. Review the Docker and application logs:
   ```bash
   # Docker logs
   docker-compose logs backend
   docker-compose logs frontend
   
   # Manual installation logs
   # Check terminal outputs for error messages
   ```
3. Verify all prerequisites are installed correctly
4. Try the alternative installation method (Docker vs Manual)

---

## Production Deployment

For production deployment, additional considerations are needed:

### Security
- Change default database location and credentials
- Use environment variables for sensitive configuration
- Enable HTTPS with proper SSL certificates
- Implement proper authentication and authorization

### Performance
- Use production-ready database (PostgreSQL recommended)
- Configure reverse proxy (nginx)
- Enable caching
- Optimize Docker images for production

### Monitoring
- Set up logging and monitoring
- Configure health checks
- Implement backup strategies

---

## Conclusion

This installation manual provides comprehensive instructions for setting up the Digital Escape Room Platform. The Docker installation method is recommended for most users as it provides a consistent environment and easier setup process.

For additional support or questions about the installation process, refer to the project documentation or contact the development team.

**Installation completed successfully!** You can now start creating and playing digital escape rooms.
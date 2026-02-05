#!/bin/bash

# Nexus Stock Analysis Platform - Startup Script
# This script starts all three services: Python Engine, Node Gateway, React Frontend

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}"
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║                                                           ║"
echo "║     ███╗   ██╗███████╗██╗  ██╗██╗   ██╗███████╗          ║"
echo "║     ████╗  ██║██╔════╝╚██╗██╔╝██║   ██║██╔════╝          ║"
echo "║     ██╔██╗ ██║█████╗   ╚███╔╝ ██║   ██║███████╗          ║"
echo "║     ██║╚██╗██║██╔══╝   ██╔██╗ ██║   ██║╚════██║          ║"
echo "║     ██║ ╚████║███████╗██╔╝ ██╗╚██████╔╝███████║          ║"
echo "║     ╚═╝  ╚═══╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝          ║"
echo "║                                                           ║"
echo "║           Stock Analysis Platform v0.2.0                  ║"
echo "║                                                           ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Check for required tools
echo -e "${YELLOW}Checking dependencies...${NC}"

if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed${NC}"
    exit 1
fi

if ! command -v python3 &> /dev/null; then
    echo -e "${RED}Error: Python 3 is not installed${NC}"
    exit 1
fi

if ! command -v pip &> /dev/null && ! command -v pip3 &> /dev/null; then
    echo -e "${RED}Error: pip is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ All dependencies found${NC}"

# Install function
install_deps() {
    echo -e "\n${YELLOW}Installing dependencies...${NC}"
    
    # Root dependencies (concurrently)
    echo -e "${BLUE}[1/4] Installing root dependencies...${NC}"
    npm install --silent
    
    # API Gateway
    echo -e "${BLUE}[2/4] Installing API Gateway dependencies...${NC}"
    cd api-gateway && npm install --silent && cd ..
    
    # Frontend
    echo -e "${BLUE}[3/4] Installing Frontend dependencies...${NC}"
    cd frontend && npm install --silent && cd ..
    
    # Python Analysis Engine
    echo -e "${BLUE}[4/4] Installing Python Analysis Engine...${NC}"
    cd analysis-engine && pip install -e . --quiet && cd ..
    
    echo -e "${GREEN}✓ All dependencies installed${NC}"
}

# Check if node_modules exist, if not install
if [ ! -d "node_modules" ] || [ ! -d "api-gateway/node_modules" ] || [ ! -d "frontend/node_modules" ]; then
    install_deps
fi

# Start all services
echo -e "\n${CYAN}Starting Nexus services...${NC}"
echo -e "${BLUE}  • Analysis Engine (Python/FastAPI) → http://localhost:8000${NC}"
echo -e "${GREEN}  • API Gateway (Node.js/Express)    → http://localhost:3000${NC}"
echo -e "${MAGENTA}  • Frontend (React/Vite)            → http://localhost:5173${NC}"
echo ""
echo -e "${YELLOW}Press Ctrl+C to stop all services${NC}"
echo ""

# Run with concurrently
npm run start

# InvestIQ - AI Investment Research Agent

InvestIQ is a comprehensive AI-powered investment research application. It utilizes modern AI models and real-time financial APIs to analyze stocks, determine key drivers, and provide investment verdicts with deep reasoning. 

The project is split into a robust Node.js backend (using LangGraph for the AI agent) and a modern React frontend (built with Vite).

## Features
- **Real-Time Financial Data**: Fetches quotes, company profiles, and metrics from Finnhub and Yahoo Finance.
- **Deep AI Analysis**: Leverages Google Gemini and Groq (Llama 3) for deep reasoning and fast inference.
- **Agentic Workflow**: Uses LangGraph to orchestrate complex research workflows.
- **Interactive UI**: Clean, responsive frontend built with React, Vite, and TailwindCSS (with Recharts for charting).

## Prerequisites

Before starting, ensure you have the following installed:
- [Node.js](https://nodejs.org/en/) (v18 or higher)
- [PostgreSQL](https://www.postgresql.org/)

You will also need API keys for the following services:
- **Finnhub**: Free API for real-time market data & news. ([Get it here](https://finnhub.io/register))
- **Groq**: Free API for lightning-fast Llama 3 inference. ([Get it here](https://console.groq.com/))
- **Google Gemini**: Free API for deep reasoning. ([Get it here](https://aistudio.google.com/apikey))

## Setup Instructions

### 1. Database Setup

1. Start your local PostgreSQL server.
2. Create a new database named `investiq`.
   ```bash
   createdb investiq
   ```

### 2. Backend Setup (Server)

1. Navigate to the `server` directory:
   ```bash
   cd server
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   Copy `.env.example` to `.env` and fill in your actual database credentials and API keys.
   ```bash
   cp .env.example .env
   ```
4. Initialize the database schema:
   ```bash
   npm run db:init
   ```
5. Start the backend server (runs on port 3001 by default):
   ```bash
   # For Development
   npm run dev
   
   # For Production
   npm start
   ```

### 3. Frontend Setup (Client)

1. Open a new terminal and navigate to the `client` directory:
   ```bash
   cd client
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   Copy `.env.example` to `.env`.
   ```bash
   cp .env.example .env
   ```
4. Start the frontend development server:
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:5173`.

## Production Build

To build the client for production, navigate to the `client` directory and run:
```bash
npm run build
```
This will generate optimized static assets in the `client/dist` directory.

## Testing

The backend includes a comprehensive test suite using Vitest.
To run the tests:
```bash
cd server
npm test
```

## License

MIT License

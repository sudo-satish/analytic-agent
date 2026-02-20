# Analytics Bot

This is a Node.js application that provides an analytics bot interface using LangChain, OpenAI, and MongoDB.

## Prerequisites

- [Node.js](https://nodejs.org/) (v16 or higher recommended)
- [Docker](https://www.docker.com/) and Docker Compose (for running MongoDB locally)
- An OpenAI API Key

## Local Setup

### 1. Install dependencies

Run the following command to install the required Node.js packages:

```bash
npm install
```

### 2. Set up environment variables

Copy the provided `.env.example` file to create your own `.env` file:

```bash
cp .env.example .env
```

Open the `.env` file and replace the placeholder values with your actual configuration:
- `MONGO_URI`: The connection string for your MongoDB database (defaults to the local Docker setup).
- `OPENAI_API_KEY`: Your OpenAI API key.

### 3. Start the MongoDB Database

Start the local MongoDB instance using Docker Compose:

```bash
docker-compose up -d
```

### 4. Run the application

To start the application in development mode (using nodemon for hot-reloading):

```bash
npm run dev
```

The application will start, connect to the MongoDB instance, and be ready to process analytics queries.

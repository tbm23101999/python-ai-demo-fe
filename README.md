# AI Chat Frontend

Frontend application for the AI Chat platform built with Next.js, React, TypeScript, and Tailwind CSS.

## Requirements

- Node.js 20+ (recommended)
- npm, yarn, pnpm, or bun
- Running backend API

## Project Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd <repository-name>
```

### 2. Install Dependencies

Using npm:

```bash
npm install
```

Using yarn:

```bash
yarn install
```

Using pnpm:

```bash
pnpm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Example:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Running the Application

Start the development server:

```bash
npm run dev
```

Application will be available at:

```text
http://localhost:3000
```

## Build for Production

```bash
npm run build
```

Run the production build:

```bash
npm run start
```

## Linting

```bash
npm run lint
```

## Environment Variables

| Variable            | Description          |
| ------------------- | -------------------- |
| NEXT_PUBLIC_API_URL | Backend API base URL |

## Features

### Authentication

- User registration
- User login
- JWT-based authentication
- Protected routes

### Chat

- Create new chat sessions
- Chat with AI assistant
- View chat history
- Persist conversations

### Future Enhancements

- Multiple chat conversations
- Chat management
- User profile management
- Conversation search
- File uploads
- AI model selection

## Project Structure

```text
.
├── public/
├── src/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   ├── lib/
│   ├── types/
│   └── utils/
├── .env.local
├── next.config.ts
├── package.json
└── README.md
```

## Backend Integration

The frontend expects the backend API to be running.

Default backend URL:

```text
http://localhost:8000
```

Example API endpoints:

```text
POST /auth/register
POST /auth/login
GET  /chats
POST /chats
POST /chats/{chat_id}/messages
```

## Development Workflow

Install a new package:

```bash
npm install <package-name>
```

Start development server:

```bash
npm run dev
```

Build project:

```bash
npm run build
```

Run linting:

```bash
npm run lint
```

## Notes

- Never commit `.env.local` files.
- Ensure the backend API is running before using the chat features.
- Update `NEXT_PUBLIC_API_URL` when connecting to staging or production environments.

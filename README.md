# Doc Intel SaaS
Integration of Clerk for login and a RAG system to allow for an AI chat that can accurately retrieve/answer. Database on Supabase allows user to go back to chats and continue after closing browser or logging out.

A full-stack, AI-powered document intelligence application that allows users to upload PDFs, extract text, and chat directly with their documents using Large Language Models and Vector Search.

<img width="1852" height="925" alt="image" src="https://github.com/user-attachments/assets/2d5a13d7-6802-4eb3-b607-3457374e85de" />

Persistent memory chats shown on left side bar. RAG system only provides answers when information is present in the provided pdf.

**MAX 4.5MB pdf file size**

## 🚀 Features

*   **Secure Authentication:** User login and management powered by Clerk.
*   **Document Upload & Parsing:** Upload PDF documents (up to 10MB) with automatic text extraction.
*   **Vector Search (RAG):** Documents are chunked, embedded, and stored in a vector database for semantic retrieval.
*   **Streaming AI Chat:** Real-time, responsive chat interface that grounds answers strictly in the uploaded document's context.
*   **Conversation Memory:** Maintains chat history for individual documents.

## 🛠️ Tech Stack

*   **Framework:** Next.js (App Router)
*   **Language:** TypeScript
*   **Styling:** Tailwind CSS
*   **Database:** PostgreSQL (via Supabase)
*   **ORM:** Prisma
*   **Authentication:** Clerk
*   **AI / LLM:** Google Gemini API (or OpenAI)
*   **Deployment:** Vercel

## ⚙️ Local Setup

**1. Clone the repository**
git clone [https://github.com/Dennis-Chin/ai-doc-intelligence-chat.git](https://github.com/Dennis-Chin/ai-doc-intelligence-chat.git)
cd ai-doc-intelligence-chat

**2. Install dependencies**
npm install

**3. Configure environment variables**
Create a .env.local file in the root directory and add the following keys:
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key

DATABASE_URL=your_supabase_connection_string
DIRECT_URL=your_supabase_direct_url

GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key

**4. Initialize the database**
Generate the Prisma client and push the schema to your database:
npx prisma generate
npx prisma db push

**5. Start the development server**
npm run dev

⚠️ Current Limitations
File Size: Maximum file upload size is currently limited to 4.5MB.

Text Extraction: The parser extracts digital text only. It does not currently perform Optical Character Recognition (OCR) on scanned images or handwritten documents.
```bash

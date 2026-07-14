import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type OpenAIMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

async function generateReply(messages: OpenAIMessage[]) {
  if (!process.env.OPENAI_API_KEY) {
    const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");
    return `I saved your context. Add OPENAI_API_KEY to .env.local and I can answer with the configured model. Last note: "${lastUserMessage?.content ?? ""}"`;
  }

 const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      messages,
      temperature: 0.4,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed with ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  return data.choices?.[0]?.message?.content?.trim() ?? "I could not produce a reply.";
}

// export async function POST(request: Request) {
//   const user = await getCurrentUser();
//   if (!user) {
//     return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
//   }

//   const body = (await request.json().catch(() => null)) as {
//     conversationId?: string;
//     message?: string;
//     messages?: OpenAIMessage[];
//   } | null;

//   const conversationId = body?.conversationId;
//   const content = body?.message?.trim();

//   if (!conversationId || !content) {
//     return NextResponse.json({ error: "A conversation and message are required." }, { status: 400 });
//   }

//   if (user.id === "demo-user") {
//     const prompt: OpenAIMessage[] = [
//       {
//         role: "system",
//         content:
//           "You are a concise assistant in demo mode. Use the provided recent messages as context.",
//       },
//       ...(body?.messages ?? []).map((message) => ({
//         role: message.role,
//         content: message.content,
//       })),
//     ];

//     const replyText = await generateReply(prompt);
//     return NextResponse.json({
//       userMessageId: `demo-user-${Date.now()}`,
//       reply: {
//         id: `demo-assistant-${Date.now()}`,
//         role: "assistant",
//         content: replyText,
//       },
//     });
//   }

//   const conversation = await prisma.conversation.findFirst({
//     where: { id: conversationId, userId: user.id },
//     include: {
//       messages: {
//         orderBy: { createdAt: "asc" },
//         take: 20,
//       },
//     },
//   });

//   if (!conversation) {
//     return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
//   }

//   const userMessage = await prisma.message.create({
//     data: {
//       conversationId,
//       role: "user",
//       content,
//     },
//   });

//   const prompt: OpenAIMessage[] = [
//     {
//       role: "system",
//       content:
//         "You are a concise assistant. Use the conversation history as working context and clearly separate facts from assumptions.",
//     },
//     ...conversation.messages.map((message) => ({
//       role: message.role,
//       content: message.content,
//     })),
//     { role: "user", content },
//   ];

//   try {
//     const replyText = await generateReply(prompt);
//     const reply = await prisma.message.create({
//       data: {
//         conversationId,
//         role: "assistant",
//         content: replyText,
//       },
//     });

//     await prisma.conversation.update({
//       where: { id: conversationId },
//       data: { title: content.slice(0, 60) || conversation.title },
//     });

//     return NextResponse.json({
//       userMessageId: userMessage.id,
//       reply: {
//         id: reply.id,
//         role: reply.role,
//         content: reply.content,
//       },
//     });
//   }  catch (error) {
//     console.error("OpenAI Error:", error); // <-- Add this line to reveal the real error!
//     return NextResponse.json(
//       { error: "The AI provider could not be reached. Your message was still saved." },
//       { status: 502 },
//     );
//   }
// }
export async function POST(request: Request) {
  try {
    // 1. Authenticate the user securely
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
    }

    const body = await request.json();
    const { conversationId, message, messages } = body;

    if (!conversationId || !message) {
      return NextResponse.json({ error: "A conversationId and message are required." }, { status: 400 });
    }

    // ---------------------------------------------------------
    // STEP 1: MANAGE CONVERSATION & SAVE USER MESSAGE
    // ---------------------------------------------------------
    // Check if this conversation already exists. If not, create it.
    let conversation = await prisma.conversation.findUnique({
      where: { id: conversationId }
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          id: conversationId, // Use the ID passed from the frontend (crypto.randomUUID)
          userId: user.id,
          title: message.slice(0, 50) + "...", // Auto-generate a title from the first message
        }
      });
    }

    // Save the user's actual message to the database
    const userDbMessage = await prisma.message.create({
      data: {
        conversationId,
        role: "user",
        content: message.trim(),
      }
    });

    // ---------------------------------------------------------
    // STEP 2: VECTOR SIMILARITY SEARCH (The RAG Context)
    // ---------------------------------------------------------
    const embedRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "models/gemini-embedding-2",
          content: { parts: [{ text: message }] }
        }),
      }
    );
    
    if (!embedRes.ok) throw new Error("Failed to embed question");
    const embedData = await embedRes.json();
    const questionVector = embedData.embedding.values;
    const vectorString = JSON.stringify(questionVector);

    // Search ONLY this specific user's portfolio chunks
    const matches: any[] = await prisma.$queryRaw`
      SELECT content 
      FROM "CandidateDocument" 
      WHERE "userId" = ${user.id} 
      ORDER BY embedding <=> ${vectorString}::vector 
      LIMIT 3
    `;

    const contextText = matches.map((m) => m.content).join("\n\n---\n\n");

    // ---------------------------------------------------------
    // STEP 3: CALL THE LLM WITH CONTEXT
    // ---------------------------------------------------------
    // Assemble the prompt. We inject the vector context directly into the System Prompt.
    const prompt = [
      {
        role: "system",
        content: `You are an expert technical interviewer. Use the candidate's resume context below to formulate highly relevant questions or evaluate their answers. \n\nCandidate Context:\n${contextText || "No context provided."}`
      },
      // Include the recent chat history so the AI remembers the flow of the conversation
      ...(messages || []).map((msg: any) => ({
        role: msg.role,
        content: msg.content,
      })),
    ];

    // Call your LLM generation function here (Groq/OpenAI)
    // const replyText = await generateReply(prompt);
    
    // --> Placeholder for testing until your LLM is wired up:
const replyText = await generateReply(prompt);
    // ---------------------------------------------------------
    // STEP 4: SAVE ASSISTANT MESSAGE & RETURN
    // ---------------------------------------------------------
    const assistantDbMessage = await prisma.message.create({
      data: {
        conversationId,
        role: "assistant",
        content: replyText,
      }
    });

    return NextResponse.json({
      userMessageId: userDbMessage.id,
      reply: {
        id: assistantDbMessage.id,
        role: "assistant",
        content: replyText,
      }
    });

  } catch (error) {
    console.error("Chat API Error:", error);
    return NextResponse.json(
      { error: "An internal server error occurred." },
      { status: 500 }
    );
  }
}


import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { content } = await request.json();

    if (!content || content.trim().length < 10) {
      return NextResponse.json({ error: "Please provide a more detailed resume or bio." }, { status: 400 });
    }

    // ---------------------------------------------------------
    // STEP 1: THE CHUNKING ALGORITHM
    // ---------------------------------------------------------
    // Split the text wherever there is a double line-break (paragraphs/sections)
    // Then trim whitespace and filter out any chunks that are too small to be useful (under 20 characters)
    const rawChunks = content
      .split(/\n\n+/)
      .map((chunk: string) => chunk.trim())
      .filter((chunk: string) => chunk.length > 20);

    if (rawChunks.length === 0) {
      return NextResponse.json({ error: "Could not extract valid text chunks." }, { status: 400 });
    }

    // ---------------------------------------------------------
    // STEP 2: BATCH VECTORIZATION
    // ---------------------------------------------------------
    const processedChunks = [];

    // Loop through each chunk and get its mathematical vector from Gemini
    for (const chunk of rawChunks) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "models/gemini-embedding-2",
            content: { parts: [{ text: chunk }] },
            outputDimensionality: 768

          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Gemini Embedding failed for a chunk: ${await response.text()}`);
      }

      const data = await response.json();
      
      processedChunks.push({
        text: chunk,
        vectorString: JSON.stringify(data.embedding.values) // Format for pgvector instantly
      });
    }

    // ---------------------------------------------------------
    // STEP 3: DATABASE INJECTION
    // ---------------------------------------------------------
    // Clear out the old data so we start fresh for this interview session
    await prisma.$executeRaw`TRUNCATE TABLE "CandidateDocument"`;

    // Insert each chunk as its own independent row in the database
    for (const item of processedChunks) {
      await prisma.$executeRaw`
        INSERT INTO "CandidateDocument" ("id", "content", "embedding", "createdAt") 
        VALUES (
          gen_random_uuid()::text, 
          ${item.text}, 
          ${item.vectorString}::vector, 
          NOW()
        )
      `;
    }

    return NextResponse.json({ 
      success: true, 
      message: `Profile ingested successfully! Created ${processedChunks.length} distinct knowledge chunks.` 
    });

  } catch (error: any) {
    console.error("Ingestion Error:", error);
    return NextResponse.json({ error: error.message || "Failed to process profile." }, { status: 500 });
  }
}
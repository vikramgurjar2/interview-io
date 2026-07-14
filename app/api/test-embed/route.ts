import { NextResponse } from "next/server";

export async function GET() {
  const textToEmbed = "A software engineer specializing in backend systems.";

  try {
    // 1. Updated to point to the active gemini-embedding-2 model
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "models/gemini-embedding-2",
          content: {
            parts: [{ text: textToEmbed }]
          }
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini API Error:", errorText);
      return NextResponse.json(
        { failed: true, status: response.status, reason: errorText }, 
        { status: 400 }
      );
    }

    const data = await response.json();
    
    // Extract the vector from Gemini's native response structure
    const vector = data.embedding.values;

    return NextResponse.json({
      originalText: textToEmbed,
      dimensions: vector.length, 
      firstFiveNumbers: vector.slice(0, 5), 
      fullVectorPreview: `[${vector[0]}, ${vector[1]}, ${vector[2]} ... and ${vector.length - 3} more numbers]`
    });

  } catch (error: any) {
    console.error("Embedding Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
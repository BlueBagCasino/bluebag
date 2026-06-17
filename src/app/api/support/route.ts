import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { email, message } = await req.json();

    if (!email || !message) {
      return NextResponse.json({ error: "Email and message are required" }, { status: 400 });
    }

    const discordWebhookUrl = "https://discord.com/api/webhooks/1516853342993907923/N8zYBaLLcjlXWolYNQM9oS2y81MHhNiQ8uuOlZWyBKUkGpQkSPJdxvA6_klBWoHKHYt5";

    const discordPayload = {
      embeds: [
        {
          title: "New Live Support Request",
          color: 65280, // Green
          fields: [
            { name: "Email", value: email, inline: true },
            { name: "Message", value: message }
          ],
          timestamp: new Date().toISOString()
        }
      ]
    };

    const response = await fetch(discordWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(discordPayload)
    });

    if (!response.ok) {
      throw new Error(`Discord API error: ${response.status}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Support API error:", error);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}

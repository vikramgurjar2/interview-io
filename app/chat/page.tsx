import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ChatClient from "./chat-client";

export default async function ChatPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.id === "demo-user") {
    return (
      <main className="chat-page">
        <header className="topbar">
          <div>
            <div className="brand">Context Chat</div>
            {/* <div className="muted">{user.email} · demo mode</div> */}
          </div>
          <form action="/api/logout" method="post">
  <button className="btn-signout" type="submit">
    Sign out
  </button>
</form>
        </header>
        <ChatClient
          conversationId="demo"
          initialMessages={[
            {
              id: "demo-welcome",
              role: "assistant",
              content:
                "Demo mode is active because PostgreSQL is not configured yet. You can still try the chat flow; add your real DATABASE_URL to persist messages.",
            },
          ]}
        />
      </main>
    );
  }

  let conversation = await prisma.conversation.findFirst({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });

  conversation ??= await prisma.conversation.create({
    data: {
      userId: user.id,
      title: "First chat",
      messages: {
        create: {
          role: "assistant",
          content:
            "Hi. Give me a goal, a few notes, or a chunk of context, and I will keep the thread in mind as we work.",
        },
      },
    },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });

  return (
    <main className="chat-page">
      <header className="topbar">
        <div>
          <div className="brand">Context Chat</div>
          {/* <div className="muted">{user.email}</div> */}
        </div>
        <form action="/api/logout" method="post">
          <button className="btn-signout" type="submit">
            Sign out
          </button>
        </form>
      </header>
      <ChatClient
        conversationId={conversation.id}
        initialMessages={conversation.messages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
        }))}
      />
    </main>
  );
}

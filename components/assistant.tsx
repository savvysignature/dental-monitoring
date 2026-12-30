"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import type { Patient } from "@/data/patients";
import { answer, questions, type Command } from "@/lib/assistant";

export function Assistant({ patient, onCommand }: { patient: Patient; onCommand: (command: Command) => void }) {
  const [talk, setTalk] = useState<{ from: "you" | "portal"; text: string }[]>([]);
  const [text, setText] = useState("");
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [talk]);

  function ask(question: string) {
    if (!question.trim()) return;
    const reply = answer(question, patient);
    setTalk((t) => [...t, { from: "you", text: question.trim() }, { from: "portal", text: reply.text }]);
    setText("");
    if (reply.command) onCommand(reply.command);
  }

  return (
    <section className="card assistant" aria-labelledby="assistant-title">
      <h2 id="assistant-title">Portal assistant</h2>
      <p>Fixed demo answers, not AI</p>
      <div className="talk" ref={log} role="log" aria-label="Conversation" tabIndex={0}>
        <p className="portal-says">Ask about {patient.name.split(" ")[0]}. I can also move the 3D model for you.</p>
        {talk.map((t, i) => <p key={i} className={t.from === "you" ? "you-say" : "portal-says"}>{t.text}</p>)}
      </div>
      <div className="asks">{questions.map((q) => <button key={q} type="button" onClick={() => ask(q)}>{q}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Your question" placeholder="Ask, or type a tooth number" />
        <button type="submit" className="button">Send<Icon name="send" /></button>
      </form>
    </section>
  );
}

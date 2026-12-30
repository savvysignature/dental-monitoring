"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { usePortal } from "@/components/portal-state";
import type { Patient } from "@/data/patients";
import { photosOf } from "@/lib/samples";

export function Note({ id, empty, label }: { id: string; empty: string; label: string }) {
  const { notes, setNote } = usePortal();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  if (!editing) {
    return (
      <div className="note">
        {notes[id] && <span>{notes[id]}</span>}
        <button type="button" onClick={() => { setText(notes[id] ?? ""); setEditing(true); }}>{notes[id] ? "Edit" : empty}</button>
      </div>
    );
  }
  return (
    <form className="note" onSubmit={(e) => { e.preventDefault(); setNote(id, text.trim()); setEditing(false); }}>
      <input autoFocus aria-label={label} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setEditing(false); } }} />
      <button type="submit">Save</button>
    </form>
  );
}

/** The patient's latest photo set, each with its own note. */
export function Attachments({ patient }: { patient: Patient }) {
  const photos = photosOf(patient);
  if (!photos.length) return <p className="quiet">No photos yet.</p>;
  return (
    <ul className="files">
      {photos.map((p) => (
        <li key={p.id}>
          <img src={p.now} alt={`${p.label} view of ${patient.name}’s teeth`} width="1500" height="900" loading="lazy" decoding="async" />
          <div><Icon name="image" /><div><b>{p.label} view</b><Note id={`${patient.id}/${p.id}`} empty="Add a note" label={`Note for the ${p.label.toLowerCase()} view`} /></div></div>
        </li>
      ))}
    </ul>
  );
}

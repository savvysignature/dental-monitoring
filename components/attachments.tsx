"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { usePortal } from "@/components/portal-state";
import { usePhotos } from "@/components/use-photos";
import type { Patient } from "@/data/patients";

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
  const { photos, failed } = usePhotos(patient);
  if (!photos.length) return <p className="quiet" role="status">{failed ? "The photos could not be drawn in this browser." : "Preparing the photos"}</p>;
  return (
    <ul className="files">
      {photos.map((p) => (
        <li key={p.id}>
          {/* Drawn in the browser, so there is no file for next/image to serve. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.now} alt={`${p.label} view of ${patient.name}’s teeth`} />
          <div><Icon name="image" /><div><b>{p.label} view</b><Note id={`${patient.id}/${p.id}`} empty="Add a note" label={`Note for the ${p.label.toLowerCase()} view`} /></div></div>
        </li>
      ))}
    </ul>
  );
}

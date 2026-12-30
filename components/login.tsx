"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icon";
import surgery from "@/public/images/surgery.webp";

// shortcut: this only opens the demo and protects nothing, add real sign-in before any real data.
const demo = { email: "dentist@demo.example", password: "demo-smile" };

export function Login() {
  const router = useRouter();
  const [email, setEmail] = useState(demo.email);
  const [password, setPassword] = useState(demo.password);
  const [visible, setVisible] = useState(false);
  const [wrong, setWrong] = useState(false);

  return (
    <main className="login">
      <div className="login-show">
        <Image src={surgery} alt="" fill sizes="(max-width: 60rem) 100vw, 60vw" placeholder="blur" preload />
        <div><p>Every patient, scan and X-ray in one place.</p><span>Built for busy dental teams.</span></div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (email.trim().toLowerCase() === demo.email && password === demo.password) router.push("/dashboard"); else setWrong(true); }}>
        <p className="brand"><span><Icon name="tooth" /></span><b>Savvy<small>Dental Portal</small></b></p>
        <h1>Sign in</h1>
        <p>This is a demo with made-up patients. The details are filled in for you.</p>
        <label>Email<input type="email" required autoComplete="off" value={email} onChange={(e) => { setEmail(e.target.value); setWrong(false); }} /></label>
        <label>Password<span><input type={visible ? "text" : "password"} required autoComplete="off" value={password} onChange={(e) => { setPassword(e.target.value); setWrong(false); }} /><button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button></span></label>
        {wrong && <p role="alert" className="problem">Those are not the demo details. <button type="button" onClick={() => { setEmail(demo.email); setPassword(demo.password); setWrong(false); }}>Fill them in again</button></p>}
        <button type="submit" className="button wide">Sign in</button>
        <small>Not for clinical use. Do not enter real patient details.</small>
      </form>
    </main>
  );
}

// Saves the pictures drawn by /bake into the project, so the portal can show plain image files.
// Run this, open http://localhost:3000/bake with "npm run dev", and press the button.
import { createServer } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

createServer(async (request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "http://localhost:3000");
  response.setHeader("Access-Control-Allow-Methods", "PUT");
  response.setHeader("Access-Control-Allow-Headers", "content-type");
  if (request.method === "OPTIONS") return response.end();
  const name = decodeURIComponent(request.url.slice(1));
  // Only the picture folders and the index can be written.
  if (request.method !== "PUT" || !/^(samples\.json|(photos|teeth|xrays)\/[\w-]+(\/[\w-]+)?\.webp)$/.test(name)) { response.statusCode = 400; return response.end(); }
  const parts = [];
  for await (const part of request) parts.push(part);
  const path = name === "samples.json" ? "data/samples.json" : join("public/samples", name);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, Buffer.concat(parts));
  console.log(path);
  response.end();
}).listen(4545, "127.0.0.1", () => console.log("Ready: open http://localhost:3000/bake"));

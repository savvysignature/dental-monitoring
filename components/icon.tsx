const paths = {
  dashboard: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z",
  patients: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0",
  review: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8",
  xray: "M4 4h16v16H4zM12 7v10M8.5 9.5c2-1 5-1 7 0M8.5 12.5c2-1 5-1 7 0M8.5 15.5c2-1 5-1 7 0",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16v4M17 18h4",
  implant: "M9 3h6v4H9zM10 7v3M14 7v3M8 10h8l-1 3H9zM9.5 13l.5 3h4l.5-3M10.5 16l1.5 5 1.5-5",
  gum: "M3 8c4 4 5-1 9 1s5 3 9-1v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z",
  plan: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5",
  message: "M4 5h16v11H11l-5 4v-4H4zM8 9.5h8M8 12.5h5",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  box: "M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9M8 6l8 4",
  chart: "M4 20V4M4 20h16M8.5 16v-4M13 16V8M17.5 16v-6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  phone: "M6 3h3l2 5-2.500 1.500a12 12 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z",
  exit: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5",
  bell: "M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0",
  add: "M12 5v14M5 12h14",
  upload: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4",
  open: "M4 9c3-4 13-4 16 0-3 2-13 2-16 0zM5 15c3 5 11 5 14 0-3-1-11-1-14 0z",
  reset: "M4 12a8 8 0 1 0 3-6.2M4 4v4h4",
  plus: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5M11 8v6M8 11h6",
  minus: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5M8 11h6",
  tooth: "M7 3c-4 0-4 5-3 8 1 4 1 10 3 10s1-7 5-7 3 7 5 7 2-6 3-10c1-3 1-8-3-8-2 0-3 1-5 1S9 3 7 3z",
  bite: "M4 7h16M4 17h16M7 7v3M12 7v4M17 7v3M7 17v-3M12 17v-4M17 17v-3",
  mesh: "M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16",
  cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  send: "M4 12l16-8-5 16-3-7z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2",
  edit: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3",
  close: "M6 6l12 12M18 6L6 18",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01",
  note: "M5 4h14v11l-5 5H5zM14 20v-5h5M9 9h6M9 12h4",
  ruler: "M3 15L15 3l6 6L9 21zM7 11l2 2M10 8l3 3M13 5l2 2",
  hand: "M8 12V5.8a1.6 1.6 0 0 1 3.2 0V11M11.2 10.5V4.3a1.6 1.6 0 0 1 3.2 0V11M14.4 11V5.8a1.6 1.6 0 0 1 3.2 0V15c0 4-2.4 6.5-6 6.5-3 0-4.500-1.500-6-4.200l-2.300-4.200a1.500 1.500 0 0 1 2.500-1.600L8 14.200",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7",
  contrast: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18M12 3a9 9 0 0 1 0 18",
  invert: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18M12 7l6-1M12 12h9M12 17l6 1",
  clinic: "M5 21V6l7-3 7 3v15M3 21h18M12 8v5M9.5 10.5h5M10 21v-4h4v4",
};
export type IconName = keyof typeof paths;

export function Icon({ name }: { name: IconName }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
}

/** Initials in a steady colour, so the same person always looks the same. */
export function Avatar({ name }: { name: string }) {
  const parts = name.replace(/^Dr /, "").split(" ");
  const hue = [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 5;
  return <span className={`avatar hue-${hue}`} aria-hidden="true">{parts[0][0]}{parts.at(-1)![0]}</span>;
}

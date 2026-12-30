import type { MetadataRoute } from "next";

/** Lets phones add the portal to the home screen and open it full screen, like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Savvy Dental Portal", short_name: "Savvy Dental", start_url: "/login", display: "standalone", background_color: "#edf3fc", theme_color: "#edf3fc",
    icons: [{ src: "/icons/app-192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/app-512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/app-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}

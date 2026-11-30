import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Rahmen } from "./_komponenten/rahmen";
import "./globals.css";

export const metadata: Metadata = {
  title: "studip-plus",
  description: "Bessere Oberfläche für Stud.IP: Mein Tag, Volltextsuche und Fristen-Tracker",
};

/** Wurzel-Layout: Navigation links, Inhalt rechts (docs/design/05-oberflaeche.md). */
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>
        <Rahmen>{children}</Rahmen>
      </body>
    </html>
  );
}

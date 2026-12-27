import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Civil War WW3 — Strategy Game",
  description: "Play the fictional turn-based strategy game in your browser.",
};

export default function GameLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

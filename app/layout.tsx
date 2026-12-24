import "./globals.css";
export const metadata = { title: "TrueLoad for Hevy", description: "An independent add-on for Hevy that shows what you really lifted and what is left this week.", icons: { icon: "/logo.svg", apple: "/logo.png" } };
export const viewport = { width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}

import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-secondary/30 to-background">
      <header className="border-b border-border/60 bg-card/40 px-6 py-4 backdrop-blur">
        <Link
          href="/"
          className="font-display text-lg tracking-tight text-navy"
        >
          SignedSeal
        </Link>
      </header>
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}

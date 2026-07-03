import Link from "next/link";

// Layout del sitio público (docs/architecture.md §8).
// Header/footer provisionales — pendiente especificación del agente de diseño.
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <nav className="mx-auto flex max-w-5xl items-center justify-between p-4">
          <Link href="/" className="text-lg font-bold">
            InteresArte
          </Link>
          <div className="flex gap-4 text-sm">
            <Link href="/propiedades">Propiedades</Link>
            <Link href="/contacto">Contacto</Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 p-4">{children}</main>
      <footer className="border-t p-4 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} InteresArte — Lima, Perú
      </footer>
    </div>
  );
}

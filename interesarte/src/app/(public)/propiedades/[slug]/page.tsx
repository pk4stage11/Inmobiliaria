// Ficha de propiedad — placeholder Fase 1.
// TODO: buscar por slug, generateMetadata dinámica, JSON-LD RealEstateListing,
// registro de PageView y botón WhatsApp click-to-chat (docs/architecture.md §5-6).
export default async function PropiedadPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <section className="py-12">
      <h1 className="text-2xl font-bold">Propiedad: {slug}</h1>
      <p className="mt-2 text-gray-600">Ficha de propiedad en construcción.</p>
    </section>
  );
}

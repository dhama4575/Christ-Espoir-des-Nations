export default function Section({ eyebrow, title, children, id }: { eyebrow?: string; title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="mx-auto max-w-6xl px-5 py-14">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="mt-2 mb-8 text-3xl text-gold-light md:text-4xl">{title}</h2>
      {children}
    </section>
  );
}

// Affiché une fraction de seconde pendant le changement de page.
export default function Loading() {
  return (
    <div aria-hidden className="fixed left-0 top-0 z-[60] h-1 w-full overflow-hidden bg-transparent">
      <div className="h-full w-1/3 animate-pulse bg-gradient-to-r from-bordeaux to-gold" />
    </div>
  );
}

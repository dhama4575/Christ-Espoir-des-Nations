export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="eglise">
      <style>{`
        .eglise main h1 { font-weight: 800; letter-spacing: -0.03em; line-height: 1.1; }
        .eglise main h2 { font-size: 1.35rem; font-weight: 800; letter-spacing: -0.02em; }
        .eglise .card { border-radius: 28px; padding: 20px; box-shadow: 0 14px 36px rgba(30,11,69,0.10); }
        .eglise .card.p-0 { padding: 0; overflow: hidden; }
        .eglise main img.rounded-xl, .eglise main img.rounded-2xl { border-radius: 24px; }
        .eglise main video, .eglise main iframe { border-radius: 24px; box-shadow: 0 14px 36px rgba(30,11,69,0.18); }
        .eglise .eyebrow { display: inline-block; padding: 5px 12px; border-radius: 999px; background: rgba(91,33,182,0.10); color: #3b0f8c; font-size: 11px; }
        .eglise .btn-gold, .eglise .btn-outline { min-height: 44px; display: inline-flex; align-items: center; justify-content: center; }
        .eglise .placeholder-note { border-radius: 24px; text-align: center; }
      `}</style>
      {children}
    </div>
  );
}

import UploadZone from "@/components/UploadZone";
import { config } from "@/lib/config";

export default function HomePage() {
  return (
    <main className="min-h-screen wedding-bg">
      <header className="page-container pt-12 pb-8 text-center">
        <p className="divider-ornament mb-7">Anı Paylaşımı</p>
        <h1 className="font-display hero-title font-semibold text-[var(--foreground)]">
          {config.weddingTitle}
        </h1>
        <p className="text-[var(--muted)] mt-5 text-base sm:text-lg leading-relaxed max-w-md mx-auto">
          {config.weddingSubtitle}
        </p>
      </header>

      <section className="page-container pb-12">
        <div className="card-elevated mb-6">
          <p className="section-label">Nasıl çalışır?</p>
          <ol className="space-y-4">
            {[
              "Adınızı ve soyadınızı yazın — paylaşımlarınız size özel kaydedilir.",
              "Düğünde çektiğiniz fotoğraf veya videoları seçin.",
              "Gönderin — dosyalarınız orijinal kalitede iletilir.",
            ].map((text, i) => (
              <li key={i} className="flex gap-3.5 text-sm sm:text-base text-[var(--muted)]">
                <span className="step-number">{i + 1}</span>
                <span className="pt-1 leading-relaxed">{text}</span>
              </li>
            ))}
          </ol>
        </div>

        <UploadZone maxFileSizeMb={config.maxFileSizeMb} />
      </section>

      <footer className="page-container pb-10 text-center border-t border-[var(--border)] pt-6">
        <p className="text-xs text-[var(--muted-light)]">
          Tüm dosyalar sıkıştırılmadan, orijinal kalitede saklanır.
        </p>
      </footer>
    </main>
  );
}

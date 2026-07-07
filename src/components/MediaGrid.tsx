"use client";

import { filterByPerson } from "@/lib/people";
import type { MediaItem, PersonSummary } from "@/lib/types";
import { useCallback, useEffect, useMemo, useState } from "react";

type Filter = "all" | "image" | "video";

type Props = {
  siteUrl: string;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase("tr-TR");
  return (parts[0][0] + parts[parts.length - 1][0]).toLocaleUpperCase("tr-TR");
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function MediaGrid({ siteUrl }: Props) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [people, setPeople] = useState<PersonSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedPersonKey, setSelectedPersonKey] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/media");
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items ?? []);
      setPeople(data.people ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const selectedPerson = useMemo(
    () => people.find((p) => p.key === selectedPersonKey) ?? null,
    [people, selectedPersonKey]
  );

  const personItems = useMemo(() => {
    if (!selectedPersonKey) return [];
    return filterByPerson(items, selectedPersonKey);
  }, [items, selectedPersonKey]);

  const filteredPersonItems = useMemo(() => {
    if (filter === "all") return personItems;
    return personItems.filter((item) => item.type === filter);
  }, [personItems, filter]);

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    if (!q) return people;
    return people.filter((p) =>
      p.displayName.toLocaleLowerCase("tr-TR").includes(q)
    );
  }, [people, search]);

  const totalPhotos = items.filter((i) => i.type === "image").length;
  const totalVideos = items.filter((i) => i.type === "video").length;

  const handleDelete = async (id: string) => {
    if (
      !confirm(
        "Bu dosya sunucudan kalıcı olarak silinecek. Devam etmek istiyor musunuz?"
      )
    ) {
      return;
    }

    setDeleting(id);
    try {
      const res = await fetch(`/api/media/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchMedia();
        if (selected?.id === id) setSelected(null);
      }
    } finally {
      setDeleting(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.reload();
  };

  const openPerson = (key: string) => {
    setSelectedPersonKey(key);
    setFilter("all");
    setSelected(null);
  };

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(siteUrl)}`;

  const tabs: { key: Filter; label: string; count: number }[] = selectedPerson
    ? [
        { key: "all", label: "Tümü", count: personItems.length },
        { key: "image", label: "Fotoğraf", count: selectedPerson.photoCount },
        { key: "video", label: "Video", count: selectedPerson.videoCount },
      ]
    : [];

  return (
    <div className="page-container-wide space-y-6 pb-10">
      <div className="admin-header">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="section-label">Yönetim Paneli</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--foreground)]">
              Paylaşılan Anılar
            </h2>
            <p className="text-[var(--muted)] text-sm mt-1.5">
              Misafirler isimleriyle gruplanır — her kişinin dosyalarını ayrı görüntüleyin
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={fetchMedia} className="btn-secondary">
              Yenile
            </button>
            <button type="button" onClick={handleLogout} className="btn-secondary">
              Çıkış Yap
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mt-6 pt-6 border-t border-[var(--border)]">
          <div className="stat-pill">
            <span className="stat-pill-value">{people.length}</span>
            <span className="stat-pill-label">Kişi</span>
          </div>
          <div className="stat-pill">
            <span className="stat-pill-value">{items.length}</span>
            <span className="stat-pill-label">Dosya</span>
          </div>
          <div className="stat-pill">
            <span className="stat-pill-value">{totalPhotos}</span>
            <span className="stat-pill-label">Fotoğraf</span>
          </div>
          <div className="stat-pill">
            <span className="stat-pill-value">{totalVideos}</span>
            <span className="stat-pill-label">Video</span>
          </div>
        </div>
      </div>

      <div className="qr-panel">
        <p className="section-label">Davetiye QR Kodu</p>
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="bg-white p-3 rounded-xl border border-[var(--border)] shadow-sm">
            <img
              src={qrUrl}
              alt="Davetiye QR kodu"
              width={180}
              height={180}
              className="block"
            />
          </div>
          <div className="flex-1 text-center md:text-left">
            <h3 className="font-semibold text-lg text-[var(--foreground)]">
              Davetiyelere bu kodu ekleyin
            </h3>
            <p className="text-sm text-[var(--muted)] mt-2 leading-relaxed max-w-md">
              Misafirler QR kodu okuttuğunda isimlerini yazıp fotoğraf veya video
              yükleyebilir. Her paylaşım gönderen kişinin adına kaydedilir.
            </p>
            <div className="mt-4 p-3 bg-white/70 rounded-lg border border-[var(--border)]">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--gold)]">
                Site adresi
              </p>
              <p className="text-sm font-medium text-[var(--foreground)] mt-1 break-all">
                {siteUrl}
              </p>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card text-center py-20">
          <p className="text-[var(--muted)]">Veriler yükleniyor…</p>
          <div className="progress-bar max-w-xs mx-auto mt-4">
            <div className="progress-bar-fill w-2/3 animate-pulse" />
          </div>
        </div>
      ) : selectedPersonKey && selectedPerson ? (
        <div className="space-y-5">
          <div className="breadcrumb">
            <button
              type="button"
              onClick={() => {
                setSelectedPersonKey(null);
                setFilter("all");
                setSelected(null);
              }}
              className="breadcrumb-link"
            >
              Tüm Kişiler
            </button>
            <span className="breadcrumb-sep">/</span>
            <span className="font-semibold text-[var(--foreground)]">
              {selectedPerson.displayName}
            </span>
          </div>

          <div className="card">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="folder-avatar text-xl">
                {getInitials(selectedPerson.displayName)}
              </div>
              <div className="flex-1">
                <h3 className="font-display text-xl font-semibold">
                  {selectedPerson.displayName}
                </h3>
                <p className="text-sm text-[var(--muted)] mt-1">
                  {selectedPerson.totalFiles} dosya · {selectedPerson.photoCount}{" "}
                  fotoğraf · {selectedPerson.videoCount} video ·{" "}
                  {formatSize(selectedPerson.totalSize)}
                </p>
                <p className="text-xs text-[var(--muted-light)] mt-1">
                  Son yükleme: {formatDate(selectedPerson.lastUploadedAt)}
                </p>
              </div>
            </div>
          </div>

          {personItems.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`tab-btn ${filter === tab.key ? "tab-btn-active" : ""}`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          )}

          {filteredPersonItems.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-[var(--muted)]">Bu kişiye ait dosya bulunmuyor.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredPersonItems.map((item) => (
                <article key={item.id} className="card-flat">
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="w-full aspect-[4/3] bg-[var(--gold-soft)] block border-b border-[var(--border)]"
                  >
                    {item.type === "image" ? (
                      <img
                        src={`/api/media/${item.id}/preview`}
                        alt={item.originalName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[var(--accent-soft)]">
                        <span className="badge badge-video">Video</span>
                        <span className="text-xs text-[var(--muted)]">Önizle</span>
                      </div>
                    )}
                  </button>
                  <div className="p-4 space-y-3">
                    <div>
                      <p
                        className="text-sm font-medium truncate"
                        title={item.originalName}
                      >
                        {item.originalName}
                      </p>
                      <p className="text-xs text-[var(--muted-light)] mt-1">
                        {formatDate(item.uploadedAt)} · {formatSize(item.size)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <a
                        href={`/api/media/${item.id}`}
                        download={item.originalName}
                        className="btn-secondary flex-1 text-center text-xs"
                      >
                        İndir
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={deleting === item.id}
                        className="btn-danger text-xs"
                      >
                        {deleting === item.id ? "…" : "Sil"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : people.length === 0 ? (
        <div className="card-elevated text-center py-16">
          <p className="font-display text-xl font-semibold">Henüz paylaşım yok</p>
          <p className="text-sm text-[var(--muted)] mt-3 max-w-md mx-auto leading-relaxed">
            Misafirler QR kodu okutup isimlerini yazarak dosya yüklediğinde,
            burada kişi klasörleri olarak görünecek.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-semibold text-lg">Kişiler</h3>
              <p className="text-sm text-[var(--muted)]">
                Bir kişiye tıklayarak yalnızca onun gönderdiklerini görün
              </p>
            </div>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="İsim ara…"
              className="input max-w-xs"
            />
          </div>

          {filteredPeople.length === 0 ? (
            <div className="card text-center py-10">
              <p className="text-[var(--muted)]">Aramanızla eşleşen kişi bulunamadı.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredPeople.map((person) => (
                <button
                  key={person.key}
                  type="button"
                  onClick={() => openPerson(person.key)}
                  className="folder-card"
                >
                  <div className="folder-preview">
                    {person.previewId ? (
                      <img
                        src={`/api/media/${person.previewId}/preview`}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[var(--accent-soft)] to-[var(--gold-soft)]">
                        <span className="font-display text-4xl text-[var(--accent)] opacity-60">
                          {getInitials(person.displayName)}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-start gap-3">
                      <div className="folder-avatar">
                        {getInitials(person.displayName)}
                      </div>
                      <div className="min-w-0 flex-1 text-left">
                        <p className="font-semibold text-[var(--foreground)] truncate text-lg">
                          {person.displayName}
                        </p>
                        <p className="text-sm text-[var(--muted)] mt-1">
                          {person.totalFiles} dosya
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-4">
                      {person.photoCount > 0 && (
                        <span className="badge badge-photo">
                          {person.photoCount} fotoğraf
                        </span>
                      )}
                      {person.videoCount > 0 && (
                        <span className="badge badge-video">
                          {person.videoCount} video
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--muted-light)] mt-3 text-left">
                      Son: {formatShortDate(person.lastUploadedAt)} ·{" "}
                      {formatSize(person.totalSize)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start gap-4 mb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap gap-2 items-center">
                  <span
                    className={`badge ${selected.type === "video" ? "badge-video" : "badge-photo"}`}
                  >
                    {selected.type === "video" ? "Video" : "Fotoğraf"}
                  </span>
                  <span className="text-sm text-[var(--muted)]">
                    {selected.uploaderName || "İsimsiz"}
                  </span>
                </div>
                <h3 className="font-semibold text-lg mt-2 truncate">
                  {selected.originalName}
                </h3>
                <p className="text-sm text-[var(--muted)] mt-1">
                  {formatSize(selected.size)} · {formatDate(selected.uploadedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="btn-ghost shrink-0"
              >
                Kapat
              </button>
            </div>

            {selected.type === "image" ? (
              <img
                src={`/api/media/${selected.id}/preview`}
                alt={selected.originalName}
                className="w-full rounded-lg border border-[var(--border)]"
              />
            ) : (
              <video
                src={`/api/media/${selected.id}/preview`}
                controls
                className="w-full rounded-lg border border-[var(--border)] bg-black"
              />
            )}

            <div className="flex flex-col sm:flex-row gap-3 mt-5">
              <a
                href={`/api/media/${selected.id}`}
                download={selected.originalName}
                className="btn-primary flex-1 text-center"
              >
                Orijinal Dosyayı İndir
              </a>
              <button
                type="button"
                onClick={() => handleDelete(selected.id)}
                disabled={deleting === selected.id}
                className="btn-danger"
              >
                {deleting === selected.id ? "Siliniyor…" : "Dosyayı Sil"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

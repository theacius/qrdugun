"use client";

import { useCallback, useRef, useState } from "react";

type UploadResult = {
  name: string;
  type: "image" | "video";
};

type Props = {
  maxFileSizeMb: number;
};

function getFileType(file: File): "image" | "video" {
  return file.type.startsWith("video/") ? "video" : "image";
}

export default function UploadZone({ maxFileSizeMb }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploaderName, setUploaderName] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState<UploadResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    if (!list.length) return;
    setFiles((prev) => [...prev, ...list]);
    setError(null);
    setSuccess([]);
  }, []);

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const clearAll = () => setFiles([]);

  const resetForm = () => {
    setSuccess([]);
    setError(null);
    setFiles([]);
    setUploaderName("");
  };

  const handleUpload = async () => {
    const trimmedName = uploaderName.trim();

    if (!trimmedName) {
      setError("Göndermeden önce adınızı ve soyadınızı yazmalısınız.");
      return;
    }

    if (!files.length || uploading) return;

    setUploading(true);
    setError(null);
    setSuccess([]);

    const formData = new FormData();
    formData.append("uploaderName", trimmedName);
    files.forEach((file) => formData.append("files", file));

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Yükleme başarısız oldu. Lütfen tekrar deneyin.");
        return;
      }

      setSuccess(data.uploaded ?? []);
      setFiles([]);
      if (data.errors?.length) {
        setError(data.errors.join(" "));
      }
    } catch {
      setError("İnternet bağlantısı kurulamadı. Lütfen tekrar deneyin.");
    } finally {
      setUploading(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const photoCount = files.filter((f) => getFileType(f) === "image").length;
  const videoCount = files.filter((f) => getFileType(f) === "video").length;
  const canSend = uploaderName.trim().length >= 2 && files.length > 0 && !uploading;

  if (success.length > 0) {
    return (
      <div className="card-elevated alert-success">
        <p className="font-display text-xl font-semibold">Teşekkür ederiz, {uploaderName.trim()}</p>
        <p className="mt-2 text-[var(--success-text)] opacity-90">
          {success.length} dosya başarıyla gönderildi. Paylaştığınız anılar çiftimize
          ulaştı.
        </p>
        <button type="button" onClick={resetForm} className="btn-secondary mt-6 w-full">
          Yeni paylaşım yap
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="card-elevated">
        <p className="section-label">1 — Kimlik</p>
        <label htmlFor="uploader-name" className="block font-semibold text-[var(--foreground)] mb-1">
          Adınız ve soyadınız
        </label>
        <p className="text-sm text-[var(--muted)] mb-3">
          Dosyalarınız bu isimle kaydedilir. Lütfen gerçek adınızı yazın.
        </p>
        <input
          id="uploader-name"
          type="text"
          value={uploaderName}
          onChange={(e) => {
            setUploaderName(e.target.value);
            setError(null);
          }}
          className="input input-lg"
          placeholder="Örn. Ayşe Yılmaz"
          autoComplete="name"
          maxLength={80}
        />
      </div>

      <div className="card-elevated">
        <p className="section-label">2 — Dosyalar</p>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          className={`upload-dropzone ${dragging ? "upload-dropzone-active" : ""}`}
        >
          <p className="font-semibold text-[var(--foreground)] text-lg">
            Fotoğraf ve videolarınızı ekleyin
          </p>
          <p className="text-sm text-[var(--muted)] mt-2">
            Sürükleyip bırakın veya dosya seçin
          </p>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn-primary mt-6 w-full sm:w-auto"
          >
            Dosya Seç
          </button>

          <p className="text-xs text-[var(--muted-light)] mt-5">
            JPG · PNG · HEIC · MP4 · MOV · En fazla {maxFileSizeMb} MB / dosya
          </p>

          <input
            ref={inputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        {files.length > 0 && (
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[var(--foreground)]">
                {files.length} dosya seçildi
                {photoCount > 0 && ` · ${photoCount} fotoğraf`}
                {videoCount > 0 && ` · ${videoCount} video`}
              </p>
              <button type="button" onClick={clearAll} className="btn-ghost">
                Temizle
              </button>
            </div>

            <ul className="space-y-2 max-h-52 overflow-y-auto">
              {files.map((file, index) => {
                const type = getFileType(file);
                return (
                  <li key={`${file.name}-${index}`} className="file-row">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-sm text-[var(--foreground)]">
                        {file.name}
                      </p>
                      <p className="text-xs text-[var(--muted-light)] mt-0.5">
                        {formatSize(file.size)}
                      </p>
                    </div>
                    <span
                      className={`badge shrink-0 ${type === "video" ? "badge-video" : "badge-photo"}`}
                    >
                      {type === "video" ? "Video" : "Fotoğraf"}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="btn-ghost shrink-0 text-[var(--error-text)]"
                    >
                      Kaldır
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {files.length > 0 && (
        <div className="card-section">
          <p className="section-label">3 — Gönder</p>
          <p className="text-sm text-[var(--muted)] mb-4">
            {uploaderName.trim()
              ? `${uploaderName.trim()} adına ${files.length} dosya gönderilecek.`
              : "Göndermek için önce adınızı yazın."}
          </p>

          {uploading && (
            <div className="mb-4">
              <p className="text-sm text-[var(--muted)] mb-2">Yükleniyor, lütfen bekleyin…</p>
              <div className="progress-bar">
                <div className="progress-bar-fill w-full animate-pulse" />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleUpload}
            disabled={!canSend}
            className="btn-primary w-full"
          >
            {uploading ? "Gönderiliyor…" : `${files.length} Dosyayı Gönder`}
          </button>
        </div>
      )}

      {error && <div className="alert-error">{error}</div>}
    </div>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Globe,
  Images,
  Lock,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";

const MAX_PHOTO_SIZE = 10 * 1024 * 1024; // 10MB

type AlbumVisibility = "private" | "public";

type Album = {
  id: string;
  title: string;
  description: string;
  coverUrl: string | null;
  displayCoverUrl: string | null;
  visibility: AlbumVisibility;
  photoCount: number;
  createdAt: string;
  updatedAt: string;
};

type Photo = {
  id: string;
  albumId: string;
  url: string;
  caption: string;
  takenAt: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    credentials: "include",
  });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const msg =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : "Unknown error";
}

export function PhotosTab() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formVisibility, setFormVisibility] =
    useState<AlbumVisibility>("private");

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedAlbum = useMemo(
    () => albums.find((a) => a.id === selectedAlbumId) ?? null,
    [albums, selectedAlbumId]
  );

  async function refreshAlbums(preferId?: string) {
    try {
      const data = await api<Album[]>("/api/admin/albums/");
      setAlbums(data);
      setSelectedAlbumId((prev) => {
        const target = preferId || prev;
        if (target && data.some((a) => a.id === target)) return target;
        return data[0]?.id ?? "";
      });
      setStatus("");
    } catch (e: unknown) {
      setStatus(`加载相册失败：${errorMessage(e)}`);
    }
  }

  async function refreshPhotos(albumId: string) {
    if (!albumId) {
      setPhotos([]);
      return;
    }
    try {
      const data = await api<Photo[]>(
        `/api/admin/photos/?albumId=${encodeURIComponent(albumId)}`
      );
      setPhotos(data);
    } catch (e: unknown) {
      setStatus(`加载照片失败：${errorMessage(e)}`);
    }
  }

  useEffect(() => {
    refreshAlbums();
  }, []);

  useEffect(() => {
    refreshPhotos(selectedAlbumId);
  }, [selectedAlbumId]);

  function openCreateForm() {
    setEditingId("");
    setFormTitle("");
    setFormDescription("");
    setFormVisibility("private");
    setFormOpen(true);
  }

  function openEditForm(album: Album) {
    setSelectedAlbumId(album.id);
    setEditingId(album.id);
    setFormTitle(album.title);
    setFormDescription(album.description);
    setFormVisibility(album.visibility);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId("");
    setFormTitle("");
    setFormDescription("");
    setFormVisibility("private");
  }

  async function saveAlbum() {
    if (!formTitle.trim()) {
      setStatus("相册名称不能为空");
      return;
    }
    setBusy(true);
    setStatus("保存中…");
    try {
      if (editingId) {
        const current = albums.find((a) => a.id === editingId);
        await api(`/api/admin/albums/${encodeURIComponent(editingId)}/`, {
          method: "PUT",
          body: JSON.stringify({
            title: formTitle.trim(),
            description: formDescription,
            visibility: formVisibility,
            coverUrl: current?.coverUrl ?? null,
          }),
        });
        await refreshAlbums(editingId);
        setStatus("相册已更新");
      } else {
        const created = await api<Album>("/api/admin/albums/", {
          method: "POST",
          body: JSON.stringify({
            title: formTitle.trim(),
            description: formDescription,
            visibility: formVisibility,
          }),
        });
        await refreshAlbums(created.id);
        setStatus("相册已创建");
      }
      closeForm();
    } catch (e: unknown) {
      setStatus(`保存失败：${errorMessage(e)}`);
    } finally {
      setBusy(false);
    }
  }

  async function deleteAlbum(album: Album) {
    if (!confirm(`确定删除相册「${album.title}」及其所有照片？`)) return;
    setBusy(true);
    setStatus("删除中…");
    try {
      await api(`/api/admin/albums/${encodeURIComponent(album.id)}/`, {
        method: "DELETE",
      });
      if (editingId === album.id) closeForm();
      await refreshAlbums();
      setStatus("相册已删除");
    } catch (e: unknown) {
      setStatus(`删除失败：${errorMessage(e)}`);
    } finally {
      setBusy(false);
    }
  }

  async function setCover(photo: Photo) {
    if (!selectedAlbum) return;
    setStatus("设置封面中…");
    try {
      await api(`/api/admin/albums/${encodeURIComponent(selectedAlbum.id)}/`, {
        method: "PUT",
        body: JSON.stringify({
          title: selectedAlbum.title,
          description: selectedAlbum.description,
          visibility: selectedAlbum.visibility,
          coverUrl: photo.url,
        }),
      });
      await refreshAlbums(selectedAlbum.id);
      setStatus("封面已更新");
    } catch (e: unknown) {
      setStatus(`设置封面失败：${errorMessage(e)}`);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    if (!selectedAlbumId) {
      setStatus("请先选择一个相册");
      return;
    }

    setUploading(true);
    setStatus("上传照片中…");
    let uploaded = 0;
    try {
      for (const file of files) {
        if (!file.type.startsWith("image/")) {
          setStatus(`已跳过非图片文件：${file.name}`);
          continue;
        }
        if (file.size > MAX_PHOTO_SIZE) {
          setStatus(`照片 ${file.name} 超过 10MB 限制`);
          continue;
        }
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
          credentials: "include",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "上传失败");

        await api("/api/admin/photos/", {
          method: "POST",
          body: JSON.stringify({
            albumId: selectedAlbumId,
            url: data.url as string,
          }),
        });
        uploaded += 1;
      }
      await refreshPhotos(selectedAlbumId);
      await refreshAlbums(selectedAlbumId);
      setStatus(uploaded ? `已上传 ${uploaded} 张照片` : "没有可上传的照片");
    } catch (e: unknown) {
      setStatus(`上传失败：${errorMessage(e)}`);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function updatePhoto(
    photo: Photo,
    patch: Partial<Pick<Photo, "caption" | "takenAt" | "albumId">>
  ) {
    const before = photos;
    setPhotos((prev) =>
      prev.map((p) => (p.id === photo.id ? { ...p, ...patch } : p))
    );
    try {
      await api(`/api/admin/photos/${encodeURIComponent(photo.id)}/`, {
        method: "PUT",
        body: JSON.stringify(patch),
      });
      setStatus("照片信息已保存");
    } catch (e: unknown) {
      setPhotos(before);
      setStatus(`保存失败：${errorMessage(e)}`);
    }
  }

  async function deletePhoto(photo: Photo) {
    if (!confirm("确定删除这张照片？")) return;
    setStatus("删除中…");
    try {
      await api(`/api/admin/photos/${encodeURIComponent(photo.id)}/`, {
        method: "DELETE",
      });
      await refreshPhotos(selectedAlbumId);
      await refreshAlbums(selectedAlbumId);
      setStatus("照片已删除");
    } catch (e: unknown) {
      setStatus(`删除失败：${errorMessage(e)}`);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.6fr]">
      {/* Left: Albums */}
      <div className="card p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="text-base font-semibold tracking-tight">相册</div>
          <button className="button text-xs" onClick={openCreateForm}>
            <Plus size={14} />
            新建相册
          </button>
        </div>

        {formOpen && (
          <div className="panelInset flex flex-col gap-3 rounded-2xl p-4">
            <input
              className="rounded-full border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-2 text-sm"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="相册名称"
              disabled={busy}
            />
            <textarea
              className="min-h-[72px] rounded-2xl border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3 text-sm"
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="相册描述（可选）"
              disabled={busy}
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={`button text-xs ${
                  formVisibility === "private"
                    ? "border-[color:var(--accent)] text-[color:var(--accent)]"
                    : ""
                }`}
                onClick={() => setFormVisibility("private")}
                disabled={busy}
              >
                <Lock size={13} />
                私密
              </button>
              <button
                type="button"
                className={`button text-xs ${
                  formVisibility === "public"
                    ? "border-[color:var(--accent)] text-[color:var(--accent)]"
                    : ""
                }`}
                onClick={() => setFormVisibility("public")}
                disabled={busy}
              >
                <Globe size={13} />
                公开
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="button buttonPrimary text-xs"
                onClick={saveAlbum}
                disabled={busy}
              >
                {busy ? "保存中…" : "保存"}
              </button>
              <button
                className="button text-xs"
                onClick={closeForm}
                disabled={busy}
              >
                取消
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto pr-1 no-scrollbar">
          {albums.length ? (
            albums.map((album) => {
              const active = album.id === selectedAlbumId;
              return (
                <div
                  key={album.id}
                  className={`card flex cursor-pointer items-center gap-3 border p-3 ${
                    active
                      ? "border-[color:var(--accent)]"
                      : "border-transparent"
                  }`}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedAlbumId(album.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedAlbumId(album.id);
                    }
                  }}
                >
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--panel)]">
                    {album.displayCoverUrl ? (
                      <Image
                        src={album.displayCoverUrl}
                        alt={album.title}
                        width={44}
                        height={44}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[color:var(--muted)]">
                        <Images size={16} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold tracking-tight">
                      {album.title}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[color:var(--muted)]">
                      {album.visibility === "public" ? (
                        <Globe size={11} />
                      ) : (
                        <Lock size={11} />
                      )}
                      <span>
                        {album.photoCount} 张 ·{" "}
                        {album.visibility === "public" ? "公开" : "私密"}
                      </span>
                    </div>
                  </div>
                  <button
                    className="button shrink-0 text-xs"
                    title="编辑相册"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditForm(album);
                    }}
                  >
                    <Pencil size={13} />
                  </button>
                </div>
              );
            })
          ) : (
            <div className="text-sm text-[color:var(--muted)]">
              暂无相册，点击右上角「新建相册」开始整理照片。
            </div>
          )}
        </div>

        {status && (
          <div className="text-xs text-[color:var(--muted)]">{status}</div>
        )}
      </div>

      {/* Right: Photos */}
      <div className="card p-5 flex flex-col gap-4">
        {selectedAlbum ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <div className="text-base font-semibold tracking-tight">
                    {selectedAlbum.title}
                  </div>
                  <span className="rounded-full border border-[color:var(--border)] px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-[color:var(--muted)]">
                    {selectedAlbum.visibility === "public" ? "公开" : "私密"}
                  </span>
                </div>
                {selectedAlbum.description && (
                  <div className="mt-1 text-xs text-[color:var(--muted)]">
                    {selectedAlbum.description}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleUpload}
                  disabled={uploading}
                />
                <button
                  className="button buttonPrimary text-xs"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  <Upload size={14} />
                  {uploading ? "上传中…" : "上传照片"}
                </button>
                <button
                  className="button text-xs"
                  onClick={() => deleteAlbum(selectedAlbum)}
                  disabled={busy}
                >
                  <Trash2 size={14} />
                  删除相册
                </button>
              </div>
            </div>

            <div className="text-xs text-[color:var(--muted)]">
              共 {photos.length} 张照片 · 每张 ≤ 10MB
            </div>

            {photos.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--panel)]"
                  >
                    <div className="relative aspect-square">
                      <button
                        type="button"
                        className="block h-full w-full"
                        onClick={() => setLightboxUrl(photo.url)}
                        title="查看大图"
                      >
                        <Image
                          src={photo.url}
                          alt={photo.caption || "照片"}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 50vw, 240px"
                          className="object-cover"
                        />
                      </button>
                      <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          type="button"
                          className="rounded-full bg-black/55 p-1.5 text-white hover:bg-black/75"
                          title="设为相册封面"
                          onClick={() => setCover(photo)}
                        >
                          <Star size={13} />
                        </button>
                        <button
                          type="button"
                          className="rounded-full bg-black/55 p-1.5 text-white hover:bg-red-500/90"
                          title="删除照片"
                          onClick={() => deletePhoto(photo)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <div className="p-2">
                      <input
                        className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs outline-none transition-colors placeholder:text-[color:var(--muted)]/70 hover:border-[color:var(--border)] focus:border-[color:var(--accent)]"
                        value={photo.caption}
                        placeholder="添加描述…"
                        onChange={(e) =>
                          setPhotos((prev) =>
                            prev.map((p) =>
                              p.id === photo.id
                                ? { ...p, caption: e.target.value }
                                : p
                            )
                          )
                        }
                        onBlur={(e) =>
                          updatePhoto(photo, { caption: e.target.value })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="panelInset rounded-2xl p-8 text-center text-sm text-[color:var(--muted)]">
                这个相册还没有照片，点击「上传照片」添加吧。
              </div>
            )}
          </>
        ) : (
          <div className="panelInset rounded-2xl p-8 text-center text-sm text-[color:var(--muted)]">
            先在左侧创建或选择一个相册，即可上传并按相册浏览照片。
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/80 p-8 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <Image
            src={lightboxUrl}
            alt="预览"
            width={1400}
            height={1400}
            unoptimized
            className="max-h-full max-w-full rounded-lg object-contain"
          />
          <button
            type="button"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-xl text-white transition-colors hover:bg-white/30"
            onClick={() => setLightboxUrl(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

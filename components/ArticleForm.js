import { useState } from "react";
import { useRouter } from "next/router";

export default function ArticleForm({ article }) {
  const router = useRouter();
  const [title, setTitle] = useState(article?.title || "");
  const [body, setBody] = useState(article?.body || "");
  const [image, setImage] = useState(article?.image || "");
  const [published, setPublished] = useState(!!article?.published);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    const data = new FormData();
    data.append("file", file);
    const response = await fetch("/api/upload", { method: "POST", body: data });
    const json = await response.json().catch(() => ({}));
    setUploading(false);
    if (!response.ok || !json.link) {
      setError(json.message || "Снимката не се качи");
      return;
    }
    setImage(json.link);
  }

  async function save(event) {
    event.preventDefault();
    setError("");
    const link = image.trim();
    if (link && !/^https?:\/\//i.test(link)) {
      setError("Адресът на снимката трябва да започва с http:// или https://");
      return;
    }
    setSaving(true);
    const payload = { title, body, image: link, published };
    const response = await fetch(article ? `/api/articles/${article._id}` : "/api/articles", {
      method: article ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    setSaving(false);
    if (!response.ok) {
      setError(json.message || "Записът не мина");
      return;
    }
    router.push("/articles");
  }

  return (
    <form onSubmit={save} className="bg-white shadow-md rounded-sm p-4 max-w-2xl">
      <label>Заглавие</label>
      <input value={title} onChange={(event) => setTitle(event.target.value)} />
      <label>Снимка</label>
      <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={upload} />
      {uploading && <p className="text-sm text-gray-500 mb-2">Качване...</p>}
      <label>или адрес на снимка</label>
      <input
        type="url"
        placeholder="https://"
        value={image}
        onChange={(event) => setImage(event.target.value)}
      />
      {image && (
        <img src={image} alt="" className="mb-3 max-h-48 rounded-sm object-cover" />
      )}
      <label>Текст</label>
      <textarea rows={12} value={body} onChange={(event) => setBody(event.target.value)} />
      <label className="flex items-center gap-2 mb-4">
        <input
          type="checkbox"
          className="w-auto mb-0"
          checked={published}
          onChange={(event) => setPublished(event.target.checked)}
        />
        Публикувана
      </label>
      {error && <p className="text-red-600 text-sm mb-2">{error}</p>}
      <button type="submit" className="btn-primary" disabled={saving || uploading}>
        {saving ? "Запис..." : "Запази"}
      </button>
    </form>
  );
}

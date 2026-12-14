import { mongooseConnect } from "@/lib/mongoose";
import { Article, presentArticle } from "@/models/Article";
import { requireAdmin } from "@/pages/api/auth/[...nextauth]";
import { generateUniqueSlug } from "@/lib/slugify";

export default async function handler(req, res) {
  try {
    await mongooseConnect();
  } catch (error) {
    return res.status(500).json({ message: "Базата на блога не е достъпна" });
  }

  if (req.method === "GET") {
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const articles = await Article.find({ published: true })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return res.json(articles.map(presentArticle));
  }

  if (req.method === "POST") {
    if (!await requireAdmin(req, res)) return;
    const title = String(req.body?.title || "").trim();
    const body = String(req.body?.body || "");
    const image = String(req.body?.image || "");
    const published = !!req.body?.published;
    if (!title) return res.status(400).json({ message: "Заглавието е задължително" });
    const slug = await generateUniqueSlug(title, async (candidate) => {
      const existing = await Article.findOne({ slug: candidate }).select("_id").lean();
      return !!existing;
    });
    const article = await Article.create({ title, slug, image, body, published });
    return res.status(201).json(presentArticle(article));
  }

  return res.status(405).json({ message: "Method not allowed" });
}

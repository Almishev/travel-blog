import mongoose from "mongoose";
import { mongooseConnect } from "@/lib/mongoose";
import { Article, presentArticle } from "@/models/Article";
import { requireAdmin } from "@/pages/api/auth/[...nextauth]";
import { generateUniqueSlug, slugify } from "@/lib/slugify";

async function findArticle(key) {
  if (mongoose.Types.ObjectId.isValid(key) && String(new mongoose.Types.ObjectId(key)) === key) {
    return Article.findById(key);
  }
  return Article.findOne({ slug: key });
}

export default async function handler(req, res) {
  try {
    await mongooseConnect();
  } catch (error) {
    return res.status(500).json({ message: "Базата на блога не е достъпна" });
  }

  const key = String(req.query.slug || "");
  const article = await findArticle(key);

  if (req.method === "GET") {
    if (!article || !article.published) {
      return res.status(404).json({ message: "Статията не е намерена" });
    }
    return res.json(presentArticle(article));
  }

  if (!await requireAdmin(req, res)) return;

  if (req.method === "PUT") {
    if (!article) return res.status(404).json({ message: "Статията не е намерена" });
    const title = String(req.body?.title || "").trim();
    if (!title) return res.status(400).json({ message: "Заглавието е задължително" });
    let slug = article.slug;
    if (slugify(title) !== slugify(article.title)) {
      slug = await generateUniqueSlug(title, async (candidate) => {
        const existing = await Article.findOne({ slug: candidate, _id: { $ne: article._id } }).select("_id").lean();
        return !!existing;
      });
    }
    article.title = title;
    article.slug = slug;
    article.image = String(req.body?.image || "");
    article.body = String(req.body?.body || "");
    article.published = !!req.body?.published;
    await article.save();
    return res.json(presentArticle(article));
  }

  if (req.method === "DELETE") {
    if (!article) return res.status(404).json({ message: "Статията не е намерена" });
    await article.deleteOne();
    return res.json({ ok: true });
  }

  return res.status(405).json({ message: "Method not allowed" });
}

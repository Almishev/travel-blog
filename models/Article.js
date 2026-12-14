import mongoose, { model, models, Schema } from "mongoose";

const ArticleSchema = new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true },
  image: { type: String, default: "" },
  body: { type: String, default: "" },
  published: { type: Boolean, default: false },
}, { timestamps: true });

export const Article = models.Article || model("Article", ArticleSchema);

export function presentArticle(article) {
  return {
    _id: String(article._id),
    title: article.title,
    slug: article.slug,
    image: article.image || "",
    body: article.body || "",
    published: !!article.published,
    createdAt: article.createdAt ? new Date(article.createdAt).toISOString() : null,
    updatedAt: article.updatedAt ? new Date(article.updatedAt).toISOString() : null,
  };
}

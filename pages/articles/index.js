import Link from "next/link";
import { useRouter } from "next/router";
import Layout from "@/components/Layout";
import { adminPageGuard } from "@/pages/api/auth/[...nextauth]";
import { mongooseConnect } from "@/lib/mongoose";
import { Article, presentArticle } from "@/models/Article";

export default function ArticlesPage({ articles }) {
  const router = useRouter();

  async function remove(article) {
    if (!window.confirm(`Да се изтрие ли „${article.title}“?`)) return;
    const response = await fetch(`/api/articles/${article._id}`, { method: "DELETE" });
    if (response.ok) router.reload();
  }

  return (
    <Layout>
      <div className="flex items-center justify-between mb-4">
        <h1 className="mb-0">Статии</h1>
        <Link href="/articles/new" className="btn-primary">Нова статия</Link>
      </div>
      <table className="basic">
        <thead>
          <tr>
            <th className="text-left">Заглавие</th>
            <th className="text-left">Статус</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {articles.map((article) => (
            <tr key={article._id} className="border-t border-gray-100">
              <td>{article.title}</td>
              <td>{article.published ? "Публикувана" : "Чернова"}</td>
              <td className="text-right whitespace-nowrap">
                <Link href={`/articles/edit/${article._id}`} className="btn-default mr-2">Редакция</Link>
                <button type="button" className="btn-red" onClick={() => remove(article)}>Изтрий</button>
              </td>
            </tr>
          ))}
          {articles.length === 0 && (
            <tr>
              <td colSpan={3} className="text-gray-500">Няма статии</td>
            </tr>
          )}
        </tbody>
      </table>
    </Layout>
  );
}

export async function getServerSideProps(context) {
  const guard = await adminPageGuard(context);
  if (guard) return guard;
  await mongooseConnect();
  const articles = await Article.find().sort({ createdAt: -1 }).lean();
  return { props: { articles: articles.map(presentArticle) } };
}

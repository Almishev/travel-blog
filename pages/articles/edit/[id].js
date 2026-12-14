import Layout from "@/components/Layout";
import ArticleForm from "@/components/ArticleForm";
import { adminPageGuard } from "@/pages/api/auth/[...nextauth]";
import { mongooseConnect } from "@/lib/mongoose";
import { Article, presentArticle } from "@/models/Article";

export default function EditArticlePage({ article }) {
  return (
    <Layout>
      <h1>Редакция</h1>
      <ArticleForm article={article} />
    </Layout>
  );
}

export async function getServerSideProps(context) {
  const guard = await adminPageGuard(context);
  if (guard) return guard;
  await mongooseConnect();
  const article = await Article.findById(context.params.id).lean();
  if (!article) return { notFound: true };
  return { props: { article: presentArticle(article) } };
}

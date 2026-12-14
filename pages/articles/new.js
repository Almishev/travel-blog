import Layout from "@/components/Layout";
import ArticleForm from "@/components/ArticleForm";
import { adminPageGuard } from "@/pages/api/auth/[...nextauth]";

export default function NewArticlePage() {
  return (
    <Layout>
      <h1>Нова статия</h1>
      <ArticleForm />
    </Layout>
  );
}

export async function getServerSideProps(context) {
  const guard = await adminPageGuard(context);
  if (guard) return guard;
  return { props: {} };
}

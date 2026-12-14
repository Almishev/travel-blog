import { useEffect } from "react";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import Layout from "@/components/Layout";

export default function HomePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated" && session?.user?.isAdmin) {
      router.replace("/articles");
    }
  }, [status, session, router]);

  return (
    <Layout>
      <p className="text-gray-500">Зареждане...</p>
    </Layout>
  );
}

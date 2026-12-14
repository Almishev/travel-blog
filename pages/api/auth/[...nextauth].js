import NextAuth, { getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import { MongoDBAdapter } from "@next-auth/mongodb-adapter";
import { getAuthClient } from "@/lib/mongodb";
import { listAdminEmails } from "@/lib/admins";

const providers = [
  GoogleProvider({
    clientId: process.env.GOOGLE_ID?.trim(),
    clientSecret: process.env.GOOGLE_SECRET?.trim(),
  }),
];

if (process.env.FACEBOOK_ID && process.env.FACEBOOK_SECRET) {
  providers.push(FacebookProvider({
    clientId: process.env.FACEBOOK_ID,
    clientSecret: process.env.FACEBOOK_SECRET,
    authorization: {
      params: { scope: "public_profile email" },
    },
    profile(profile) {
      return {
        id: profile.id,
        name: profile.name,
        email: profile.email ?? null,
        image: profile.picture?.data?.url ?? null,
      };
    },
  }));
}

let authAdapter;

function getAuthAdapter() {
  if (!authAdapter) authAdapter = MongoDBAdapter(getAuthClient());
  return authAdapter;
}

export const authOptions = {
  secret: process.env.SECRET,
  ...(process.env.NEXTAUTH_URL && { url: process.env.NEXTAUTH_URL }),
  providers,
  get adapter() {
    return getAuthAdapter();
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "facebook" && !user?.email) return false;
      return true;
    },
    async session({ session }) {
      let isAdmin = false;
      try {
        const emails = await listAdminEmails();
        isAdmin = emails.includes(session?.user?.email);
      } catch (error) {
        isAdmin = false;
      }
      return {
        ...session,
        user: {
          ...session.user,
          isAdmin,
        },
      };
    },
    async redirect({ url, baseUrl }) {
      const blogUrl = process.env.NEXTAUTH_URL || baseUrl;
      if (url.startsWith("/")) return `${blogUrl}${url}`;
      try {
        const target = new URL(url);
        const blog = new URL(blogUrl);
        if (target.origin === blog.origin) return url;
        return blogUrl;
      } catch (error) {
        return blogUrl;
      }
    },
  },
};

export default NextAuth(authOptions);

export async function requireAdmin(req, res) {
  const session = await getServerSession(req, res, authOptions);
  try {
    const emails = await listAdminEmails();
    if (emails.includes(session?.user?.email)) return true;
  } catch (error) {
    // Достъпът се отказва по-долу.
  }
  res.status(401).json({ message: "Няма достъп" });
  return false;
}

export async function adminPageGuard(context) {
  const session = await getServerSession(context.req, context.res, authOptions);
  try {
    const emails = await listAdminEmails();
    if (emails.includes(session?.user?.email)) return null;
  } catch (error) {
    // Пренасочване към входа.
  }
  return { redirect: { destination: "/", permanent: false } };
}

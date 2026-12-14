import multiparty from "multiparty";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import fs from "fs";
import mime from "mime-types";
import { requireAdmin } from "@/pages/api/auth/[...nextauth]";

const bucketName = process.env.S3_BUCKET_NAME;

let sharp = null;
async function getSharp() {
  if (!sharp) {
    try {
      sharp = (await import("sharp")).default;
    } catch (error) {
      return null;
    }
  }
  return sharp;
}

function readForm(req) {
  const form = new multiparty.Form({
    maxFilesSize: 4 * 1024 * 1024,
  });
  return new Promise((resolve, reject) => {
    form.parse(req, (err, fields, files) => {
      if (err) reject(err);
      else resolve({ fields, files });
    });
  });
}

export default async function handle(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }
  if (!await requireAdmin(req, res)) return;
  if (!bucketName) {
    return res.status(500).json({ message: "S3 не е настроен" });
  }

  try {
    const { files } = await readForm(req);
    const file = files?.file?.[0];
    if (!file?.path || !file.originalFilename) {
      return res.status(400).json({ message: "Няма снимка за качване" });
    }

    const ext = file.originalFilename.split(".").pop()?.toLowerCase() || "";
    const allowed = ["jpg", "jpeg", "png", "webp", "gif"];
    if (!allowed.includes(ext)) {
      return res.status(400).json({ message: "Позволени са JPG, PNG, WEBP и GIF" });
    }

    let buffer;
    let contentType;
    let finalExt = ext;
    const sharpInstance = await getSharp();
    if (sharpInstance && ext !== "gif") {
      buffer = await sharpInstance(file.path)
        .resize(1920, 1920, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      contentType = "image/webp";
      finalExt = "webp";
    } else {
      buffer = fs.readFileSync(file.path);
      contentType = mime.lookup(file.path) || `image/${ext}`;
    }

    const filename = `blog/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${finalExt}`;
    const region = process.env.S3_REGION || "eu-central-1";
    const client = new S3Client({
      region,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
      },
    });
    await client.send(new PutObjectCommand({
      Bucket: bucketName,
      Key: filename,
      Body: buffer,
      ContentType: contentType,
    }));
    const host = region === "us-east-1"
      ? `${bucketName}.s3.amazonaws.com`
      : `${bucketName}.s3.${region}.amazonaws.com`;
    return res.json({ link: `https://${host}/${filename}` });
  } catch (error) {
    const tooLarge = error?.message && error.message.includes("maxFilesSize");
    return res.status(tooLarge ? 413 : 500).json({
      message: tooLarge ? "Снимката е над 4MB" : "Грешка при качване на снимката",
    });
  }
}

export const config = {
  api: { bodyParser: false },
};

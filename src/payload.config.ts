import { postgresAdapter } from "@payloadcms/db-postgres";
import { nodemailerAdapter } from "@payloadcms/email-nodemailer";
import path from "path";
import { buildConfig } from "payload";
import { fileURLToPath } from "url";
import sharp from "sharp";
import { Users } from "./collections/Users.ts";
import { Media } from "./collections/Media.ts";
import { Categories } from "./collections/Categories.ts";
import { Tags } from "./collections/Tags.ts";
import { Artworks } from "./collections/Artworks.ts";
import { Projects } from "./collections/Projects.ts";
import { ContactMessages } from "./collections/ContactMessages.ts";
import { Orders } from "./collections/Orders.ts";
import { SiteSettings } from "./globals/SiteSettings.ts";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

// The Gmail SMTP integration is enabled only when both credentials exist.
// This keeps Payload usable in local development before the mailbox is configured.
const smtpUser = process.env.SMTP_USER?.trim();
const smtpAppPassword = process.env.SMTP_APP_PASSWORD?.replace(/\s/g, "");

const email =
  smtpUser && smtpAppPassword
    ? nodemailerAdapter({
        defaultFromAddress: smtpUser,
        defaultFromName: "Zlata Art",
        transportOptions: {
          host: "smtp.gmail.com",
          port: 465,
          secure: true,
          auth: {
            user: smtpUser,
            pass: smtpAppPassword,
          },
        },
      })
    : undefined;

export default buildConfig({
  email,
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
  },
  collections: [
    Users,
    Media,
    Categories,
    Tags,
    Artworks,
    Projects,
    ContactMessages,
    Orders,
  ],
  globals: [SiteSettings],
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || "" },
  }),
  sharp,
  plugins: [],
});

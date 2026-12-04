import type { CollectionConfig } from "payload";

export const Users: CollectionConfig = {
  slug: "users",

  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "role", "createdAt"],
  },
  auth: {
    forgotPassword: {
      expiration: 60 * 60 * 1000,
      minRequestInterval: 60 * 1000,
      generateEmailSubject: () => "Zlata Art — Reset your password",
      generateEmailHTML: (args) => {
        const token = args?.token;
        if (!token) {
          throw new Error("Missing password reset token");
        }

        // SITE_URL is the public origin, e.g. http://localhost:3000 in development.
        // Set it to the real HTTPS origin before deploying.
        const origin = process.env.SITE_URL || "http://localhost:3000";
        const resetURL = new URL("/en/reset-password", origin);
        resetURL.searchParams.set("token", token);
        const link = resetURL.toString();
        return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /></head>
  <body style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;color:#111;">
    <h1 style="font-size:22px;">Reset your password</h1>
    <p>We received a request to reset the password for your Zlata Art account.</p>
    <p><a href="${link}" style="color:#111;text-decoration:underline;">Choose a new password</a></p>
    <p>This link expires in 60 minutes. If you did not request a reset, you can ignore this email.</p>
  </body>
</html>`;
      },
    },
  },
  access: {
    admin: ({ req }) => req.user?.role === "admin",

    create: () => true,

    read: ({ req }) => {
      if (req.user?.role === "admin") {
        return true;
      }
      if (req.user) {
        return {
          id: {
            equals: req.user.id,
          },
        };
      }

      return false;
    },

    update: ({ req }) => {
      if (req.user?.role === "admin") {
        return true;
      }
      if (req.user) {
        return {
          id: {
            equals: req.user.id,
          },
        };
      }

      return false;
    },
    delete: ({ req }) => req.user?.role === "admin",
  },
  fields: [
    {
      name: "name",
      type: "text",
    },
    {
      name: "role",
      type: "select",
      defaultValue: "user",
      options: [
        {
          label: "User",
          value: "user",
        },
        {
          label: "Admin",
          value: "admin",
        },
      ],
      access: {
        create: ({ req }) => req.user?.role === "admin",
        update: ({ req }) => req.user?.role === "admin",
        read: ({ req }) => Boolean(req.user),
      },
    },
    {
      name: "avatar",
      type: "relationship",
      relationTo: "media",
    },
    {
      name: "favorites",
      type: "relationship",
      relationTo: "artworks",
      hasMany: true,
      access: {
        read: ({ req }) => Boolean(req.user),
        update: ({ req }) => Boolean(req.user),
      },
    },
  ],
};

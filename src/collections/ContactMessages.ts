import type { CollectionConfig } from "payload";

export const ContactMessages: CollectionConfig = {
  slug: "contact-messages",
  admin: {
    useAsTitle: "subject",
    defaultColumns: ["name", "email", "subject", "status", "createdAt"],
  },
  access: {
    // Never allow anonymous creation via /api/contact-messages or GraphQL.
    // The website Server Action validates + rate limits, then uses the Local API.
    create: ({ req }) => req.user?.role === "admin",
    read: ({ req }) => req.user?.role === "admin",
    update: ({ req }) => req.user?.role === "admin",
    delete: ({ req }) => req.user?.role === "admin",
  },
  hooks: {
    beforeChange: [({ data, operation, req }) => {
      if (operation === "create" && req.user?.role !== "admin") {
        return { ...data, status: "new" };
      }
      return data;
    }],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== "create") return doc;
        const recipient =
          process.env.CONTACT_NOTIFICATION_EMAIL?.trim() ||
          process.env.SMTP_USER?.trim();
        const smtpReady = Boolean(
          process.env.SMTP_USER && process.env.SMTP_APP_PASSWORD,
        );
        if (!recipient || !smtpReady) return doc;

        const name = String(doc.name ?? "").trim();
        const visitorEmail = String(doc.email ?? "").trim();
        const originalSubject = String(doc.subject ?? "").trim();
        const cleanSubject = originalSubject.replace(/[\r\n]+/g, " ").slice(0, 120);
        const message = String(doc.message ?? "").trim();

        try {
          await req.payload.sendEmail({
            to: recipient,
            replyTo: visitorEmail,
            subject: `New inquiry — ${cleanSubject || "Contact"}`,
            text: [
              "New inquiry on Zlata's website",
              "",
              `Message ID: ${String(doc.id)}`,
              `Name: ${name}`,
              `Email: ${visitorEmail}`,
              `Subject: ${originalSubject}`,
              "",
              "Message:",
              message,
              "",
              "This message is also saved in Payload CMS > Contact Messages.",
            ].join("\n"),
          });
        } catch (error) {
          req.payload.logger.error({
            err: error,
            msg: `Gmail notification failed for contact message ${String(doc.id)}`,
          });
        }
        return doc;
      },
    ],
  },
  fields: [
    { name: "name", type: "text", required: true },
    { name: "email", type: "email", required: true },
    { name: "subject", type: "text", required: true },
    { name: "message", type: "textarea", required: true },
    {
      name: "status",
      type: "select",
      defaultValue: "new",
      options: [
        { label: "New", value: "new" },
        { label: "Read", value: "read" },
        { label: "Archived", value: "archived" },
      ],
    },
  ],
};

import { db } from "../src/lib/db";
import { hashPassword } from "../src/lib/credentials";
import { emailSchema, passwordSchema } from "../src/lib/forms";

async function bootstrap() {
  const email = emailSchema.parse(process.env.KAIROS_ADMIN_EMAIL?.trim());
  const password = passwordSchema.parse(process.env.KAIROS_ADMIN_PASSWORD);
  await db.$transaction(async (tx) => {
    const user = await tx.user.create({ data: { email, role: "ADMIN", passwordHash: await hashPassword(password) } });
    await tx.auditLog.create({ data: { actorId: user.id, subjectId: user.id, action: "admin.bootstrap" } });
  });
  console.log("Cuenta administrativa creada.");
}

bootstrap().catch(() => {
  console.error("No se pudo crear la cuenta. Revisá la configuración y que el email no esté en uso.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());

import { catalog, categories, defaults } from "../shared/catalog";
import { db } from "../backend/db";
import { secret } from "../backend/config";
import bcrypt from "bcrypt";
for (const [index, name] of categories.entries()) {
  const cat = await db.errorCategory.upsert({
    where: { name },
    create: { name, id: index + 1 },
    update: {},
  });
  for (const item of catalog.filter((x) => x.category === name)) {
    const data = {
      name: item.name,
      categoryId: cat.id,
      details: JSON.parse(JSON.stringify(item)),
    };
    await db.errorScenario.upsert({
      where: { id: item.id + 1 },
      create: { id: item.id + 1, ...data },
      update: data,
    });
  }
}
const email = "researcher@lab.test";
const user = await db.user.upsert({
  where: { email },
  create: {
    email,
    name: "Lab Researcher",
    password: await bcrypt.hash(secret("LAB_PASSWORD"), 12),
  },
  update: {},
});
if (!(await db.project.count({ where: { userId: user.id } }))) {
  await db.project.create({
    data: {
      userId: user.id,
      name: "DemoMart Checkout",
      description: "Disposable checkout, cart and delivery forms",
      settings: { create: defaults },
    },
  });
}
await db.$disconnect();

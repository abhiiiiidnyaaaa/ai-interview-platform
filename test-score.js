import { PrismaClient } from './src/generated/prisma/index.js';
const prisma = new PrismaClient();
async function main() {
  const ints = await prisma.interview.findMany({
    take: 10,
    orderBy: { createdAt: 'desc' },
    select: { id: true, totalScore: true, maxScore: true, user: { select: { name: true } } }
  });
  console.log(ints);
}
main();

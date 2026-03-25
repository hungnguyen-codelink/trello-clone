import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Delete existing data to reset
  await prisma.notification.deleteMany();
  await prisma.cardAssignee.deleteMany();
  await prisma.card.deleteMany();
  await prisma.list.deleteMany();
  await prisma.boardMember.deleteMany();
  await prisma.board.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();

  // Create 2 users
  const user1 = await prisma.user.create({
    data: {
      email: "alice@example.com",
      name: "Alice",
      passwordHash: await bcrypt.hash("password123", 10),
      avatarColor: "#FF6B6B",
    },
  });

  const user2 = await prisma.user.create({
    data: {
      email: "bob@example.com",
      name: "Bob",
      passwordHash: await bcrypt.hash("password123", 10),
      avatarColor: "#4ECDC4",
    },
  });

  // Create 1 board
  const board = await prisma.board.create({
    data: {
      name: "Project Planning",
      backgroundColor: "#4C9BE8",
      members: {
        create: [
          {
            userId: user1.id,
            role: "ADMIN",
          },
          {
            userId: user2.id,
            role: "MEMBER",
          },
        ],
      },
    },
  });

  // Create 3 lists
  const todoList = await prisma.list.create({
    data: {
      boardId: board.id,
      name: "To Do",
      order: 1,
      isDoneList: false,
    },
  });

  const inProgressList = await prisma.list.create({
    data: {
      boardId: board.id,
      name: "In Progress",
      order: 2,
      isDoneList: false,
    },
  });

  const doneList = await prisma.list.create({
    data: {
      boardId: board.id,
      name: "Done",
      order: 3,
      isDoneList: true,
    },
  });

  // Create 5 cards across lists
  const card1 = await prisma.card.create({
    data: {
      listId: todoList.id,
      title: "Design homepage mockup",
      description: "Create a mockup for the homepage layout",
      order: 1,
      labels: ["design"],
    },
  });

  const card2 = await prisma.card.create({
    data: {
      listId: todoList.id,
      title: "Set up development environment",
      description: "Install Node.js, PostgreSQL, and Redis",
      order: 2,
      labels: ["setup"],
    },
  });

  const card3 = await prisma.card.create({
    data: {
      listId: inProgressList.id,
      title: "Implement authentication",
      description: "Add JWT-based authentication system",
      order: 1,
      labels: ["backend"],
    },
  });

  const card4 = await prisma.card.create({
    data: {
      listId: inProgressList.id,
      title: "Build board list view",
      description: "Create the list component for displaying cards",
      order: 2,
      labels: ["frontend"],
    },
  });

  const card5 = await prisma.card.create({
    data: {
      listId: doneList.id,
      title: "Initialize git repository",
      description: "Set up monorepo structure with npm workspaces",
      order: 1,
      labels: ["setup"],
    },
  });

  // Create some card assignments
  await prisma.cardAssignee.create({
    data: {
      cardId: card3.id,
      userId: user1.id,
    },
  });

  await prisma.cardAssignee.create({
    data: {
      cardId: card4.id,
      userId: user2.id,
    },
  });

  // Create some notifications
  await prisma.notification.create({
    data: {
      userId: user2.id,
      type: "ADDED_TO_BOARD",
      boardId: board.id,
      actorId: user1.id,
      message: "You were added to the Project Planning board",
    },
  });

  await prisma.notification.create({
    data: {
      userId: user2.id,
      type: "CARD_ASSIGNED",
      cardId: card4.id,
      actorId: user1.id,
      message: "You were assigned to Build board list view",
    },
  });

  console.log("✓ Database seeded successfully");
  console.log(`  - Created 2 users`);
  console.log(`  - Created 1 board with 2 members`);
  console.log(`  - Created 3 lists`);
  console.log(`  - Created 5 cards`);
  console.log(`  - Created 2 card assignments`);
  console.log(`  - Created 2 notifications`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

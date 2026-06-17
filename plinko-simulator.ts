import Matter from "matter-js";

const rows = 16;
const width = 500;
const height = 640;
const sidePadding = Math.max(28, width * 0.07);
const top = Math.max(58, height * 0.09);
const availableHeight = height - top - 92;
const spacing = Math.min(
  (width - sidePadding * 2) / (rows + 1),
  availableHeight / rows,
);
const bucketY = top + rows * spacing + 20;
const bucketLeft = width / 2 - (rows * spacing) / 2;

const engine = Matter.Engine.create({
  gravity: { x: 0, y: 0.4, scale: 0.001 },
  enableSleeping: false,
});

const pegRadius = Math.max(2.2, Math.min(4.2, spacing * 0.1));
const bodies: Matter.Body[] = [];

for (let row = 0; row < rows; row += 1) {
  const pegCount = row + 3;
  const rowWidth = (pegCount - 1) * spacing;
  for (let column = 0; column < pegCount; column += 1) {
    const isOuter = column === 0 || column === pegCount - 1;
    bodies.push(
      Matter.Bodies.circle(
        width / 2 - rowWidth / 2 + column * spacing,
        top + row * spacing,
        pegRadius,
        {
          isStatic: true,
          label: "plinko-peg",
          restitution: isOuter ? 1.04 : 0.52,
          friction: 0.05,
        },
      ),
    );
  }
}

for (let index = 0; index <= rows; index += 1) {
  const x = bucketLeft + index * spacing;
  bodies.push(
    Matter.Bodies.rectangle(x, bucketY + 14, spacing * 0.92, 34, {
      isStatic: true,
      isSensor: true,
      label: `bucket:${index}`,
    }),
  );
}

bodies.push(
  Matter.Bodies.rectangle(width / 2, height + 30, width, 60, {
    isStatic: true,
    label: "floor",
  }),
);

Matter.Composite.add(engine.world, bodies);

// Multipliers
const halfHigh = [500, 130, 26, 9, 4, 2, 1, 0.2];
const highMultipliers = [...halfHigh, 0.2, ...[...halfHigh].reverse()];

const completedBalls = new Set<number>();
let totalWager = 0;
let totalPayout = 0;
let ballsCompleted = 0;
const totalBalls = 1000;
const results = new Array(17).fill(0);

Matter.Events.on(engine, "collisionStart", (event) => {
  for (const pair of event.pairs) {
    const ballBody =
      pair.bodyA.label === "plinko-ball"
        ? pair.bodyA
        : pair.bodyB.label === "plinko-ball"
          ? pair.bodyB
          : null;
    const bucketBody = pair.bodyA.label.startsWith("bucket:")
      ? pair.bodyA
      : pair.bodyB.label.startsWith("bucket:")
        ? pair.bodyB
        : null;

    if (!ballBody || !bucketBody) continue;
    
    if (completedBalls.has(ballBody.id)) continue;
    completedBalls.add(ballBody.id);
    
    Matter.Composite.remove(engine.world, ballBody);

    const bucketIndex = Number(bucketBody.label.split(":")[1]);
    const multiplier = highMultipliers[bucketIndex];
    const payout = 1 * multiplier; // 1 unit wager
    totalPayout += payout;
    results[bucketIndex]++;
    ballsCompleted++;
  }
});

for (let i = 0; i < totalBalls; i++) {
  const radius = Math.max(5, Math.min(7, spacing * 0.16));
  const offset = (Math.random() - 0.5) * spacing * 3.5;
  const ball = Matter.Bodies.circle(
    width / 2 + offset,
    top - spacing * 0.75,
    radius,
    {
      label: "plinko-ball",
      restitution: 0.4,
      collisionFilter: { group: -1 },
      friction: 0.05,
      frictionAir: 0.04,
      density: 0.008,
    },
  );
  Matter.Body.setVelocity(ball, {
    x: (Math.random() - 0.5) * 3.0,
    y: 0,
  });
  Matter.Composite.add(engine.world, ball);
  totalWager += 1;
}

// Fast forward simulation until all balls are complete
let ticks = 0;
while (ballsCompleted < totalBalls && ticks < 20000) {
  Matter.Engine.update(engine, 1000 / 60);
  ticks++;
}

console.log(`Results after ${ballsCompleted} balls:`);
console.log(`Total Wager: ${totalWager}`);
console.log(`Total Payout: ${totalPayout}`);
console.log(`RTP: ${(totalPayout / totalWager * 100).toFixed(2)}%`);
console.log("Bucket Hits:");
console.log(results);

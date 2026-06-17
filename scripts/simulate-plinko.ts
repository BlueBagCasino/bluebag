import Matter from "matter-js";

const STAKE_MULTIPLIERS: Record<number, Record<string, number[]>> = {
  8: {
    low: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
    medium: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
    high: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
  },
  9: {
    low: [5.6, 2, 1.6, 1, 0.7, 0.7, 1, 1.6, 2, 5.6],
    medium: [18, 4, 1.7, 0.9, 0.5, 0.5, 0.9, 1.7, 4, 18],
    high: [43, 7, 2, 0.6, 0.2, 0.2, 0.6, 2, 7, 43],
  },
  10: {
    low: [8.9, 3, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 3, 8.9],
    medium: [22, 5, 2, 1.4, 0.6, 0.4, 0.6, 1.4, 2, 5, 22],
    high: [76, 10, 3, 0.9, 0.3, 0.2, 0.3, 0.9, 3, 10, 76],
  },
  11: {
    low: [8.4, 3, 1.9, 1.3, 1, 0.7, 0.7, 1, 1.3, 1.9, 3, 8.4],
    medium: [24, 6, 3, 1.8, 0.7, 0.5, 0.5, 0.7, 1.8, 3, 6, 24],
    high: [120, 14, 5.2, 1.4, 0.4, 0.2, 0.2, 0.4, 1.4, 5.2, 14, 120],
  },
  12: {
    low: [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10],
    medium: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
    high: [170, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 170],
  },
  13: {
    low: [8.1, 4, 3, 1.9, 1.2, 0.9, 0.7, 0.7, 0.9, 1.2, 1.9, 3, 4, 8.1],
    medium: [43, 13, 6, 3, 1.3, 0.7, 0.4, 0.4, 0.7, 1.3, 3, 6, 13, 43],
    high: [260, 37, 11, 4, 1, 0.2, 0.2, 0.2, 0.2, 1, 4, 11, 37, 260],
  },
  14: {
    low: [7.1, 4, 1.9, 1.4, 1.3, 1.1, 1, 0.5, 1, 1.1, 1.3, 1.4, 1.9, 4, 7.1],
    medium: [58, 15, 7, 4, 1.9, 1, 0.5, 0.2, 0.5, 1, 1.9, 4, 7, 15, 58],
    high: [420, 53, 18, 5, 1.9, 0.3, 0.2, 0.2, 0.2, 0.3, 1.9, 5, 18, 53, 420],
  },
  15: {
    low: [7.1, 4, 1.9, 1.4, 1.3, 1.1, 1, 0.5, 0.5, 1, 1.1, 1.3, 1.4, 1.9, 4, 7.1],
    medium: [88, 18, 11, 5, 3, 1.3, 0.5, 0.3, 0.3, 0.5, 1.3, 3, 5, 11, 18, 88],
    high: [620, 83, 27, 8, 3, 0.5, 0.2, 0.2, 0.2, 0.2, 0.5, 3, 8, 27, 83, 620],
  },
  16: {
    low: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16],
    medium: [110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 110],
    high: [1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130, 1000],
  },
};

const DROPS_PER_CONFIG = 10000;
const MOBILE_WIDTH = 390;
const MOBILE_HEIGHT = 844;

async function runSimulations() {
  console.log(`Starting Plinko Mobile Simulation... (${DROPS_PER_CONFIG} drops per config)`);
  console.log(`Dimensions: ${MOBILE_WIDTH}x${MOBILE_HEIGHT}\n`);
  
  console.log("Rows | Risk   | RTP (%) | Edge (%) | Verdict");
  console.log("--------------------------------------------------");

  for (let rows = 8; rows <= 16; rows++) {
    for (const risk of ["low", "medium", "high"]) {
      const multipliers = STAKE_MULTIPLIERS[rows]?.[risk];
      if (!multipliers) continue;

      let totalWager = 0;
      let totalPayout = 0;
      
      const PHYSICS_WIDTH = 800;
      const PHYSICS_HEIGHT = 800;
      
      const sidePadding = Math.max(28, PHYSICS_WIDTH * 0.07);
      const top = Math.max(58, PHYSICS_HEIGHT * 0.09);
      const availableHeight = PHYSICS_HEIGHT - top - 92;
      const spacing = Math.min((PHYSICS_WIDTH - sidePadding * 2) / (rows + 1), availableHeight / rows);
      const bucketLeft = PHYSICS_WIDTH / 2 - (rows * spacing) / 2;
      const bucketY = top + rows * spacing + 20;
      
      // Initialize a fresh engine per config to prevent any memory/state leaks
      const engine = Matter.Engine.create({
        gravity: { x: 0, y: 0.4, scale: 0.001 },
        enableSleeping: false,
      });

      // Add pegs
      const pegs = [];
      for (let row = 0; row < rows; row++) {
        const rowPegs = row + 3;
        const rowWidth = (rowPegs - 1) * spacing;
        const rowOffset = PHYSICS_WIDTH / 2 - rowWidth / 2;
        for (let col = 0; col < rowPegs; col++) {
          const x = rowOffset + col * spacing;
          const y = top + row * spacing;
          const isOuter = col === 0 || col === rowPegs - 1;
          pegs.push(Matter.Bodies.circle(x, y, spacing * 0.12, { 
            isStatic: true, 
            restitution: isOuter ? 1.04 : 0.52, 
            friction: 0.05 
          }));
        }
      }
      
      // Add left/right walls to mimic boundaries
      const wallThickness = 60;
      pegs.push(Matter.Bodies.rectangle(0 - wallThickness / 2, PHYSICS_HEIGHT / 2, wallThickness, PHYSICS_HEIGHT * 2, { isStatic: true }));
      pegs.push(Matter.Bodies.rectangle(PHYSICS_WIDTH + wallThickness / 2, PHYSICS_HEIGHT / 2, wallThickness, PHYSICS_HEIGHT * 2, { isStatic: true }));
      
      Matter.Composite.add(engine.world, pegs);

      // To run quickly, we can drop batches of balls
      let dropsRemaining = DROPS_PER_CONFIG;
      const activeBalls = new Set<Matter.Body>();
      
      while (dropsRemaining > 0 || activeBalls.size > 0) {
        // Keep a reasonable number of balls in flight (e.g. 100) to speed up simulation without destroying collision accuracy
        while (activeBalls.size < 100 && dropsRemaining > 0) {
          const radius = Math.max(3, spacing * 0.16);
          const offset = (Math.random() - 0.5) * spacing * 1.5;
          const ball = Matter.Bodies.circle(
            PHYSICS_WIDTH / 2 + offset,
            top - spacing * 0.75,
            radius,
            {
              restitution: 0.5,
              friction: 0.05,
              frictionAir: 0.04,
              density: 0.008,
            }
          );
          Matter.Body.setVelocity(ball, { x: (Math.random() - 0.5) * 3.0, y: 0 });
          Matter.Composite.add(engine.world, ball);
          activeBalls.add(ball);
          dropsRemaining--;
          totalWager += 1;
        }

        // Step engine (16.666ms)
        Matter.Engine.update(engine, 16.666);

        // Check bounds
        for (const ball of activeBalls) {
          if (ball.position.y > bucketY) {
            // Settled
            const bucketIndex = Math.min(Math.max(Math.floor((ball.position.x - bucketLeft) / spacing), 0), rows);
            const payout = multipliers[bucketIndex] || 0;
            totalPayout += payout;
            
            Matter.Composite.remove(engine.world, ball);
            activeBalls.delete(ball);
          } else if (ball.position.x < -100 || ball.position.x > PHYSICS_WIDTH + 100 || ball.position.y > bucketY + 200) {
            // Out of bounds safety
            Matter.Composite.remove(engine.world, ball);
            activeBalls.delete(ball);
          }
        }
      }

      const rtp = (totalPayout / totalWager) * 100;
      const edge = 100 - rtp;
      const verdict = rtp <= 100 ? "PROFITABLE" : "LOSING MONEY";
      
      console.log(`${rows.toString().padStart(4)} | ${risk.padEnd(6)} | ${rtp.toFixed(2).padStart(7)} | ${edge.toFixed(2).padStart(8)} | ${verdict}`);
    }
  }
}

runSimulations().catch(console.error);

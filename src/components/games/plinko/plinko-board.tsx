"use client";

import Matter from "matter-js";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { useLiveBetsStore } from "@/stores/live-bets-store";
import { useWalletStore } from "@/stores/wallet-store";
import { playBetSound, playDropSound, playWinSound } from "@/lib/audio";
import {
  createPlinkoMultipliers,
  getBucketColor,
  type PlinkoRisk,
} from "./plinko-config";

export type PlinkoBoardHandle = {
  drop: (wager: number) => boolean;
};

type ActiveBall = {
  body: Matter.Body;
  betId: string;
  wager: number;
  multipliers: number[];
};

type Geometry = {
  width: number;
  height: number;
  containerWidth: number;
  containerHeight: number;
  scale: number;
  spacing: number;
  top: number;
  bucketY: number;
  bucketLeft: number;
  bucketWidth: number;
};

type PlinkoBoardProps = {
  rows: number;
  risk: PlinkoRisk;
  onDropComplete?: (payout: number, wager: number) => void;
};

export const PlinkoBoard = forwardRef<
  PlinkoBoardHandle,
  PlinkoBoardProps
>(function PlinkoBoard({ rows, risk, onDropComplete }, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const geometryRef = useRef<Geometry | null>(null);
  const ballsRef = useRef(new Map<number, ActiveBall>());
  const bucketPulseRef = useRef(new Map<number, number>());
  const pegPulseRef = useRef(new Map<number, number>());
  const multipliersRef = useRef(createPlinkoMultipliers(rows, risk));

  multipliersRef.current = createPlinkoMultipliers(rows, risk);

  useImperativeHandle(ref, () => ({
    drop(wager) {
      const engine = engineRef.current;
      const geometry = geometryRef.current;
      if (!engine || !geometry) return false;

      const wallet = useWalletStore.getState();
      const betId = wallet.placeBet("plinko", wager);
      if (!betId) return false;

      const radius = Math.max(3, geometry.spacing * 0.16);
      const offset = (Math.random() - 0.5) * geometry.spacing * 1.5;
      const ball = Matter.Bodies.circle(
        geometry.width / 2 + offset,
        geometry.top - geometry.spacing * 0.75,
        radius,
        {
          label: "plinko-ball",
          restitution: 0.5,
          collisionFilter: { group: -1 },
          friction: 0.05,
          frictionAir: 0.04,
          density: 0.008,
          render: { fillStyle: "#00e701" },
        },
      );

      Matter.Body.setVelocity(ball, {
        x: (Math.random() - 0.5) * 3.0,
        y: 0,
      });
      ballsRef.current.set(ball.id, {
        body: ball,
        betId,
        wager,
        multipliers: [...multipliersRef.current],
      });
      Matter.Composite.add(engine.world, ball);
      playBetSound();
      return true;
    },
  }));

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const canvasElement = canvas;
    const activeBalls = ballsRef.current;

    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 0.4, scale: 0.001 },
      enableSleeping: false,
    });
    engineRef.current = engine;
    let frameId = 0;
    let lastTime = performance.now();
    let disposed = false;

    function rebuild(containerWidth: number, containerHeight: number) {
      for (const ball of activeBalls.values()) {
        useWalletStore.getState().refundBet(ball.betId);
      }
      activeBalls.clear();
      bucketPulseRef.current.clear();
      pegPulseRef.current.clear();
      Matter.Composite.clear(engine.world, false, true);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasElement.width = Math.floor(containerWidth * dpr);
      canvasElement.height = Math.floor(containerHeight * dpr);
      canvasElement.style.width = `${containerWidth}px`;
      canvasElement.style.height = `${containerHeight}px`;

      const PHYSICS_WIDTH = 800;
      const scale = containerWidth / PHYSICS_WIDTH;
      const PHYSICS_HEIGHT = containerHeight / scale;

      const sidePadding = Math.max(28, PHYSICS_WIDTH * 0.07);
      const top = Math.max(58, PHYSICS_HEIGHT * 0.09);
      const availableHeight = PHYSICS_HEIGHT - top - 92;
      const spacing = Math.min(
        (PHYSICS_WIDTH - sidePadding * 2) / (rows + 1),
        availableHeight / rows,
      );
      const bucketWidth = spacing * 0.78;
      const bucketY = top + rows * spacing + 20;
      const bucketLeft = PHYSICS_WIDTH / 2 - (rows * spacing) / 2;
      geometryRef.current = {
        width: PHYSICS_WIDTH,
        height: PHYSICS_HEIGHT,
        containerWidth,
        containerHeight,
        scale,
        spacing,
        top,
        bucketY,
        bucketLeft,
        bucketWidth,
      };

      const pegRadius = Math.max(1.5, spacing * 0.12);
      const bodies: Matter.Body[] = [];

      for (let row = 0; row < rows; row += 1) {
        const pegCount = row + 3;
        const rowWidth = (pegCount - 1) * spacing;
        for (let column = 0; column < pegCount; column += 1) {
          const isOuter = column === 0 || column === pegCount - 1;
          bodies.push(
            Matter.Bodies.circle(
              PHYSICS_WIDTH / 2 - rowWidth / 2 + column * spacing,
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
        Matter.Bodies.rectangle(PHYSICS_WIDTH / 2, PHYSICS_HEIGHT + 30, PHYSICS_WIDTH, 60, {
          isStatic: true,
          label: "floor",
        }),
      );
      Matter.Composite.add(engine.world, bodies);
    }

    function settleCollision(event: Matter.IEventCollision<Matter.Engine>) {
      for (const pair of event.pairs) {
        const ballBody =
          pair.bodyA.label === "plinko-ball"
            ? pair.bodyA
            : pair.bodyB.label === "plinko-ball"
              ? pair.bodyB
              : null;
              
        const pegBody =
          pair.bodyA.label === "plinko-peg"
            ? pair.bodyA
            : pair.bodyB.label === "plinko-peg"
              ? pair.bodyB
              : null;
              
        if (pegBody && ballBody) {
          pegPulseRef.current.set(pegBody.id, performance.now());
          playDropSound();
        }
        const bucketBody = pair.bodyA.label.startsWith("bucket:")
          ? pair.bodyA
          : pair.bodyB.label.startsWith("bucket:")
            ? pair.bodyB
            : null;

        if (!ballBody || !bucketBody) continue;
        const activeBall = activeBalls.get(ballBody.id);
        if (!activeBall) continue;

        const bucketIndex = Number(bucketBody.label.split(":")[1]);
        const multiplier = activeBall.multipliers[bucketIndex] ?? 0;
        const payout = activeBall.wager * multiplier;
        const currency = useWalletStore.getState().currency;

        activeBalls.delete(ballBody.id);
        bucketPulseRef.current.set(bucketIndex, performance.now());
        Matter.Composite.remove(engine.world, ballBody);
        useWalletStore.getState().settleBet(activeBall.betId, payout);
        if (onDropComplete) onDropComplete(payout, activeBall.wager);
        
        useLiveBetsStore.getState().pushBet({
          id: activeBall.betId,
          user: "You",
          game: "plinko",
          wager: activeBall.wager,
          multiplier,
          profit: payout - activeBall.wager,
          currency,
        });

        if (multiplier >= 1.5) {
          playWinSound();
        }
      }
    }

    Matter.Events.on(engine, "collisionStart", settleCollision);

    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(320, Math.floor(entry.contentRect.width));
      const height = Math.max(320, Math.floor(entry.contentRect.height));
      rebuild(width, height);
    });
    observer.observe(container);

    function draw(now: number) {
      if (disposed) return;
      const geometry = geometryRef.current;
      const context = canvasElement.getContext("2d");
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (geometry && context) {
        const delta = Math.min(now - lastTime, 32);
        lastTime = now;
        Matter.Engine.update(engine, delta * 1.8);
        context.setTransform(dpr * geometry.scale, 0, 0, dpr * geometry.scale, 0, 0);
        context.clearRect(0, 0, geometry.width, geometry.height);

        const gradient = context.createRadialGradient(
          geometry.width / 2,
          geometry.height * 0.45,
          20,
          geometry.width / 2,
          geometry.height * 0.45,
          geometry.width * 0.55,
        );
        gradient.addColorStop(0, "rgba(22, 58, 73, .46)");
        gradient.addColorStop(1, "rgba(7, 24, 36, 0)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, geometry.width, geometry.height);

        for (const body of Matter.Composite.allBodies(engine.world)) {
          if (body.label === "plinko-peg") {
            const pulseAt = pegPulseRef.current.get(body.id) ?? 0;
            const pulseProgress = Math.min((now - pulseAt) / 300, 1);

            context.beginPath();
            context.arc(
              body.position.x,
              body.position.y,
              body.circleRadius ?? 3,
              0,
              Math.PI * 2,
            );
            
            if (pulseProgress < 1) {
              const intensity = 1 - pulseProgress;
              context.shadowColor = "#00e701";
              context.shadowBlur = 7 + 12 * intensity;
              context.fillStyle = `rgba(255, 255, 255, ${0.86 + 0.14 * intensity})`;
            } else {
              context.shadowColor = "rgba(255,255,255,.5)";
              context.shadowBlur = 7;
              context.fillStyle = "rgba(241, 247, 250, .86)";
            }
            
            context.fill();
            context.shadowBlur = 0;
          } else if (body.label === "plinko-ball") {
            context.beginPath();
            context.arc(
              body.position.x,
              body.position.y,
              body.circleRadius ?? 6,
              0,
              Math.PI * 2,
            );
            context.shadowColor = "#00e701";
            context.shadowBlur = 14;
            context.fillStyle = "#baffba";
            context.fill();
            context.shadowBlur = 0;
          }
        }

        const multipliers = multipliersRef.current;
        multipliers.forEach((multiplier, index) => {
          const x = geometry.bucketLeft + index * geometry.spacing;
          const pulseAt = bucketPulseRef.current.get(index) ?? 0;
          const pulseProgress = Math.min((now - pulseAt) / 280, 1);
          const scale =
            pulseProgress < 1
              ? 1 + Math.sin(pulseProgress * Math.PI) * 0.22
              : 1;
          const width = geometry.bucketWidth * scale;
          const height = 30 * scale;
          const color = getBucketColor(multiplier);

          context.save();
          context.translate(x, geometry.bucketY);
          context.fillStyle = color;
          context.shadowColor = color;
          context.shadowBlur = pulseProgress < 1 ? 20 : 7;
          context.beginPath();
          context.roundRect(-width / 2, -height / 2, width, height, 5);
          context.fill();
          context.shadowBlur = 0;
          context.fillStyle = multiplier >= 3 ? "#071824" : "#ffffff";
          context.font = `800 ${Math.max(8, Math.min(12, geometry.spacing * 0.22))}px var(--font-roboto-mono)`;
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.fillText(`${multiplier}×`, 0, 0);
          context.restore();
        });

        for (const [bodyId, ball] of activeBalls) {
          if (ball.body.position.y > geometry.height + 80) {
            activeBalls.delete(bodyId);
            if (ball.betId) {
              useWalletStore.getState().settleBet(ball.betId, 0);
              if (onDropComplete) onDropComplete(0, ball.wager);
            }
            Matter.Composite.remove(engine.world, ball.body);
          }
        }
      }

      frameId = requestAnimationFrame(draw);
    }

    frameId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      Matter.Events.off(engine, "collisionStart", settleCollision);
      for (const ball of activeBalls.values()) {
        useWalletStore.getState().refundBet(ball.betId);
      }
      activeBalls.clear();
      Matter.Composite.clear(engine.world, false, true);
      Matter.Engine.clear(engine);
      engineRef.current = null;
      geometryRef.current = null;
    };
  }, [rows]);

  return (
    <div
      ref={containerRef}
      className="relative min-h-[400px] sm:min-h-[520px] overflow-hidden bg-[#071824] xl:min-h-[640px]"
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      <div className="pointer-events-none absolute left-5 top-5 rounded-full border border-white/5 bg-black/20 px-4 py-2 font-mono text-[20px] font-bold uppercase tracking-[0.16em] text-muted/70 backdrop-blur">
        {rows} ROWS
      </div>
    </div>
  );
});

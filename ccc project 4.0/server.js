const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const LATE_PENALTY_PER_MINUTE = 4;
const MAX_BATCH_SIZE = 3;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function popcount(value) {
  let x = value;
  let count = 0;
  while (x > 0) {
    count += x & 1;
    x >>= 1;
  }
  return count;
}

function evaluateBatch(orders, idxs) {
  let mask = 0;
  for (const idx of idxs) {
    mask |= 1 << idx;
  }

  const delivered = Array(idxs.length).fill(false);
  let current = { x: 0, y: 0 };
  let currentTime = 0;
  let routeDistance = 0;
  let latePenalty = 0;
  const deliveryOrder = [];
  const arrivalTimes = [];

  for (let step = 0; step < idxs.length; step += 1) {
    let bestPos = -1;
    let bestDist = Number.POSITIVE_INFINITY;

    for (let p = 0; p < idxs.length; p += 1) {
      if (delivered[p]) {
        continue;
      }
      const orderIdx = idxs[p];
      const d = dist(current, orders[orderIdx].customer);
      if (d < bestDist) {
        bestDist = d;
        bestPos = p;
      }
    }

    const selected = idxs[bestPos];
    delivered[bestPos] = true;

    currentTime = Math.max(currentTime, orders[selected].prepTime);
    currentTime += bestDist;
    routeDistance += bestDist;
    deliveryOrder.push(selected);
    arrivalTimes.push(currentTime);

    const lateness = Math.max(0, currentTime - orders[selected].deadline);
    latePenalty += lateness * LATE_PENALTY_PER_MINUTE;

    current = orders[selected].customer;
  }

  return {
    mask,
    orderIndices: idxs,
    deliveryOrder,
    arrivalTimes,
    routeDistance,
    latePenalty,
    totalCost: routeDistance + latePenalty
  };
}

function generateAllBatches(orders) {
  const batches = [];
  const n = orders.length;

  for (let mask = 1; mask < (1 << n); mask += 1) {
    if (popcount(mask) > MAX_BATCH_SIZE) {
      continue;
    }

    const idxs = [];
    for (let i = 0; i < n; i += 1) {
      if (mask & (1 << i)) {
        idxs.push(i);
      }
    }
    batches.push(evaluateBatch(orders, idxs));
  }

  return batches;
}

function optimizeOrders(orders) {
  const n = orders.length;
  const fullMask = (1 << n) - 1;
  const batches = generateAllBatches(orders);

  const inf = Number.POSITIVE_INFINITY;
  const dp = Array(1 << n).fill(inf);
  const parentBatch = Array(1 << n).fill(-1);
  const parentMask = Array(1 << n).fill(-1);
  dp[0] = 0;

  for (let mask = 0; mask <= fullMask; mask += 1) {
    if (!Number.isFinite(dp[mask])) {
      continue;
    }

    for (let b = 0; b < batches.length; b += 1) {
      const bm = batches[b].mask;
      if (mask & bm) {
        continue;
      }

      const nextMask = mask | bm;
      const candidate = dp[mask] + batches[b].totalCost;
      if (candidate < dp[nextMask]) {
        dp[nextMask] = candidate;
        parentBatch[nextMask] = b;
        parentMask[nextMask] = mask;
      }
    }
  }

  if (!Number.isFinite(dp[fullMask])) {
    return { error: "No valid solution found." };
  }

  const chosenBatchIndices = [];
  let cur = fullMask;
  while (cur !== 0) {
    chosenBatchIndices.push(parentBatch[cur]);
    cur = parentMask[cur];
  }
  chosenBatchIndices.reverse();

  const optimizedPlan = chosenBatchIndices.map((batchIndex, i) => {
    const batch = batches[batchIndex];
    return {
      batchNumber: i + 1,
      orderIds: batch.orderIndices.map((idx) => orders[idx].id),
      deliveryOrderIds: batch.deliveryOrder.map((idx) => orders[idx].id),
      arrivalTimes: batch.arrivalTimes,
      routeDistance: batch.routeDistance,
      latePenalty: batch.latePenalty,
      totalCost: batch.totalCost
    };
  });

  return {
    orderCount: n,
    maxBatchSize: MAX_BATCH_SIZE,
    penaltyRate: LATE_PENALTY_PER_MINUTE,
    minimumTotalCost: dp[fullMask],
    optimizedPlan
  };
}

const sampleOrders = [
  { id: 1, restaurant: { x: 0, y: 0 }, customer: { x: 2, y: 3 }, prepTime: 2, deadline: 8 },
  { id: 2, restaurant: { x: 1, y: 0 }, customer: { x: 5, y: 1 }, prepTime: 1, deadline: 7 },
  { id: 3, restaurant: { x: 0, y: 1 }, customer: { x: 6, y: 5 }, prepTime: 3, deadline: 13 },
  { id: 4, restaurant: { x: 2, y: 2 }, customer: { x: 1, y: 6 }, prepTime: 2, deadline: 10 },
  { id: 5, restaurant: { x: 3, y: 1 }, customer: { x: 7, y: 2 }, prepTime: 4, deadline: 14 },
  { id: 6, restaurant: { x: 1, y: 3 }, customer: { x: 4, y: 7 }, prepTime: 5, deadline: 15 }
];

app.get("/api/orders/sample", (_req, res) => {
  res.json({ orders: sampleOrders });
});

app.post("/api/optimize", (req, res) => {
  const { orders } = req.body;
  if (!Array.isArray(orders) || orders.length === 0) {
    return res.status(400).json({ error: "Request body must contain a non-empty orders array." });
  }
  if (orders.length > 15) {
    return res.status(400).json({ error: "For demo performance, max 15 orders are supported." });
  }

  const result = optimizeOrders(orders);
  if (result.error) {
    return res.status(400).json(result);
  }
  return res.json(result);
});

app.listen(PORT, () => {
  console.log(`Food Delivery Optimizer running on http://localhost:${PORT}`);
});

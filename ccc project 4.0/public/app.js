const ordersInput = document.getElementById("ordersInput");
const output = document.getElementById("output");
const loadSampleBtn = document.getElementById("loadSampleBtn");
const optimizeBtn = document.getElementById("optimizeBtn");

function fmt(n) {
  return Number(n).toFixed(2);
}

function renderResult(data) {
  const lines = [];
  lines.push("=== Food Delivery Batch Optimizer ===");
  lines.push(`Orders: ${data.orderCount}`);
  lines.push(`Max batch size: ${data.maxBatchSize}`);
  lines.push(`Penalty rate: ${data.penaltyRate}`);
  lines.push("");

  for (const batch of data.optimizedPlan) {
    lines.push(`Batch ${batch.batchNumber}`);
    lines.push(`  Orders: ${batch.orderIds.map((id) => `#${id}`).join(" ")}`);
    lines.push(`  Delivery order: ${batch.deliveryOrderIds.map((id) => `#${id}`).join(" ")}`);
    lines.push(`  Route distance: ${fmt(batch.routeDistance)}`);
    lines.push(`  Late penalty: ${fmt(batch.latePenalty)}`);
    lines.push(`  Batch cost: ${fmt(batch.totalCost)}`);
    lines.push(`  Arrival times: ${batch.arrivalTimes.map((x) => fmt(x)).join(", ")}`);
    lines.push("");
  }

  lines.push(`Minimum total cost: ${fmt(data.minimumTotalCost)}`);
  output.classList.remove("muted");
  output.textContent = lines.join("\n");
}

async function loadSample() {
  output.classList.add("muted");
  output.textContent = "Loading sample orders...";
  try {
    const res = await fetch("/api/orders/sample");
    const data = await res.json();
    ordersInput.value = JSON.stringify(data.orders, null, 2);
    output.textContent = "Sample orders loaded. Click Optimize Batches.";
  } catch (err) {
    output.textContent = `Failed to load sample orders: ${err.message}`;
  }
}

async function optimize() {
  output.classList.add("muted");
  output.textContent = "Optimizing...";

  let orders;
  try {
    orders = JSON.parse(ordersInput.value);
  } catch (err) {
    output.textContent = `Invalid JSON: ${err.message}`;
    return;
  }

  try {
    const res = await fetch("/api/optimize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orders })
    });
    const data = await res.json();

    if (!res.ok) {
      output.textContent = data.error || "Optimization request failed.";
      return;
    }
    renderResult(data);
  } catch (err) {
    output.textContent = `Request failed: ${err.message}`;
  }
}

loadSampleBtn.addEventListener("click", loadSample);
optimizeBtn.addEventListener("click", optimize);

loadSample();

# Food Delivery Batch Optimizer (Web Version)

This project simulates a food delivery optimization system with:

- **Greedy Algorithm** for route planning inside each batch
- **Dynamic Programming (Bitmask DP)** for selecting the best batch combination

The objective is to minimize total delivery cost while considering preparation times and late-delivery penalties.

## Tech Stack

- **Frontend:** HTML, CSS, Vanilla JavaScript
- **Backend:** Node.js + Express

## Features

- Order dataset (restaurant -> customer)
- Batch generation with max size `3`
- Greedy nearest-next delivery sequence
- Delivery deadline handling
- Late delivery penalty system
- Final optimized delivery plan with minimum total cost

## Project Structure

```txt
server.js          -> Backend API + optimization logic
public/index.html  -> Frontend UI
public/styles.css  -> Frontend styling
public/app.js      -> Frontend interaction logic
```

## Run Locally

1. Install dependencies:

```bash
npm install
```

2. Start the server:

```bash
npm start
```

3. Open in browser:

[http://localhost:3000](http://localhost:3000)

## API Endpoints

- `GET /api/orders/sample`  
  Returns sample orders for quick testing.

- `POST /api/optimize`  
  Request body:

```json
{
  "orders": [
    {
      "id": 1,
      "restaurant": { "x": 0, "y": 0 },
      "customer": { "x": 2, "y": 3 },
      "prepTime": 2,
      "deadline": 8
    }
  ]
}
```

Returns optimized batches, delivery order, per-batch costs, and minimum total cost.

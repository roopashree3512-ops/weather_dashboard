# Weather Dashboard

A responsive MERN weather dashboard with live current conditions, an hourly outlook, a 7-day forecast, and saved cities.

## Stack

- **MongoDB + Mongoose** for saved cities
- **Express + Node.js** for the weather and favorites API
- **React + Vite** for the dashboard
- **Open-Meteo** for free weather and geocoding data (no API key required)

## Run locally

1. Install Node.js 20 or newer and start MongoDB locally, or prepare a MongoDB Atlas connection string.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` if you want saved cities.
3. From the project root, run:

   ```sh
   npm install
   npm run dev
   ```

4. Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

The Express API runs on port `5000` by default. Weather lookup works without MongoDB; saving and loading favorites requires a reachable MongoDB instance.

For a production frontend build, run `npm run build`. Start the API with `npm start`.

import "dotenv/config";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import favoritesRouter from "./routes/favorites.js";
import weatherRouter from "./routes/weather.js";

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.json({
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  });
});
app.use("/api/weather", weatherRouter);
app.use("/api/favorites", favoritesRouter);

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(error.status || 500).json({
    message: error.message || "An unexpected server error occurred."
  });
});

app.listen(port, () => {
  console.log(`Weather API listening on http://localhost:${port}`);
});

if (process.env.MONGODB_URI) {
  mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => console.log("Connected to MongoDB"))
    .catch((error) => console.error("Could not connect to MongoDB:", error.message));
} else {
  console.warn("MONGODB_URI is not set; saved cities will be unavailable.");
}

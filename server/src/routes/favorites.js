import { Router } from "express";
import mongoose from "mongoose";
import Favorite from "../models/Favorite.js";

const router = Router();

function requireDatabase(_request, _response, next) {
  if (mongoose.connection.readyState !== 1) {
    const error = new Error("Saved cities are unavailable because MongoDB is not connected.");
    error.status = 503;
    next(error);
    return;
  }
  next();
}

router.use(requireDatabase);

router.get("/", async (_request, response, next) => {
  try {
    const favorites = await Favorite.find().sort({ createdAt: 1 }).lean();
    response.json(favorites);
  } catch (error) {
    next(error);
  }
});

router.post("/", async (request, response, next) => {
  try {
    const { name, country = "", latitude, longitude } = request.body;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      response.status(400).json({ message: "A city name and valid coordinates are required." });
      return;
    }

    const favorite = await Favorite.findOneAndUpdate(
      { latitude, longitude },
      { $set: { name: name.trim(), country, latitude, longitude } },
      { new: true, upsert: true, runValidators: true }
    );
    response.status(201).json(favorite);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      response.status(400).json({ message: "Invalid saved city ID." });
      return;
    }
    const favorite = await Favorite.findByIdAndDelete(request.params.id);
    if (!favorite) {
      response.status(404).json({ message: "Saved city not found." });
      return;
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;

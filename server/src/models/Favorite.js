import mongoose from "mongoose";

const favoriteSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    country: { type: String, default: "" },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  { timestamps: true }
);

favoriteSchema.index({ latitude: 1, longitude: 1 }, { unique: true });

export default mongoose.model("Favorite", favoriteSchema);

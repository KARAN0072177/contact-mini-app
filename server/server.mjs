import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./config/db.mjs";
import contactRoutes from "./routes/contact.routes.mjs";

dotenv.config();

const app = express();

// middlewares
app.use(cors());
app.use(express.json());

// connect DB
connectDB();

// routes
app.use("/api/contacts", contactRoutes);

// test
app.get("/", (req, res) => {
  res.json({ message: "Contact API working 🚀" });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});
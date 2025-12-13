import express from "express";
import { Router } from "express";
import indexRouter from "./routes/index.js";
import authRouter from "./routes/auth.js";
import commandsRouter from "./routes/commands.js";
import serversRouter from "./routes/servers.js";
import userRouter from "./routes/user.js";

const router = Router();

// Serve public folder 
router.use(express.static("server/public"));


// Routes
router.use("/api", indexRouter);
router.use("/api/auth", authRouter);
router.use("/api/servers", serversRouter);
router.use("/api/commands", commandsRouter);
router.use("/api/user", userRouter);

export default router;
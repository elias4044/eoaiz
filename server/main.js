import { Router } from "express";

const router = Router();

// example request
router.get("/", (req, res) => {
    res.send("Hello World!");
});

export default router;
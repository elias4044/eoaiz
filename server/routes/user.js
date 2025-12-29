import { Router } from "express";
import { ensureFreshToken } from "../middleware/refreshToken.js";
import fetch from "node-fetch";
const router = Router();

router.get("/", ensureFreshToken, (req, res) => {
    // Get info about the user
    if (!req.access_token)
        return res.status(401).send({ error: "Not logged in" });

    fetch("https://discord.com/api/v10/users/@me", {
        headers: {
            Authorization: `Bearer ${req.access_token}`
        }
    })
        .then(res => res.json())
        .then(user => {
            res.send({ user });
        });
});

export default router;

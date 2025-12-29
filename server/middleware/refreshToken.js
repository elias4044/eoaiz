import fetch from "node-fetch";
import { db } from "../../lib/firebase.js";
import { verifyAuthToken } from "../../lib/jwt.js";

export async function ensureFreshToken(req, res, next) {
    const token = req.cookies.auth_token;
    if (!token) return res.status(401).send({ error: "Not logged in" });

    const decoded = await verifyAuthToken(token);
    if (!decoded) return res.status(401).send({ error: "Invalid token" });

    req.userId = decoded.userId;
    const userId = decoded.userId;

    const doc = await db.collection("sessions").doc(userId).get();
    if (!doc.exists) return res.status(401).send({ error: "Session expired" });

    let { access_token, refresh_token, expires_at } = doc.data();

    const isExpired = Date.now() > expires_at - 5000;

    if (!isExpired) {
        req.access_token = access_token;
        return next();
    }

    // Refresh token
    const body = new URLSearchParams({
        client_id: process.env.BOT_CLIENT_ID,
        client_secret: process.env.BOT_CLIENT_SECRET,
        grant_type: "refresh_token",
        refresh_token
    });

    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body
    });

    const data = await tokenRes.json();
    if (!data.access_token) {
        await db.collection("sessions").doc(userId).delete();
        return res.status(401).send({ error: "Token refresh failed" });
    }

    // Save new tokens
    await db.collection("sessions").doc(userId).set({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: Date.now() + data.expires_in * 1000
    });

    req.access_token = data.access_token;
    next();
}

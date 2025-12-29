import { Router } from "express";
import fetch from "node-fetch";
import { db } from "../../lib/firebase.js";
import { signAuthToken } from "../../lib/jwt.js";

const router = Router();

// LOGIN — redirect to Discord
router.get("/login", (req, res) => {
    const redirect = encodeURIComponent(process.env.OAUTH_REDIRECT);

    const url =
        `https://discord.com/oauth2/authorize?client_id=${process.env.BOT_CLIENT_ID}` +
        `&redirect_uri=${redirect}` +
        `&response_type=code` +
        `&scope=identify%20guilds`;

    res.redirect(url);
});

// CALLBACK — exchange code and set cookie
router.get("/callback", async (req, res) => {
    const code = req.query.code;
    if (!code) return res.status(400).send("Missing code");

    // Exchange code for tokens
    const body = new URLSearchParams({
        client_id: process.env.BOT_CLIENT_ID,
        client_secret: process.env.BOT_CLIENT_SECRET,
        grant_type: "authorization_code",
        code,
        redirect_uri: process.env.OAUTH_REDIRECT,
    });

    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body
    });

    const data = await tokenRes.json();
    if (!data.access_token) return res.status(400).send("OAuth failed");

    // Fetch user info
    const userRes = await fetch("https://discord.com/api/v10/users/@me", {
        headers: { Authorization: `Bearer ${data.access_token}` }
    });

    const user = await userRes.json();

    // Save tokens in Firebase
    await db.collection("sessions").doc(user.id).set({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: Date.now() + data.expires_in * 1000
    });

    // Create JWT cookie
    const jwtToken = signAuthToken(user.id);

    res.cookie("auth_token", jwtToken, {
        httpOnly: true,
        secure: true, // ONLY DISABLE IN DEVELOPMENT
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
    });

    res.redirect("/dashboard");
});

router.get('/logout', (req, res) => {
  res.clearCookie('auth_token', { path: '/' }); 
  res.redirect('/');
});

export default router;

import { verifyAuthToken } from "../../lib/jwt.js";

export async function authUser(req, res, next) {
    const token = req.cookies.auth_token;
    if (!token) return res.status(401).send({ error: "Not logged in" });

    const decoded = await verifyAuthToken(token);
    if (!decoded) return res.status(401).send({ error: "Invalid token" });

    req.userId = decoded.userId;
    next();
}

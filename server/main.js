import { Router } from "express";
import { db } from "../lib/firebase.js";

const router = Router();

// example request
router.get("/", (req, res) => {
    res.send("Hello World!");
});

// Expects following:
/* 
HEADER:
server-id: abc123

*/
router.get("/api/commands", async (req, res) => {
    try {
        const snap = await db.collection("servers").get();

        const result = snap.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        res.json(result);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch servers" });
    }
});

// Expects following:
/* 
HEADER:
server-id: abc123


BODY:
{
  "command": "mod",
  "conditions": { ... }
}

*/
router.post("/api/commands", async (req, res) => {
    try {
        const serverId = req.headers["server-id"];
        if (!serverId) {
            return res.status(400).json({ error: "Missing server-id header" });
        }

        const { command, conditions } = req.body;

        if (!command || !conditions) {
            return res.status(400).json({ error: "Missing command or conditions" });
        }

        // path: servers/{serverId}/commands/{command}
        const ref = db
            .collection("servers")
            .doc(serverId)
            .collection("commands")
            .doc(command);

        await ref.set(
            { conditions },
            { merge: true }                 // <— prevents overwriting other fields accidentally
        );

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to save command" });
    }
});



export default router;
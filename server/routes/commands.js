import { Router } from "express";
import { db } from "../../lib/firebase.js";
import authServer from "../middleware/authServer.js";
import { ensureFreshToken } from "../middleware/refreshToken.js";
import { authUser } from "../middleware/authUser.js";

const router = Router();

// Helper: recursively remove empty strings, null, undefined,
// and empty objects/arrays. Keep numbers (including 0) and booleans.
function cleanObject(obj) {
  if (obj === null || obj === undefined) return undefined;

  // primitives other than string
  if (typeof obj !== "object") {
    if (typeof obj === "string") {
      const trimmed = obj.trim();
      return trimmed === "" ? undefined : trimmed;
    }

    if (typeof obj === "boolean") {
      if (obj) return obj;
      return undefined;
    }
    
    if (typeof obj === "number") {
      if (obj !== 0) return obj;
      return undefined;
    }

    return obj;
  }

  // arrays: clean each item, keep only non-empty items
  if (Array.isArray(obj)) {
    const cleanedArr = obj
      .map(item => cleanObject(item))
      .filter(item => item !== undefined);

    return cleanedArr.length > 0 ? cleanedArr : undefined;
  }

  // plain object: recurse and keep keys with non-empty values
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const cleaned = cleanObject(v);
    if (cleaned !== undefined) out[k] = cleaned;
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

// Get all commands for a server
router.get("/:serverId",  ensureFreshToken, authServer, async (req, res) => {
  const serverId = req.params.serverId;

  const snapshot = await db
    .collection("servers")
    .doc(serverId)
    .collection("commands")
    .get();

  const commands = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  res.send({ commands });
});

// Create command
router.post("/:serverId",  ensureFreshToken, authServer, async (req, res) => {
  try {
    const serverId = req.params.serverId;
    const { name, description, conditions, reward } = req.body;

    if (!name || typeof name !== "string") {
      return res.status(400).send({ success: false, error: "Missing or invalid name" });
    }

    const cleanedConditions = cleanObject(conditions);

    const payload = {};
    if (description !== undefined) payload.description = description;
    if (cleanedConditions !== undefined) payload.conditions = cleanedConditions;
    if (reward !== undefined) payload.reward = reward;

    await db
      .collection("servers")
      .doc(serverId)
      .collection("commands")
      .doc(name)
      .set(payload, { merge: true });

    res.send({ success: true });
  } catch (err) {
    console.error("Create command error:", err);
    res.status(500).send({ success: false, error: "Server error" });
  }
});

// Update existing command
router.put("/:serverId/:commandName",  ensureFreshToken, authServer, async (req, res) => {
  try {
    const { serverId, commandName } = req.params;
    const { description, conditions, reward } = req.body;

    const ref = db
      .collection("servers")
      .doc(serverId)
      .collection("commands")
      .doc(commandName);

    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return res.status(404).send({ success: false, error: "Command not found" });
    }

    const cleanedConditions = cleanObject(conditions);
    
    const updateData = {};
    if (description !== undefined) updateData.description = description;
    if (reward !== undefined) updateData.reward = reward;
    // only set conditions if cleaned has something
    if (cleanedConditions !== undefined) updateData.conditions = cleanedConditions;
    
    
    if (Object.keys(updateData).length === 0) {
      return res.status(400).send({ success: false, error: "Nothing to update" });
    }

    await ref.update(updateData);

    res.send({ success: true });
  } catch (err) {
    console.error("Update command error:", err);
    res.status(500).send({ success: false, error: "Server error" });
  }
});

// Delete command
router.delete("/:serverId/:commandName",  ensureFreshToken, authServer, async (req, res) => {
  try {
    const { serverId, commandName } = req.params;

    await db
      .collection("servers")
      .doc(serverId)
      .collection("commands")
      .doc(commandName)
      .delete();

    res.send({ success: true });
  } catch (err) {
    console.error("Delete command error:", err);
    res.status(500).send({ success: false, error: "Server error" });
  }
});

export default router;

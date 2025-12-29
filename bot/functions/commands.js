import { db } from "../../lib/firebase.js";

export async function getCommands(serverId) {
    try {
        if (!serverId) throw new Error("Missing serverId");

        const snap = await db
            .collection("servers")
            .doc(serverId)
            .collection("commands")
            .get();

        // Convert Firestore docs → JS objects
        const commands = snap.docs.map(doc => ({
            name: doc.id,
            ...doc.data()
        }));

        return { success: true, commands };
    } catch (err) {
        console.error("Error fetching commands:", err);
        return { success: false, error: err.message };
    }
}

export async function createCommand(serverId, commandName, description, conditions, reward = null) {
    try {
        if (!serverId) throw new Error("Missing serverId");

        const commandData = {
            description,
            conditions
        };

        // Add reward if provided
        if (reward) {
            commandData.reward = reward;
        }

        const docRef = db
            .collection("servers")
            .doc(serverId)
            .collection("commands")
            .doc(commandName);

        await docRef.set(commandData, { merge: true });

        return { success: true };
    } catch (err) {
        console.error("Error creating command:", err);
        return { success: false, error: err.message };
    }
}

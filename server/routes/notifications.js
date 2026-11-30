import express from "express";
import Notification from "../models/Notification.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { syncDueReminders } from "../services/dueReminders.js";

const router = express.Router();

router.use(requireAuth, requireRole("member"));

// Newest first. Notifications are never removed when read, so they stay available to re-read.
router.get("/", async (req, res) => {
    try {
        try {
            // Add reminders for books that are due soon or past due. Never block the list if this fails.
            await syncDueReminders(req.user.profile_id);
        } catch (error) {
            console.error("Could not update due reminders:", error.message);
        }

        const notifications = await Notification.find({ user_id: req.user.profile_id })
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();
        res.json(notifications.map((notification) => ({ ...notification, kind: notification.kind ?? "wishlist" })));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.put("/read-all", async (req, res) => {
    try {
        await Notification.updateMany(
            { user_id: req.user.profile_id, readAt: null },
            { readAt: new Date() }
        );
        res.json({ message: "All notifications marked as read" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.put("/:id/read", async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, user_id: req.user.profile_id, readAt: null },
            { readAt: new Date() },
            { new: true }
        );
        if (!notification) return res.status(404).json({ message: "Notification not found" });
        res.json(notification);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;

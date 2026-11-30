
const express = require("express");
const router = express.Router();

const Notification = require("../models/Notification");
const authMiddleware = require("../middleware/authMiddleware");

// Get all notifications
router.get("/", authMiddleware, async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user
        })
        .populate("sender", "name username")
        .populate("post", "content")
        .sort({ createdAt: -1 });

        res.json(notifications);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to load notifications"
        });
    }
});

// Mark all notifications as read
router.put("/read-all", authMiddleware, async (req, res) => {
    try {
        await Notification.updateMany(
            { recipient: req.user },
            { isRead: true }
        );

        res.json({
            message: "All notifications marked as read"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to update notifications"
        });
    }
});

// Mark one notification as read
router.put("/:id/read", authMiddleware, async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                recipient: req.user
            },
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        res.json({
            message: "Notification marked as read"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to update notification"
        });
    }
});

module.exports = router;

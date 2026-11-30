
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");

const router = express.Router();

const User = require("../models/User");
const Notification = require("../models/Notification");
const authMiddleware = require("../middleware/authMiddleware");

// ==========================================
// PROFILE IMAGE UPLOAD CONFIGURATION
// ==========================================

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, "../uploads"));
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        cb(null, `${req.user}-${Date.now()}${extension}`);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 2 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, PNG and WEBP images are allowed"));
        }
    }
});

// ==========================================
// GET MY PROFILE
// ==========================================

router.get("/me", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json(user);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to load profile"
        });
    }
});

// ==========================================
// UPDATE MY PROFILE
// ==========================================

router.put("/me", authMiddleware, async (req, res) => {
    try {
        const { name, bio } = req.body;

        const user = await User.findById(req.user);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    message: "Name cannot be empty"
                });
            }

            user.name = name.trim();
        }

        if (bio !== undefined) {
            user.bio = bio.trim();
        }

        await user.save();

        res.json({
            message: "Profile updated successfully",
            user: await User.findById(req.user).select("-password")
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to update profile"
        });
    }
});

// ==========================================
// UPLOAD PROFILE PICTURE
// ==========================================

router.post(
    "/me/profile-image",
    authMiddleware,
    (req, res, next) => {
        upload.single("profileImage")(req, res, (error) => {
            if (error) {
                return res.status(400).json({
                    message: error.message
                });
            }

            next();
        });
    },

    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    message: "Please select an image"
                });
            }

            const user = await User.findById(req.user);

            if (!user) {
                return res.status(404).json({
                    message: "User not found"
                });
            }

            user.profileImage = `/uploads/${req.file.filename}`;

            await user.save();

            res.json({
                message: "Profile picture uploaded successfully",
                user: await User.findById(req.user).select("-password")
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message: "Profile image upload failed"
            });
        }
    }
);

// ==========================================
// SEARCH USERS
// ==========================================

router.get("/search", authMiddleware, async (req, res) => {
    try {
        const searchText = (req.query.q || "").trim();

        if (!searchText) {
            return res.json([]);
        }

        const safeSearch = searchText.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );

        const users = await User.find({
            _id: { $ne: req.user },

            $or: [
                {
                    name: {
                        $regex: safeSearch,
                        $options: "i"
                    }
                },
                {
                    username: {
                        $regex: safeSearch,
                        $options: "i"
                    }
                }
            ]
        })
            .select("-password")
            .limit(20);

        res.json(users);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "User search failed"
        });
    }
});

// ==========================================
// GET ALL USERS
// ==========================================

router.get("/", authMiddleware, async (req, res) => {
    try {
        const users = await User.find({
            _id: { $ne: req.user }
        }).select("-password");

        res.json(users);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to load users"
        });
    }
});

// ==========================================
// GET USER'S FOLLOWERS
// ==========================================

router.get("/:id/followers", authMiddleware, async (req, res) => {
    try {
        const userId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(userId)
            .populate("followers", "name username profileImage bio");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json(user.followers);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to load followers"
        });
    }
});

// ==========================================
// GET USER'S FOLLOWING
// ==========================================

router.get("/:id/following", authMiddleware, async (req, res) => {
    try {
        const userId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(userId)
            .populate("following", "name username profileImage bio");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json(user.following);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to load following"
        });
    }
});

// ==========================================
// GET PUBLIC PROFILE
// ==========================================

router.get("/:id", authMiddleware, async (req, res) => {
    try {
        const userId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(userId)
            .select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json(user);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to load public profile"
        });
    }
});

// ==========================================
// FOLLOW USER
// ==========================================

router.put("/:id/follow", authMiddleware, async (req, res) => {
    try {
        const targetUserId = req.params.id;
        const currentUserId = req.user;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        if (targetUserId === currentUserId.toString()) {
            return res.status(400).json({
                message: "You cannot follow yourself"
            });
        }

        const targetUser = await User.findById(targetUserId);
        const currentUser = await User.findById(currentUserId);

        if (!targetUser || !currentUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const alreadyFollowing = currentUser.following.some(
            id => id.toString() === targetUserId
        );

        if (!alreadyFollowing) {
            await User.findByIdAndUpdate(currentUserId, {
                $addToSet: {
                    following: targetUserId
                }
            });

            await User.findByIdAndUpdate(targetUserId, {
                $addToSet: {
                    followers: currentUserId
                }
            });

            await Notification.create({
                recipient: targetUserId,
                sender: currentUserId,
                type: "follow",
                message: `${currentUser.name} started following you`
            });
        }

        res.json({
            message: "User followed successfully",
            following: true
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to follow user"
        });
    }
});

// ==========================================
// UNFOLLOW USER
// ==========================================

router.put("/:id/unfollow", authMiddleware, async (req, res) => {
    try {
        const targetUserId = req.params.id;
        const currentUserId = req.user;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        if (targetUserId === currentUserId.toString()) {
            return res.status(400).json({
                message: "You cannot unfollow yourself"
            });
        }

        const targetUser = await User.findById(targetUserId);

        if (!targetUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        await User.findByIdAndUpdate(currentUserId, {
            $pull: {
                following: targetUserId
            }
        });

        await User.findByIdAndUpdate(targetUserId, {
            $pull: {
                followers: currentUserId
            }
        });

        res.json({
            message: "User unfollowed successfully",
            following: false
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to unfollow user"
        });
    }
});

module.exports = router;

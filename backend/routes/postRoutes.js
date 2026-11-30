
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const Post = require("../models/Post");
const Notification = require("../models/Notification");
const authMiddleware = require("../middleware/authMiddleware");

// =====================================
// CREATE A NEW POST
// =====================================

router.post("/", authMiddleware, async (req, res) => {
    try {
        const { content } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({
                message: "Post content cannot be empty"
            });
        }

        if (content.trim().length > 1000) {
            return res.status(400).json({
                message: "Post cannot exceed 1000 characters"
            });
        }

        const post = await Post.create({
            user: req.user,
            content: content.trim()
        });

        const populatedPost = await Post.findById(post._id)
            .populate("user", "name username profileImage");

        res.status(201).json({
            message: "Post created successfully",
            post: populatedPost
        });

    } catch (error) {
        console.error("Create Post Error:", error);

        res.status(500).json({
            message: "Failed to create post"
        });
    }
});


// =====================================
// GET ALL POSTS
// =====================================

router.get("/", async (req, res) => {
    try {
        const posts = await Post.find()
            .populate("user", "name username profileImage")
            .populate(
                "comments.user",
                "name username profileImage"
            )
            .sort({ createdAt: -1 });

        res.json(posts);

    } catch (error) {
        console.error("Get Posts Error:", error);

        res.status(500).json({
            message: "Failed to load posts"
        });
    }
});


// =====================================
// LIKE / UNLIKE A POST
// =====================================

router.put("/:id/like", authMiddleware, async (req, res) => {
    try {
        const postId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json({
                message: "Invalid post ID"
            });
        }

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        const userId = req.user.toString();

        const alreadyLiked = post.likes.some(
            id => id.toString() === userId
        );

        if (alreadyLiked) {
            // Unlike post
            post.likes.pull(req.user);

            await post.save();

            return res.json({
                message: "Post unliked successfully",
                liked: false,
                likesCount: post.likes.length
            });
        }

        // Like post
        post.likes.addToSet(req.user);

        await post.save();

        // Send notification to post owner
        if (post.user.toString() !== userId) {
            await Notification.create({
                recipient: post.user,
                sender: req.user,
                type: "like",
                post: post._id,
                message: "liked your post"
            });
        }

        res.json({
            message: "Post liked successfully",
            liked: true,
            likesCount: post.likes.length
        });

    } catch (error) {
        console.error("Like Post Error:", error);

        res.status(500).json({
            message: "Failed to like post"
        });
    }
});


// =====================================
// ADD A COMMENT
// =====================================

router.post("/:id/comment", authMiddleware, async (req, res) => {
    try {
        const postId = req.params.id;
        const { text } = req.body;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json({
                message: "Invalid post ID"
            });
        }

        if (!text || !text.trim()) {
            return res.status(400).json({
                message: "Comment cannot be empty"
            });
        }

        if (text.trim().length > 500) {
            return res.status(400).json({
                message: "Comment cannot exceed 500 characters"
            });
        }

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        // Add comment
        post.comments.push({
            user: req.user,
            text: text.trim()
        });

        await post.save();

        // Send notification to post owner
        if (post.user.toString() !== req.user.toString()) {
            await Notification.create({
                recipient: post.user,
                sender: req.user,
                type: "comment",
                post: post._id,
                message: "commented on your post"
            });
        }

        const updatedPost = await Post.findById(postId)
            .populate("user", "name username profileImage")
            .populate(
                "comments.user",
                "name username profileImage"
            );

        res.status(201).json({
            message: "Comment added successfully",
            post: updatedPost
        });

    } catch (error) {
        console.error("Add Comment Error:", error);

        res.status(500).json({
            message: "Failed to add comment"
        });
    }
});


// =====================================
// DELETE MY OWN POST
// =====================================

router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const postId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json({
                message: "Invalid post ID"
            });
        }

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        // Check post ownership
        if (post.user.toString() !== req.user.toString()) {
            return res.status(403).json({
                message: "You can only delete your own posts"
            });
        }

        await Post.findByIdAndDelete(postId);

        // Remove notifications related to this post
        await Notification.deleteMany({
            post: postId
        });

        res.json({
            message: "Post deleted successfully"
        });

    } catch (error) {
        console.error("Delete Post Error:", error);

        res.status(500).json({
            message: "Failed to delete post"
        });
    }
});


module.exports = router;

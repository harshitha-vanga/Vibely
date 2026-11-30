
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

// =====================================
// USER REGISTRATION
// =====================================

router.post("/register", async (req, res) => {
    console.log("Registration request received");

    try {
        const { name, username, email, password } = req.body;

        // Validate input
        if (!name || !username || !email || !password) {
            return res.status(400).json({
                message: "Please fill in all fields"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const cleanName = name.trim();
        const cleanUsername = username.trim().toLowerCase();
        const cleanEmail = email.trim().toLowerCase();

        // Check MongoDB connection
        if (User.db.readyState !== 1) {
            return res.status(503).json({
                message: "Database is not connected. Please try again."
            });
        }

        // Check existing user
        console.log("Checking MongoDB for existing user...");

        const existingUser = await User.findOne({
            $or: [
                { email: cleanEmail },
                { username: cleanUsername }
            ]
        }).maxTimeMS(10000);

        console.log("MongoDB query completed");

        if (existingUser) {
            return res.status(409).json({
                message: "Email or username already exists"
            });
        }

        // Hash password
        console.log("Encrypting password...");

        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        console.log("Creating user...");

        const user = await User.create({
            name: cleanName,
            username: cleanUsername,
            email: cleanEmail,
            password: hashedPassword
        });

        console.log("Registration completed successfully");

        return res.status(201).json({
            message: "Registration successful",
            user: {
                _id: user._id,
                name: user.name,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Registration Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email or username already exists"
            });
        }

        if (error.name === "MongooseError" ||
            error.name === "MongoServerSelectionError") {
            return res.status(503).json({
                message: "Database operation failed. Please try again."
            });
        }

        return res.status(500).json({
            message: "Registration failed",
            error: error.message
        });
    }
});


// =====================================
// USER LOGIN
// =====================================

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password"
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from .env");
        }

        const cleanEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: cleanEmail
        }).maxTimeMS(10000);

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        console.log("User login successful");

        return res.status(200).json({
            message: "Login successful",
            token,
            user: {
                _id: user._id,
                name: user.name,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            message: "Login failed",
            error: error.message
        });
    }
});

module.exports = router;

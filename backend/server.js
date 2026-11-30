
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

// Database connection
const connectDB = require("./config/db");

// Create Express application
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve uploaded profile pictures
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// Home route
app.get("/", (req, res) => {
    res.send("Welcome to Vibely Social Media Platform API!");
});

// Health check route
app.get("/health", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "Vibely server is working successfully!"
    });
});

// API routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/posts", require("./routes/postRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));

// Server port
const PORT = process.env.PORT || 5051;

// Start server after database connection
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, "127.0.0.1", () => {
            console.log(`Vibely server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Vibely startup error:", error.message);
        process.exit(1);
    }
};

startServer();


const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./db");
const taskRoutes = require("./routes/taskRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Task Routes
app.use("/api/tasks", taskRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("MERN Task Manager Backend is Running!");
});

// Server Port
const PORT = process.env.PORT || 5000;

// Connect Database and Start Server
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});

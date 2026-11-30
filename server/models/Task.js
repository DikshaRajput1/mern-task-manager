
const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            default: ""
        },
        dueDate: {
            type: Date,
            default: null
        },
        priority: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Low"
        },
        completed: {
            type: Boolean,
            default: false
        },
        status: {
            type: String,
            enum: ["Pending", "In Progress", "Completed"],
            default: "Pending"
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);

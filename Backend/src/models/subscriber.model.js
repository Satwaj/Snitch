import mongoose from "mongoose"

const subscriberSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true }
}, { timestamps: true })

const subscriberModel = mongoose.model("subscriber", subscriberSchema)

export default subscriberModel

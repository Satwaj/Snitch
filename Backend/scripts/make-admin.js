// Usage: npm run make-admin -- someone@example.com
import mongoose from "mongoose"
import connectDB from "../src/config/db.js"
import userModel from "../src/models/user.model.js"

const email = process.argv[ 2 ]?.trim().toLowerCase()

if (!email) {
    console.error("Usage: npm run make-admin -- someone@example.com")
    process.exit(1)
}

await connectDB()
const { matchedCount } = await userModel.updateOne({ email }, { role: "admin" })
console.log(matchedCount ? `${email} is now an admin` : `No account found for ${email}`)
await mongoose.disconnect()

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const addressSchema = new mongoose.Schema({
    fullname: { type: String, required: true },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: String,
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true, default: "India" },
    isDefault: { type: Boolean, default: false }
})

const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    contact: { type: String, required: false },
    password: {
        type: String,
        select: false,
        required: function () {
            return !this.googleId;
        }
    },
    fullname: { type: String, required: true },
    role: {
        type: String,
        enum: [ "buyer", "seller", "admin" ],
        default: "buyer"
    },
    // Sellers from before approval existed have no value here and count as approved
    sellerStatus: {
        type: String,
        enum: [ "pending", "approved", "blocked" ]
    },
    googleId: {
        type: String,
    },
    addresses: [ addressSchema ],
    wishlist: [ { type: mongoose.Schema.Types.ObjectId, ref: "product" } ]
})

userSchema.index({ sellerStatus: 1 }, { sparse: true })

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    const hash = await bcrypt.hash(this.password, 10);
    this.password = hash;
})

userSchema.methods.comparePassword = async function (password) {
    // Google accounts have no password; bcrypt throws when given undefined
    if (!this.password) return false
    return await bcrypt.compare(password, this.password);
}

const userModel = mongoose.model('User', userSchema);

export default userModel

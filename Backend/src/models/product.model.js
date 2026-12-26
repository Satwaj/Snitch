import mongoose from 'mongoose';
import priceSchema from './price.schema.js';

export const CATEGORIES = [ "Streetwear", "Essentials", "Outerwear", "Footwear", "Accessories" ]

const imageSchema = [ { url: { type: String, required: true } } ]

const productSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    category: {
        type: String,
        enum: CATEGORIES
    },
    price: {
        type: priceSchema,
        required: true
    },
    // Original price, shown struck through when higher than `price`
    compareAtAmount: Number,
    images: imageSchema,
    variants: [
        {
            images: imageSchema,
            stock: {
                type: Number,
                default: 0,
                min: 0
            },
            attributes: {
                type: Map,
                of: String
            },
            price: {
                type: priceSchema
            }
        },
    ],
    rating: {
        average: { type: Number, default: 0 },
        count: { type: Number, default: 0 }
    },
    sold: { type: Number, default: 0 }
}, { timestamps: true })

productSchema.index({ createdAt: -1 })
productSchema.index({ category: 1, createdAt: -1 })
productSchema.index({ "price.amount": 1 })
productSchema.index({ seller: 1, createdAt: -1 })

const productModel = mongoose.model('product', productSchema);

export default productModel;

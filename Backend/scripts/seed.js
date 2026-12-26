// Fills a LOCAL database with demo products. Refuses to run against anything else.
import mongoose from "mongoose"
import { config } from "../src/config/config.js"
import connectDB from "../src/config/db.js"
import couponModel from "../src/models/coupon.model.js"
import productModel from "../src/models/product.model.js"
import userModel from "../src/models/user.model.js"

const { hostname } = new URL(config.MONGO_URI)
if (![ "localhost", "127.0.0.1" ].includes(hostname)) {
    console.error("Seeding only works on a local database (localhost). Nothing was changed.")
    process.exit(1)
}

const photo = (id) => ({ url: `https://images.unsplash.com/${id}?auto=format&fit=crop&q=80&w=1200` })

const catalogue = [
    [ "Relaxed Linen Shirt", "Clothing", 1799, 2499, [ "photo-1596755094514-f87e34085b2c", "photo-1602810318383-e386cc2a3ccf" ], "Breathable linen with a dropped shoulder and a soft, washed finish. Wear it open over a tee or buttoned on its own." ],
    [ "Heavyweight Boxy Tee", "Clothing", 999, 1299, [ "photo-1521572163474-6864f9cf17ab", "photo-1583743814966-8936f5b7be1a" ], "240 GSM combed cotton cut short and wide. Holds its shape wash after wash." ],
    [ "Washed Denim Jacket", "Clothing", 3499, null, [ "photo-1551537482-f2075a1d41f2", "photo-1495105787522-5334e3ffa0ef" ], "Rigid denim, stone washed until it feels ten years old. Two chest pockets, two hand pockets." ],
    [ "Everyday Hoodie", "Clothing", 2299, 2999, [ "photo-1556821840-3a63f95609a7", "photo-1620799140408-edc6dcb6d633" ], "Brushed fleece inside, clean face outside, and a double-layered hood that stands up on its own." ],
    [ "Court Low Sneakers", "Footwear", 4499, null, [ "photo-1549298916-b41d501d3772", "photo-1542291026-7eec264c27ff" ], "Leather upper on a stitched rubber cupsole. Made to be resoled, not replaced." ],
    [ "Wool Blend Overcoat", "Clothing", 7999, 9999, [ "photo-1539533018447-63fcce2678e3", "photo-1544022613-e87ca75a784a" ], "A long, straight coat with a notched lapel. Fully lined so it slides over knitwear." ],
    [ "Oxford Button Down", "Clothing", 1999, null, [ "photo-1598033129183-c4f50c736f10", "photo-1602810316693-3667c854239a" ], "Classic oxford cloth with a soft collar roll. Smart with trousers, easy with jeans." ],
    [ "Leather Strap Watch", "Accessories", 5499, 6499, [ "photo-1524592094714-0f0654e20314", "photo-1523275335684-37898b6baf30" ], "A slim steel case on a vegetable-tanned strap that darkens as you wear it." ],
    [ "Canvas Day Backpack", "Accessories", 2799, null, [ "photo-1553062407-98eeb64c6a62", "photo-1491637639811-60e2756cc1c7" ], "Waxed canvas with a padded 15 inch laptop sleeve and leather pulls." ],
    [ "Runner Knit Trainers", "Footwear", 3999, 4999, [ "photo-1542291026-7eec264c27ff", "photo-1549298916-b41d501d3772" ], "One-piece knit upper over a cushioned sole. Weighs next to nothing." ]
]

const sizesFor = { Footwear: [ "7", "8", "9", "10" ], Accessories: [ null ], Beauty: [ null ] }

await connectDB()

const seller = await userModel.findOne({ email: "seller@example.test" }) || await userModel.create({
    email: "seller@example.test", password: "demo-seller", fullname: "Demo Seller", role: "seller", sellerStatus: "approved"
})
for (const [ role, name ] of [ [ "buyer", "Demo Buyer" ], [ "admin", "Demo Admin" ] ]) {
    const email = `${role}@example.test`
    if (!await userModel.exists({ email })) await userModel.create({ email, password: `demo-${role}`, fullname: name, role })
}

await productModel.deleteMany({ seller: seller._id })
for (const [ index, [ title, category, amount, compareAtAmount, photos, description ] ] of catalogue.entries()) {
    const price = { amount, currency: "INR" }
    await productModel.create({
        title, category, description, price, seller: seller._id,
        compareAtAmount: compareAtAmount || undefined,
        images: photos.map(photo),
        variants: (sizesFor[ category ] || [ "S", "M", "L", "XL" ]).map((size, position) => ({
            attributes: size ? { Size: size } : {},
            stock: (index + position * 3) % 9,
            price
        }))
    })
}
await couponModel.updateOne({ code: "WELCOME10" }, { type: "percent", value: 10, maxDiscount: 500, active: true }, { upsert: true })

console.log(`Seeded ${catalogue.length} products. Sign in with buyer@, seller@ or admin@example.test (password demo-buyer, demo-seller, demo-admin).`)
await mongoose.disconnect()

import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router";
import ImagePicker from "../../seller/components/ImagePicker";
import Field from "../../shared/components/Field";
import { FormError } from "../../shared/components/States";
import { CATEGORIES } from "../../shared/lib/constants";
import { showToast } from "../../shared/state/ui.slice";
import { useCreateProductMutation } from "../services/product.api";

const CURRENCIES = ["INR", "USD", "EUR", "GBP"];
const SIZE_SETS = {
  Clothing: ["XS", "S", "M", "L", "XL", "XXL"],
  Shoes: ["6", "7", "8", "9", "10", "11"],
  "One size": [],
};

const CreateProduct = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [sizeSet, setSizeSet] = useState("Clothing");
  const [problem, setProblem] = useState(null);
  const [createProduct, { isLoading, error }] = useCreateProductMutation();
  const sizes = SIZE_SETS[sizeSet];

  const submit = async (event) => {
    event.preventDefault();
    const body = new FormData(event.currentTarget);

    // Sizes left empty are not sold at all; 0 means sold, but out of stock right now
    const stocked = sizes
      .map((size) => ({ size, stock: body.get(`stock-${size}`) }))
      .filter(({ stock }) => stock !== "");
    sizes.forEach((size) => body.delete(`stock-${size}`));

    if (files.length === 0) return setProblem(new Error("Add at least one photo."));
    if (sizes.length > 0 && stocked.length === 0) return setProblem(new Error("Enter the stock for at least one size."));
    setProblem(null);

    if (stocked.length > 0) body.set("sizes", JSON.stringify(stocked));
    files.forEach((file) => body.append("images", file));
    try {
      const product = await createProduct(body).unwrap();
      dispatch(showToast(`${product.title} is now for sale`));
      navigate(`/seller/product/${product._id}`);
    } catch {
      // Shown above the button
    }
  };

  return (
    <div className="page max-w-5xl">
      <title>Add a product | Snitch</title>
      <Link to="/seller/dashboard?tab=Products" className="link text-sm">Your products</Link>
      <h1 className="title mt-3 mb-10">Add a product</h1>

      <form onSubmit={submit} className="grid gap-10 lg:grid-cols-2">
        <div className="space-y-5">
          <Field label="Name" name="title" required maxLength={140} />
          <Field label="Description" name="description" as="textarea" rows={6} required maxLength={5000} hint="Fabric, fit and how to care for it" />
          <Field label="Category" name="category" as="select" required defaultValue="">
            <option value="" disabled>Choose one</option>
            {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </Field>
          <div className="grid grid-cols-[1fr_1fr_auto] gap-4">
            <Field label="Price" name="priceAmount" type="number" min="1" step="0.01" required />
            <Field label="Was (optional)" name="compareAtAmount" type="number" min="1" step="0.01" />
            <Field label="Currency" name="priceCurrency" as="select">
              {CURRENCIES.map((currency) => <option key={currency}>{currency}</option>)}
            </Field>
          </div>
        </div>

        <div className="space-y-8">
          <ImagePicker files={files} onChange={setFiles} />
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Stock</legend>
            <div className="mb-4 flex flex-wrap gap-2">
              {Object.keys(SIZE_SETS).map((name) => (
                <button key={name} type="button" className="option" aria-pressed={sizeSet === name} onClick={() => setSizeSet(name)}>{name}</button>
              ))}
            </div>
            {sizes.length > 0 ? (
              <div className="grid grid-cols-3 gap-3">
                {sizes.map((size) => <Field key={size} label={size} name={`stock-${size}`} type="number" min="0" step="1" placeholder="Not sold" />)}
              </div>
            ) : (
              <Field label="Items in stock" name="stock" type="number" min="0" step="1" required />
            )}
          </fieldset>
          <FormError error={problem || error} />
          <button type="submit" className="btn btn-primary w-full" disabled={isLoading}>{isLoading ? "Uploading" : "Publish product"}</button>
        </div>
      </form>
    </div>
  );
};

export default CreateProduct;

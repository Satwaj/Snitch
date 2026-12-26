import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useParams } from "react-router";
import ImagePicker from "../../seller/components/ImagePicker";
import Field from "../../shared/components/Field";
import { ErrorState, FormError, PageLoader } from "../../shared/components/States";
import { CATEGORIES } from "../../shared/lib/constants";
import { errorMessage, money } from "../../shared/lib/format";
import { showToast } from "../../shared/state/ui.slice";
import {
  useAddVariantMutation, useDeleteVariantMutation, useGetProductQuery, useUpdateProductMutation, useUpdateVariantMutation,
} from "../services/product.api";

const nameOf = (variant) => Object.entries(variant.attributes || {}).map(([key, value]) => `${key} ${value}`).join(", ") || "One size";

const DetailsForm = ({ product }) => {
  const dispatch = useDispatch();
  const [updateProduct, { isLoading, error }] = useUpdateProductMutation();

  const submit = async (event) => {
    event.preventDefault();
    try {
      await updateProduct({ id: product._id, ...Object.fromEntries(new FormData(event.currentTarget)) }).unwrap();
      dispatch(showToast("Product saved"));
    } catch {
      // Shown below
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label="Name" name="title" required maxLength={140} defaultValue={product.title} />
      <Field label="Description" name="description" as="textarea" rows={6} required maxLength={5000} defaultValue={product.description} />
      <Field label="Category" name="category" as="select" defaultValue={product.category || ""}>
        <option value="">None</option>
        {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={`Price (${product.price.currency})`} name="priceAmount" type="number" min="1" step="0.01" required defaultValue={product.price.amount} />
        <Field label="Was (optional)" name="compareAtAmount" type="number" min="1" step="0.01" defaultValue={product.compareAtAmount} />
      </div>
      <FormError error={error} />
      <button type="submit" className="btn btn-primary" disabled={isLoading}>Save product</button>
    </form>
  );
};

const VariantRow = ({ product, variant }) => {
  const dispatch = useDispatch();
  const [updateVariant, { isLoading }] = useUpdateVariantMutation();
  const [deleteVariant, { isLoading: isDeleting }] = useDeleteVariantMutation();
  const name = nameOf(variant);

  const run = async (request, message) => {
    try {
      await request.unwrap();
      dispatch(showToast(message));
    } catch (error) {
      dispatch(showToast(errorMessage(error), "error"));
    }
  };

  const save = (event) => {
    event.preventDefault();
    run(updateVariant({ id: product._id, variantId: variant._id, ...Object.fromEntries(new FormData(event.currentTarget)) }), `${name} saved`);
  };

  return (
    <li>
      <form onSubmit={save} className="flex flex-wrap items-center gap-3 py-4">
        <span className="min-w-28 flex-1 font-medium">{name}</span>
        <label className="flex items-center gap-2 text-sm">Stock
          <input key={variant.stock} name="stock" type="number" min="0" step="1" required className="input w-24 py-2" defaultValue={variant.stock} />
        </label>
        <label className="flex items-center gap-2 text-sm">Price
          <input key={variant.price?.amount} name="priceAmount" type="number" min="1" step="0.01" required className="input w-28 py-2" defaultValue={variant.price?.amount ?? product.price.amount} />
        </label>
        <button type="submit" className="btn btn-outline btn-sm" disabled={isLoading}>Save</button>
        <button
          type="button" className="link p-2 text-sm disabled:opacity-40" disabled={isDeleting || product.variants.length === 1}
          onClick={() => window.confirm(`Delete ${name}?`) && run(deleteVariant({ id: product._id, variantId: variant._id }), `${name} deleted`)}
        >
          Delete
        </button>
      </form>
    </li>
  );
};

const NewVariant = ({ product }) => {
  const dispatch = useDispatch();
  const [isOpen, setIsOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [addVariant, { isLoading, error, reset }] = useAddVariantMutation();

  const close = () => { setIsOpen(false); setFiles([]); reset(); };

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const attributes = Object.fromEntries([["Size", form.get("size")], ["Colour", form.get("colour")]].filter(([, value]) => value.trim()));
    const body = new FormData();
    body.set("attributes", JSON.stringify(attributes));
    body.set("stock", form.get("stock"));
    body.set("priceAmount", form.get("priceAmount"));
    files.forEach((file) => body.append("images", file));
    try {
      await addVariant({ id: product._id, body }).unwrap();
      dispatch(showToast("Variant added"));
      close();
    } catch {
      // Shown below
    }
  };

  if (!isOpen) return <button type="button" className="btn btn-outline mt-6" onClick={() => setIsOpen(true)}>Add a size or colour</button>;

  return (
    <form onSubmit={submit} className="mt-6 space-y-5 border-t border-line pt-6">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Size" name="size" maxLength={60} />
        <Field label="Colour" name="colour" maxLength={60} />
        <Field label="Stock" name="stock" type="number" min="0" step="1" required />
        <Field label="Price (optional)" name="priceAmount" type="number" min="1" step="0.01" placeholder={money(product.price.amount, product.price.currency)} />
      </div>
      <ImagePicker files={files} onChange={setFiles} />
      <p className="text-sm text-concrete">Without its own photos, it uses the product photos.</p>
      <FormError error={error} />
      <div className="flex gap-3">
        <button type="submit" className="btn btn-primary" disabled={isLoading}>{isLoading ? "Saving" : "Add"}</button>
        <button type="button" className="btn btn-outline" onClick={close}>Cancel</button>
      </div>
    </form>
  );
};

const SellerProductDetails = () => {
  const { productId } = useParams();
  const { data: product, error, refetch } = useGetProductQuery(productId);

  if (error) return <div className="page"><ErrorState error={error} onRetry={refetch} /></div>;
  if (!product) return <PageLoader />;

  return (
    <div className="page">
      <title>{`Edit ${product.title} | Snitch`}</title>
      <Link to="/seller/dashboard?tab=Products" className="link text-sm">Your products</Link>
      <div className="mt-3 mb-10 flex flex-wrap items-end justify-between gap-4">
        <h1 className="title">{product.title}</h1>
        <Link to={`/product/${product._id}`} className="link text-sm">View in shop</Link>
      </div>
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <DetailsForm key={product._id} product={product} />
        <section className="border border-line bg-white p-6">
          <h2 className="mb-2 text-xl font-bold">Sizes and stock</h2>
          <ul className="divide-y divide-line">
            {product.variants.map((variant) => <VariantRow key={variant._id} product={product} variant={variant} />)}
          </ul>
          <NewVariant product={product} />
        </section>
      </div>
    </div>
  );
};

export default SellerProductDetails;

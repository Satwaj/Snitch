import { useState } from "react";
import { useDispatch } from "react-redux";
import { useAuth } from "../../auth/hook/useAuth";
import { useChangePasswordMutation, useDeleteAddressMutation, useUpdateProfileMutation } from "../../auth/services/auth.api";
import AddressForm from "../../orders/components/AddressForm";
import AddressText from "../../orders/components/AddressText";
import Field from "../../shared/components/Field";
import { FormError } from "../../shared/components/States";
import { errorMessage } from "../../shared/lib/format";
import { showToast } from "../../shared/state/ui.slice";

const Section = ({ title, children }) => (
  <section className="grid gap-6 border-t border-line py-10 lg:grid-cols-[240px_1fr]">
    <h2 className="text-xl font-bold">{title}</h2>
    <div className="max-w-2xl">{children}</div>
  </section>
);

const Details = ({ user }) => {
  const dispatch = useDispatch();
  const [updateProfile, { isLoading, error }] = useUpdateProfileMutation();

  const submit = async (event) => {
    event.preventDefault();
    try {
      await updateProfile(Object.fromEntries(new FormData(event.currentTarget))).unwrap();
      dispatch(showToast("Details saved"));
    } catch {
      // Shown below
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Full name" name="fullname" required minLength={3} maxLength={80} autoComplete="name" defaultValue={user.fullname} />
      <Field label="Phone" name="contact" type="tel" autoComplete="tel" pattern="\+?[0-9]{10,15}" title="10 to 15 digits, no spaces" defaultValue={user.contact} />
      <Field label="Email" type="email" value={user.email} disabled hint="Your email is how you sign in, so it cannot be changed here." />
      <FormError error={error} />
      <button type="submit" className="btn btn-primary" disabled={isLoading}>Save details</button>
    </form>
  );
};

const Password = () => {
  const dispatch = useDispatch();
  const [changePassword, { isLoading, error }] = useChangePasswordMutation();

  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      await changePassword(Object.fromEntries(new FormData(form))).unwrap();
      form.reset();
      dispatch(showToast("Password changed"));
    } catch {
      // Shown below
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" hint="Leave empty if you signed up with Google and have not set one." />
      <Field label="New password" name="newPassword" type="password" required minLength={6} maxLength={72} autoComplete="new-password" />
      <FormError error={error} />
      <button type="submit" className="btn btn-primary" disabled={isLoading}>Change password</button>
    </form>
  );
};

const Addresses = ({ addresses }) => {
  const dispatch = useDispatch();
  const [deleteAddress, { isLoading }] = useDeleteAddressMutation();
  // An address id, "new", or null
  const [editing, setEditing] = useState(null);

  const remove = async (address) => {
    if (!window.confirm(`Delete the address for ${address.fullname}, ${address.line1}?`)) return;
    try {
      await deleteAddress(address._id).unwrap();
      dispatch(showToast("Address deleted"));
    } catch (error) {
      dispatch(showToast(errorMessage(error), "error"));
    }
  };

  const close = () => setEditing(null);
  const saved = () => { close(); dispatch(showToast("Address saved")); };

  return (
    <div className="space-y-4">
      {addresses.map((address) => editing === address._id ? (
        <AddressForm key={address._id} address={address} onSaved={saved} onCancel={close} />
      ) : (
        <div key={address._id} className="flex justify-between gap-4 border border-line bg-white p-5">
          <div>
            <AddressText address={address} />
            {address.isDefault && <p className="mt-2 text-sm font-semibold text-success">Default address</p>}
          </div>
          <div className="flex flex-col items-end gap-3 text-sm">
            <button type="button" className="link" onClick={() => setEditing(address._id)}>Edit</button>
            <button type="button" className="link" disabled={isLoading} onClick={() => remove(address)}>Delete</button>
          </div>
        </div>
      ))}
      {editing === "new"
        ? <AddressForm onSaved={saved} onCancel={close} />
        : <button type="button" className="btn btn-outline" onClick={() => setEditing("new")}>Add an address</button>}
    </div>
  );
};

const Profile = () => {
  const { user } = useAuth();

  return (
    <div className="page">
      <title>Account | Snitch</title>
      <h1 className="title mb-10">Account</h1>
      <Section title="Your details"><Details user={user} /></Section>
      <Section title="Addresses"><Addresses addresses={user.addresses} /></Section>
      <Section title="Password"><Password /></Section>
    </div>
  );
};

export default Profile;

import { Link, useLocation } from "react-router";
import { PHOTOS } from "../../shared/lib/constants";
import Field from "../../shared/components/Field";
import { FormError } from "../../shared/components/States";
import AuthPage, { Or } from "../components/AuthPage";
import ContinueWithGoogle from "../components/ContinueWithGoogle";
import { useRegisterMutation } from "../services/auth.api";

const Register = () => {
  const { state } = useLocation();
  const [register, { isLoading, error }] = useRegisterMutation();

  const submit = (event) => {
    event.preventDefault();
    const { isSeller, ...form } = Object.fromEntries(new FormData(event.currentTarget));
    register({ ...form, isSeller: isSeller === "on" });
  };

  return (
    <AuthPage title="Create an account" image={PHOTOS.neon}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Full name" name="fullname" required minLength={3} maxLength={80} autoComplete="name" />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Phone (optional)" name="contact" type="tel" autoComplete="tel" pattern="\+?[0-9]{10,15}" title="10 to 15 digits, no spaces" />
        <Field label="Password" name="password" type="password" required minLength={6} maxLength={72} autoComplete="new-password" hint="At least 6 characters" />
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" name="isSeller" className="size-5 shrink-0 accent-ink" /> I want to sell on Snitch. We review new sellers before their products appear.
        </label>
        <FormError error={error} />
        <button type="submit" className="btn btn-primary w-full" disabled={isLoading}>{isLoading ? "Creating account" : "Create account"}</button>
        <Or />
        <ContinueWithGoogle />
        <p className="text-sm">Already have an account? <Link to="/login" state={state} className="link">Sign in</Link></p>
      </form>
    </AuthPage>
  );
};

export default Register;

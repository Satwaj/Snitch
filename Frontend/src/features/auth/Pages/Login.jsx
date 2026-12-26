import { Link, useLocation, useSearchParams } from "react-router";
import { PHOTOS } from "../../shared/lib/constants";
import Field from "../../shared/components/Field";
import { FormError } from "../../shared/components/States";
import AuthPage, { Or } from "../components/AuthPage";
import ContinueWithGoogle from "../components/ContinueWithGoogle";
import { useLoginMutation } from "../services/auth.api";

/** AuthRoute redirects once the user is in the cache, so there is nothing to do here on success. */
const Login = () => {
  const { state } = useLocation();
  const [params] = useSearchParams();
  const [login, { isLoading, error }] = useLoginMutation();

  const submit = (event) => {
    event.preventDefault();
    login(Object.fromEntries(new FormData(event.currentTarget)));
  };

  return (
    <AuthPage title="Sign in" image={PHOTOS.mirror}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required autoComplete="current-password" />
        <FormError error={error || (params.get("error") && new Error("Google sign in did not finish. Try again or use your email."))} />
        <button type="submit" className="btn btn-primary w-full" disabled={isLoading}>{isLoading ? "Signing in" : "Sign in"}</button>
        <Or />
        <ContinueWithGoogle />
        <p className="text-sm">New here? <Link to="/register" state={state} className="link">Create an account</Link></p>
      </form>
    </AuthPage>
  );
};

export default Login;

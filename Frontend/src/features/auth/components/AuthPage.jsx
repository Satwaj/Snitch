import { Link } from "react-router";
import Logo from "../../shared/components/Logo";
import { imageUrl } from "../../shared/lib/format";

const AuthPage = ({ title, image, children }) => (
  <div className="grid min-h-svh lg:grid-cols-2">
    <title>{`${title} | Snitch`}</title>
    <div className="relative hidden overflow-hidden bg-night lg:block">
      <img src={imageUrl(image, 1200)} alt="" className="absolute inset-0 h-full w-full animate-[settle_1.8s_var(--ease-out-soft)_both] object-cover" />
    </div>
    <main className="flex flex-col px-5 py-8 md:px-14">
      <Link to="/" className="logo w-fit"><Logo /></Link>
      <div className="mx-auto my-auto w-full max-w-md py-12">
        <h1 className="title mb-8">{title}</h1>
        {children}
      </div>
    </main>
  </div>
);

export const Or = () => (
  <p className="flex items-center gap-4 text-sm text-concrete before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
);

export default AuthPage;

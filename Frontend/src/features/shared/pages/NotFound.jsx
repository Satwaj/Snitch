import { Link } from "react-router";

const NotFound = () => (
  <div className="page flex min-h-[60vh] flex-col items-start justify-center gap-5">
    <title>Page not found | Snitch</title>
    <h1 className="text-5xl font-extrabold md:text-7xl">This page is not here</h1>
    <p className="max-w-prose text-concrete">The link may be old, or the product may have been removed.</p>
    <Link to="/menu" className="btn btn-primary">Shop everything</Link>
  </div>
);

export default NotFound;

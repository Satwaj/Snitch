import Photo from "../../shared/components/Photo"
import { EmptyState, ErrorState, PageLoader } from "../../shared/components/States"
import { money, plural } from "../../shared/lib/format"
import { useGetSalesSummaryQuery } from "../../orders/services/order.api"
import SalesChart from "./SalesChart"

const Figure = ({ label, children }) => (
  <div className="bg-white p-5"><dt className="text-sm text-concrete">{label}</dt><dd className="mt-1 text-3xl font-bold">{children}</dd></div>
)

const Overview = () => {
  const { data, error, refetch } = useGetSalesSummaryQuery(undefined, { refetchOnMountOrArgChange: true })

  if (error) return <ErrorState error={error} onRetry={refetch} />
  if (!data) return <PageLoader />
  if (data.totals.length === 0) return <EmptyState title="No sales yet">Your sales and best sellers appear here after the first order.</EmptyState>

  // Different currencies cannot be added up, so the chart follows the busiest one
  const [main, ...others] = data.totals

  return (
    <div className="space-y-10">
      <dl className="grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
        <Figure label="Sales">
          {money(main.revenue, main.currency)}
          {others.map((total) => <span key={total.currency} className="block text-base font-medium">{money(total.revenue, total.currency)}</span>)}
        </Figure>
        <Figure label="Orders">{data.totals.reduce((sum, total) => sum + total.orders, 0)}</Figure>
        <Figure label="Items sold">{data.totals.reduce((sum, total) => sum + total.units, 0)}</Figure>
        <Figure label="Waiting to ship">{data.toShip}</Figure>
      </dl>
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <section className="border border-line bg-white p-6">
          <SalesChart daily={data.daily.filter((entry) => entry.currency === main.currency)} currency={main.currency} />
        </section>
        <section className="border border-line bg-white p-6">
          <h2 className="mb-5 text-xl font-bold">Best sellers</h2>
          <ol className="space-y-4">
            {data.top.map((product) => (
              <li key={product._id} className="flex items-center gap-4 text-sm">
                <span className="block h-16 w-12 shrink-0 bg-line"><Photo src={product.image} alt="" sizes="48px" /></span>
                <span className="flex-1 font-medium">{product.title}</span>
                <span className="text-concrete">{plural(product.units, "item")}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}

export default Overview

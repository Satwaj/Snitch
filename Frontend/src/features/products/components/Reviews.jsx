import { useState } from "react"
import { useDispatch } from "react-redux"
import { Star } from "lucide-react"
import { useAuth } from "../../auth/hook/useAuth"
import Field from "../../shared/components/Field"
import Stars from "../../shared/components/Stars"
import { FormError } from "../../shared/components/States"
import { errorMessage, plural, shortDate } from "../../shared/lib/format"
import { showToast } from "../../shared/state/ui.slice"
import { useDeleteReviewMutation, useGetReviewsQuery, useSaveReviewMutation } from "../services/product.api"

const ReviewForm = ({ productId, existing, onDone }) => {
  const dispatch = useDispatch()
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [saveReview, { isLoading, error }] = useSaveReviewMutation()

  const submit = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      await saveReview({ productId, rating, title: form.get("title"), comment: form.get("comment") }).unwrap()
      dispatch(showToast("Review saved"))
      onDone()
    } catch {
      // Shown below the form
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 border border-line bg-white p-6">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Your rating</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((star) => (
            <label key={star} className="cursor-pointer p-1 has-focus-visible:outline-2">
              <input type="radio" name="rating" value={star} required className="sr-only" checked={rating === star} onChange={() => setRating(star)} />
              <span className="sr-only">{plural(star, "star")}</span>
              <Star size={28} className={`transition-colors ${star <= rating ? "fill-amber text-amber" : "text-concrete"}`} />
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Headline (optional)" name="title" maxLength={120} defaultValue={existing?.title} />
      <Field label="Your review" name="comment" as="textarea" rows={4} required minLength={3} maxLength={2000} defaultValue={existing?.comment} />
      <FormError error={error} />
      <div className="flex gap-3">
        <button type="submit" className="btn btn-primary" disabled={isLoading}>Save review</button>
        <button type="button" className="btn btn-outline" onClick={onDone}>Cancel</button>
      </div>
    </form>
  )
}

const Reviews = ({ product }) => {
  const dispatch = useDispatch()
  const { user } = useAuth()
  const { data: reviews = [] } = useGetReviewsQuery(product._id)
  const [deleteReview, { isLoading: isDeleting }] = useDeleteReviewMutation()
  const [isWriting, setIsWriting] = useState(false)
  const mine = reviews.find((review) => review.user === user?.id)
  const { average = 0, count = 0 } = product.rating || {}

  const remove = async () => {
    try {
      await deleteReview(product._id).unwrap()
      dispatch(showToast("Review deleted"))
    } catch (error) {
      dispatch(showToast(errorMessage(error), "error"))
    }
  }

  return (
    <section id="reviews" className="page grid gap-10 lg:grid-cols-[320px_1fr]">
      <div>
        <h2 className="text-2xl font-bold">Reviews</h2>
        {count > 0 ? (
          <div className="mt-4 flex items-center gap-4">
            <span className="text-5xl font-extrabold tabular-nums">{average.toFixed(1)}</span>
            <span><Stars value={average} size={20} /><span className="block text-sm text-concrete">{plural(count, "review")}</span></span>
          </div>
        ) : (
          <p className="mt-3 text-concrete">No reviews yet.</p>
        )}
        {user && !isWriting && (
          <button type="button" className="btn btn-outline mt-6" onClick={() => setIsWriting(true)}>
            {mine ? "Edit your review" : "Write a review"}
          </button>
        )}
        <p className="mt-3 text-sm text-concrete">Only customers who bought this can review it.</p>
      </div>

      <div className="space-y-8">
        {isWriting && <ReviewForm productId={product._id} existing={mine} onDone={() => setIsWriting(false)} />}
        {reviews.map((review) => (
          <article key={review._id} className="border-b border-line pb-8">
            <Stars value={review.rating} />
            {review.title && <h3 className="mt-2 font-bold">{review.title}</h3>}
            <p className="mt-2 max-w-prose leading-relaxed whitespace-pre-line">{review.comment}</p>
            <p className="mt-3 text-sm text-concrete">
              {review.name}, {shortDate(review.createdAt)}
              {review === mine && (
                <button type="button" className="link ml-4" disabled={isDeleting} onClick={remove}>Delete</button>
              )}
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}

export default Reviews

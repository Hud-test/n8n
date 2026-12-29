import { type FormEvent, useState } from 'react';
import { api, useApi } from './api';

interface ReviewList {
  count: number;
  average: number | null;
  reviews: { id: number; author: string; rating: number; comment: string; created_at: string }[];
}

const stars = (rating: number) => '★'.repeat(rating) + '☆'.repeat(5 - rating);

export function Reviews({ productId }: { productId: number }) {
  const path = `/products/${productId}/reviews`;
  const { data, error: loadError, reload } = useApi<ReviewList>(path);
  const [author, setAuthor] = useState('');
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(5);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(path, 'POST', { author, comment, rating });
      setComment('');
      reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="reviews">
      <h2>Reviews</h2>
      {loadError && <p className="error">{loadError}</p>}
      {data && (
        <p className="muted">
          {data.count === 0 ? 'No reviews yet. Write the first one.' : `${data.average} out of 5, from ${data.count} ${data.count === 1 ? 'review' : 'reviews'}`}
        </p>
      )}
      <form className="row" onSubmit={submit}>
        <input required maxLength={60} aria-label="Reviewer name" placeholder="Made-up name" value={author} onChange={(e) => setAuthor(e.target.value)} />
        <select aria-label="Rating" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{`${stars(n)} ${n}`}</option>)}
        </select>
        <input required maxLength={500} aria-label="Comment" placeholder="What do you think of it?" value={comment} onChange={(e) => setComment(e.target.value)} />
        <button disabled={busy}>Send review</button>
      </form>
      {error && <p className="error">{error}</p>}
      {data?.reviews.map((review) => (
        <article className="card" key={review.id}>
          <strong>{review.author}</strong>{' '}
          <span aria-label={`${review.rating} out of 5`}>{stars(review.rating)}</span>
          <p>{review.comment}</p>
          <p className="muted">{new Date(review.created_at).toLocaleDateString()}</p>
        </article>
      ))}
    </section>
  );
}

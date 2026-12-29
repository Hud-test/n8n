import { matchPath, useLocation } from 'react-router';

const TITLES: [path: string, title: string][] = [
  ['/', 'Products'],
  ['/products/:id', 'Product'],
  ['/cart', 'Cart'],
  ['/wishlist', 'Wishlist'],
  ['/orders/*', 'Orders'],
  ['/dashboard', 'Dashboard'],
  ['/lab', 'Lab'],
];

/** React moves this element to the document head. */
export function PageTitle() {
  const { pathname } = useLocation();
  const title = TITLES.find(([path]) => matchPath(path, pathname))?.[1] ?? 'Page not found';
  return <title>{`${title} · Demo Shop`}</title>;
}

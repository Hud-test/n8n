import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router';
import { ErrorBoundary } from './ErrorBoundary';
import { Cart, type CartItems } from './pages/Cart';
import { Dashboard } from './pages/Dashboard';
import { Lab } from './pages/Lab';
import { OrderPage } from './pages/OrderPage';
import { Orders } from './pages/Orders';
import { ProductPage } from './pages/ProductPage';
import { Products } from './pages/Products';
import { Wishlist } from './pages/Wishlist';
import { PageTitle } from './PageTitle';
import './style.css';
import { useWishlist } from './useWishlist';

function loadCart(): CartItems {
  try {
    return JSON.parse(localStorage.getItem('cart') ?? '{}') ?? {};
  } catch {
    return {};
  }
}

function App() {
  const [cart, setCart] = useState(loadCart);
  const { pathname } = useLocation();
  const wishlist = useWishlist();
  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart]);
  const setQuantity = (id: number, quantity: number) =>
    setCart(({ [id]: _, ...rest }) => (quantity > 0 ? { ...rest, [id]: Math.min(quantity, 99) } : rest));
  const add = (id: number) => setQuantity(id, (cart[id] ?? 0) + 1);
  const count = Object.values(cart).reduce((sum, n) => sum + n, 0);

  return (
    <>
      <PageTitle />
      <header>
        <NavLink to="/" className="brand">🛒 Demo Shop</NavLink>
        <nav>
          <NavLink to="/" end>Products</NavLink>
          <NavLink to="/orders">Orders</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/lab">Lab</NavLink>
          <NavLink to="/wishlist">Wishlist ({wishlist.ids.length})</NavLink>
          <NavLink to="/cart">Cart ({count})</NavLink>
        </nav>
      </header>
      <main>
        <ErrorBoundary key={pathname}>
        <Routes>
          <Route path="/" element={<Products onAdd={add} />} />
          <Route path="/products/:id" element={<ProductPage onAdd={add} wishlist={wishlist.ids} onToggleWishlist={wishlist.toggle} />} />
          <Route path="/cart" element={<Cart cart={cart} setQuantity={setQuantity} clear={() => setCart({})} />} />
          <Route path="/wishlist" element={<Wishlist ids={wishlist.ids} onRemove={wishlist.toggle} onAdd={add} />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/lab" element={<Lab />} />
          <Route path="*" element={<h1>Page not found</h1>} />
        </Routes>
        </ErrorBoundary>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>,
);

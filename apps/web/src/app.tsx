import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router";
import { Footer } from "./components/footer.tsx";
import { BookingPage } from "./pages/booking.tsx";
import { BookingsPage } from "./pages/bookings.tsx";
import { ContactPage } from "./pages/contact.tsx";
import { HomePage } from "./pages/home.tsx";
import { NotFoundPage } from "./pages/not-found.tsx";
import { RoomsPage } from "./pages/rooms.tsx";
import { SignInPage } from "./pages/sign-in.tsx";
import { SignUpPage } from "./pages/sign-up.tsx";

// Calendrier et gestion : chargés seulement quand on ouvre la page.
const RoomPage = lazy(() => import("./pages/room.tsx").then((m) => ({ default: m.RoomPage })));
const StaffPage = lazy(() => import("./pages/staff.tsx").then((m) => ({ default: m.StaffPage })));

/** En haut à chaque nouvelle page, ou sur la section demandée (/#questions). */
function useScroll() {
  const { pathname, hash } = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: changer de page doit relancer l'effet
  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
}

export function App() {
  useScroll();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenu"
        className="sr-only bg-white p-3 focus:not-sr-only focus:absolute focus:z-50 focus:m-2"
      >
        Aller au contenu
      </a>
      <div className="flex-1">
        <Suspense fallback={<p className="p-10 text-gris">Chargement…</p>}>
          <Routes>
            <Route index element={<HomePage />} />
            <Route path="chambres" element={<RoomsPage />} />
            <Route path="chambres/:slug" element={<RoomPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="connexion" element={<SignInPage />} />
            <Route path="inscription" element={<SignUpPage />} />
            <Route path="reservations" element={<BookingsPage />} />
            <Route path="reservations/:id" element={<BookingPage />} />
            <Route path="gestion" element={<StaffPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </div>
      <Footer />
    </div>
  );
}

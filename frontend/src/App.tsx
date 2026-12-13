import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import Footer from "./components/Footer";
import Header from "./components/Header";
import RequireData from "./components/RequireData";
import ScrollToTop from "./components/ScrollToTop";
import { DataProvider } from "./data/DataContext";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";

// Chart- and markdown-heavy pages load on demand to keep the first paint fast.
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Findings = lazy(() => import("./pages/Findings"));
const Docs = lazy(() => import("./pages/Docs"));

const Loading = () => <div className="state" role="status"><div><div className="spinner" />Loading…</div></div>;

function PageBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
}

export default function App() {
  return (
    <BrowserRouter>
      <DataProvider>
        <ScrollToTop />
        <a href="#main" className="sr-only">Skip to content</a>
        <Header />
        <main id="main">
          <PageBoundary>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/" element={<RequireData><Home /></RequireData>} />
                <Route path="/dashboard" element={<RequireData><Dashboard /></RequireData>} />
                <Route path="/findings" element={<RequireData><Findings /></RequireData>} />
                <Route path="/docs" element={<Docs />} />
                <Route path="/docs/:slug" element={<Docs />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </PageBoundary>
        </main>
        <Footer />
      </DataProvider>
    </BrowserRouter>
  );
}

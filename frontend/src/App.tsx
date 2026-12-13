import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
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

export default function App() {
  return (
    <BrowserRouter>
      <DataProvider>
        <ScrollToTop />
        <a href="#main" className="sr-only">Skip to content</a>
        <Header />
        <main id="main">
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
        </main>
        <Footer />
      </DataProvider>
    </BrowserRouter>
  );
}

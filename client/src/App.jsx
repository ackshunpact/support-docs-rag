import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Search from "./pages/Search.jsx";
import Docs from "./pages/Docs.jsx";
import DocDetail from "./pages/DocDetail.jsx";
import Report from "./pages/Report.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Search />} />
          <Route path="/docs" element={<Docs />} />
          <Route path="/docs/:id" element={<DocDetail />} />
          <Route path="/report" element={<Report />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

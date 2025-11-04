import Header from "./components/Header";
import TopNews from "./pages/TopNews";
import { useApplyTheme } from "./hooks/useApplyTheme";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import About from "./pages/About";
import { useCheckAuth } from "./hooks/useAuth";

function App() {
  useApplyTheme();
  useCheckAuth();
  return (
    <BrowserRouter>
      <div className="p-6 min-h-screen">
        <Header />
        <Routes>
          <Route path="/" element={<Navigate to="/top-news" replace />} />
          <Route path="/top-news" element={<TopNews />} />
          <Route path="/about" element={<About />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;

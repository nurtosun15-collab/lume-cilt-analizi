import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";
import { warmupBackend } from "./api.js";

// Global warmup promise — App.jsx bunu await eder
window.__backendReady = warmupBackend();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter basename="/lume-cilt-analizi">
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

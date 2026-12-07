import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./app.js";
import "./styles/globals.css";

const root = document.querySelector("#root");
if (!root) {
  throw new Error("#root element not found");
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

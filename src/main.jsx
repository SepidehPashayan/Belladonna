import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { Store } from "./store.jsx";
import App from "./App.jsx";
import "@fontsource-variable/inter";
import "@fontsource/grenze-gotisch/700.css";
import "./styles.css";
createRoot(document.getElementById("root")).render(<HashRouter><Store><App /></Store></HashRouter>);

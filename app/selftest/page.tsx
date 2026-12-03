"use client";

import { useState } from "react";
import { CARDS } from "@/game/cards";

export default function SelfTest() {
  const [n, setN] = useState(0);
  const [screen, setScreen] = useState("title");
  return (
    <div style={{ padding: 24, color: "#fff", background: "#0b0c14", minHeight: "100vh" }}>
      <h1>selftest</h1>
      <p id="count">count: {n}</p>
      <p id="screen">screen: {screen}</p>
      <button id="inc" onClick={() => setN((v) => v + 1)}>
        +1
      </button>
      <button id="nav" onClick={() => setScreen("select")}>
        nav
      </button>
      <p>cards: {Object.keys(CARDS).length}</p>
    </div>
  );
}

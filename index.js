// Food Trace REST API server (contract source removed for brevity)
const express = require("express");
const bodyParser = require("body-parser");
const fetch = require("node-fetch");
const { StacksTestnet } = require("@stacks/network");
const {
  callReadOnlyFunction,
  AnchorMode,
  stringAsciiCV,
  stringUtf8CV,
  uintCV,
  someCV,
  noneCV,
  cvToJSON,
} = require("@stacks/transactions");

const app = express();
app.use(bodyParser.json());

// Update these to match your deployment
const CONTRACT_ADDRESS = "STHK32FSHBAWT513Y7806RME1BCH44QJKRN2XRQB";
const CONTRACT_NAME = "hello-world";
const network = new StacksTestnet();

// READ-ONLY: get product
app.get("/product/:id", async (req, res) => {
  try {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: "get-product",
      functionArgs: [stringAsciiCV(req.params.id)],
      network,
      senderAddress: CONTRACT_ADDRESS,
    });
    res.json(cvToJSON(result));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// READ-ONLY: get events
app.get("/product/:id/events", async (req, res) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: "get-product-events",
      functionArgs: [stringAsciiCV(req.params.id), uintCV(limit)],
      network,
      senderAddress: CONTRACT_ADDRESS,
    });
    res.json(cvToJSON(result));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// WRITE: create product (signed)
app.post("/product", async (req, res) => {
  try {
    const { rawTx } = req.body || {};
    if (!rawTx) return res.status(400).json({ error: "Missing rawTx in body" });

    // Normalize to hex
    let hex = rawTx;
    if (!/^[0-9a-fA-F]+$/.test(rawTx)) {
      // assume base64
      try {
        hex = Buffer.from(rawTx, "base64").toString("hex");
      } catch (e) {
        return res
          .status(400)
          .json({ error: "rawTx is not valid hex or base64" });
      }
    }

    const bytes = Buffer.from(hex, "hex");

    const apiUrl = "https://stacks-node-api.testnet.stacks.co/v2/transactions";
    const r = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: bytes,
    });

    const text = await r.text();
    let bodyResp;
    try {
      bodyResp = JSON.parse(text);
    } catch (e) {
      bodyResp = text;
    }

    if (!r.ok) {
      console.error("Broadcast failed:", r.status, bodyResp);
      return res.status(500).json({ error: bodyResp });
    }

    res.json({ broadcastResponse: bodyResp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// WRITE: add product event (signed)
app.post("/product/:id/event", async (req, res) => {
  try {
    const { rawTx } = req.body || {};
    if (!rawTx) return res.status(400).json({ error: "Missing rawTx in body" });

    // Normalize to hex
    let hex = rawTx;
    if (!/^[0-9a-fA-F]+$/.test(rawTx)) {
      // assume base64
      try {
        hex = Buffer.from(rawTx, "base64").toString("hex");
      } catch (e) {
        return res
          .status(400)
          .json({ error: "rawTx is not valid hex or base64" });
      }
    }

    const bytes = Buffer.from(hex, "hex");

    const apiUrl = "https://stacks-node-api.testnet.stacks.co/v2/transactions";
    const r = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: bytes,
    });

    const text = await r.text();
    let bodyResp;
    try {
      bodyResp = JSON.parse(text);
    } catch (e) {
      bodyResp = text;
    }

    if (!r.ok) {
      console.error("Broadcast failed:", r.status, bodyResp);
      return res.status(500).json({ error: bodyResp });
    }

    res.json({ broadcastResponse: bodyResp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Food Trace API listening on ${PORT}`));

// Accept signed transaction from frontend and broadcast it
// Body: { rawTx: '<hex-or-base64-signed-tx>' }
app.post("/submit-signed-tx", async (req, res) => {
  try {
    const { rawTx } = req.body || {};
    if (!rawTx) return res.status(400).json({ error: "Missing rawTx in body" });

    // Normalize to hex
    let hex = rawTx;
    if (!/^[0-9a-fA-F]+$/.test(rawTx)) {
      // assume base64
      try {
        hex = Buffer.from(rawTx, "base64").toString("hex");
      } catch (e) {
        return res
          .status(400)
          .json({ error: "rawTx is not valid hex or base64" });
      }
    }

    const bytes = Buffer.from(hex, "hex");

    // POST raw bytes to Stacks Node /v2/transactions (accepts application/octet-stream)
    const apiUrl = "https://stacks-node-api.testnet.stacks.co/v2/transactions";
    const r = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: bytes,
    });

    const text = await r.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch (e) {
      body = text;
    }

    if (!r.ok) {
      console.error("Broadcast failed:", r.status, body);
      return res.status(500).json({ error: body });
    }

    res.json({ broadcastResponse: body });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

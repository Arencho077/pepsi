# Pepsi Order Change — Sales Agent App

This is the **Sales Agent** side only — the screen your sales reps open to submit a
"Նոր հայտ" (new request). It does not contain the Management Dashboard; that is a
separate file/deployment, by design, so the two can never be confused or switched
between.

## 1. Run it locally (to preview/edit in VS Code)

You need [Node.js](https://nodejs.org) installed (any LTS version, 18+).

```bash
cd pepsi-sales-agent
npm install
npm run dev
```

This opens a local dev server (usually `http://localhost:5173`) with hot-reload —
edit any file in `src/` and the browser updates instantly.

## 2. Put it online for real sales agents to use

```bash
npm run build
```

This produces a `dist/` folder containing plain HTML/CSS/JS — no server required.
Upload that folder to any static host:

- **Vercel** or **Netlify** — drag-and-drop the `dist` folder, or connect this
  folder to a Git repo for automatic deploys. Easiest option, free tier is enough
  for this.
- Any other static host (S3 + CloudFront, GitHub Pages, your own Nginx server)
  works too — it's just static files.

Once deployed you'll get one URL, e.g. `https://agent.yourcompany.am`. **That URL
is the "one separate link" you hand out to all Sales Agents.** It never shows a
login form, exactly as in the spec — it goes straight to the home screen.

The Management Dashboard should be built/deployed as its own separate project
(or at least its own route on a different subdomain, e.g. `dashboard.yourcompany.am`)
so the two are never on the same link.

## 3. Make it installable on Android phones (PWA)

The spec calls for installable, app-like behavior on Android. Vite supports this
with the `vite-plugin-pwa` plugin:

```bash
npm install vite-plugin-pwa -D
```

Then add it to `vite.config.js` and a manifest with the Pepsi icon. Once deployed,
agents can open the link in Chrome on Android and tap **"Add to Home screen"** —
it then behaves like a native app icon.

## 4. Connect it to a real backend (important before real use)

Right now this app stores requests **only in memory** in the browser
(`useState` in `App.jsx`) — refreshing the page resets everything, and one
agent's phone never sees another agent's submissions. That's fine for
demoing the design, but **not safe for real operations.**

To make it real, you need a backend (the spec's Node.js + PostgreSQL API) and two
small code changes in `src/App.jsx`:

**a) Loading the agent's own request history** — in `AgentHistory`, replace the
`requests` prop (currently passed down from local state) with a real fetch:

```js
useEffect(() => {
  fetch("https://your-api.com/my-requests", {
    headers: { "X-Agent-Code": "X1" } // however you identify the device
  })
    .then(r => r.json())
    .then(setRequests);
}, []);
```

**b) Submitting a new request** — in `AgentForm`, replace the body of `submit()`
(currently a `setTimeout` that just appends to local state) with:

```js
const submit = async () => {
  if (!validate()) return;
  setStep("loading");
  try {
    const res = await fetch("https://your-api.com/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        smartcode: f.smartcode,
        change_type: f.change_type,
        backdated_order_date: f.bd_date || null,
        other_type: f.other_type || null,
        order_value: f.order_value,
        products: f.products.filter(p => p.name.trim() && p.qty),
        reason: f.reason,
      }),
    });
    if (!res.ok) throw new Error("Submit failed");
    setStep("done");
  } catch (err) {
    setStep("form");
    alert("Չհաջողվեց ուղարկել հայտը։ Փորոցեք կրկին։"); // "Failed to send, try again"
  }
};
```

**c) Identifying the Sales Agent device** — the spec wants the device to remember
the agent's code after first entry, with no password. The simplest version:

```js
const code = localStorage.getItem("agent_code");
if (!code) {
  // show a one-time "enter your code" screen, then:
  localStorage.setItem("agent_code", enteredCode);
}
```

You'd validate `enteredCode` against your `sales_agents` table on the backend
before storing it.

## File map

```
pepsi-sales-agent/
├── index.html        ← page shell
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx       ← React entry point
    └── App.jsx        ← everything you actually care about:
                           AgentHome, AgentForm (Նոր հայտ), AgentHistory (Իմ հայտերը)
```

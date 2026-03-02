Here is an updated **GitHub-ready README.md** written in clean HTML style (fully compatible with GitHub rendering):

---

```html
<h1 align="center">🗺️ MapLiy</h1>

<p align="center">
  A small full-stack maps application built with
  <strong>NestJS + Prisma + PostGIS</strong> (backend) and
  <strong>React + Vite + Leaflet</strong> (frontend).
</p>

<hr />

<h2>📦 Project Structure</h2>

<pre>
MapLiy/
│
├── maps-backend/     → NestJS API (v11) + Prisma + PostgreSQL/PostGIS
└── maps-frontend/    → React (v19) + Vite + Leaflet UI
</pre>

<hr />

<h2>🚀 Tech Stack</h2>

<h3>Backend</h3>
<ul>
  <li>NestJS (v11)</li>
  <li>Prisma ORM</li>
  <li>PostgreSQL + PostGIS</li>
  <li>TypeScript</li>
  <li>Jest (unit & e2e tests)</li>
  <li>ESLint + Prettier</li>
</ul>

<h3>Frontend</h3>
<ul>
  <li>React (v19)</li>
  <li>Vite</li>
  <li>Leaflet + React-Leaflet</li>
  <li>Axios</li>
</ul>

<hr />

<h2>🗄️ Backend Overview (maps-backend)</h2>

<p>
  Built with <strong>NestJS</strong> and <strong>Prisma</strong>. The core
  domain model is <code>Place</code>.
</p>

<h3>📌 Place Model</h3>

<ul>
  <li><code>id</code> – UUID</li>
  <li><code>name</code> – string</li>
  <li><code>location</code> – PostGIS Geography (Point)</li>
  <li><code>address</code> – optional string</li>
  <li><code>businessNature</code> – optional string</li>
  <li><code>rating</code> – optional float</li>
  <li><code>imageUrl</code> – optional string</li>
  <li><code>createdAt</code> / <code>updatedAt</code></li>
</ul>

<h3>📁 Important Paths</h3>

<ul>
  <li><code>maps-backend/prisma/schema.prisma</code></li>
  <li><code>maps-backend/prisma/migrations/</code></li>
  <li><code>maps-backend/src/places/</code> (controller, service, DTOs)</li>
  <li><code>maps-backend/test/</code></li>
</ul>

<h3>▶️ Backend Setup</h3>

<pre>
cd maps-backend
npm install
</pre>

<h4>Environment Variables</h4>

Create a <code>.env</code> file inside <code>maps-backend/</code>:

<pre>
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/mapliy?schema=public"
</pre>

<h4>Run Prisma Migration</h4>

<pre>
npx prisma migrate dev
</pre>

<h4>Run Development Server</h4>

<pre>
npm run start:dev
</pre>

<h4>Run Tests</h4>

<pre>
npm run test
npm run test:e2e
</pre>

<hr />

<h2>🗺️ Frontend Overview (maps-frontend)</h2>

<p>
  React + Vite application using <strong>Leaflet</strong> for map rendering.
  Main component:
</p>

<pre>
maps-frontend/src/components/MapView.jsx
</pre>

<h3>▶️ Frontend Setup</h3>

<pre>
cd maps-frontend
npm install
npm run dev
</pre>

<h3>Build for Production</h3>

<pre>
npm run build
npm run preview
</pre>

<hr />

<h2>📡 Current Status</h2>

<ul>
  <li>✅ Backend API skeleton implemented</li>
  <li>✅ Prisma schema + initial migration created</li>
  <li>✅ Place domain model defined</li>
  <li>✅ Frontend Leaflet map scaffolded</li>
  <li>⚠️ Database connection must be configured locally</li>
  <li>⚠️ Frontend ↔ Backend API integration pending</li>
</ul>

<hr />

<h2>🛠️ Furhter Steps</h2>

<ol>
  <li>Add complete environment configuration documentation</li>
  <li>Implement nearby search & pagination endpoints</li>
  <li>Connect <code>MapView</code> to backend API</li>
  <li>Add UI for creating/updating Places</li>
  <li>Add CI pipeline & deployment instructions</li>
</ol>

<hr />
<h2>📄 License</h2>

<p>MIT (or update with your preferred license)</p>
```

export default function HomePage() {
  return (
    <div className="grid grid-3">
      <section className="card">
        <h2 className="section-title">Project</h2>
        <p>
          Lekya Logistics - Delivery Management System. Use <strong>Admin</strong> to manage orders and assignments, and <strong>Driver</strong> for delivery workflow and live tracking.
        </p>
      </section>
      <section className="card">
        <h2 className="section-title">Environment</h2>
        <ul>
          <li>Next.js App Router</li>
          <li>Firebase Auth + Realtime Database</li>
          <li>PWA ready</li>
        </ul>
      </section>
      <section className="card">
        <h2 className="section-title">Getting Started</h2>
        <ol>
          <li>Set Firebase env variables.</li>
          <li>Open Admin to assign orders.</li>
          <li>Open Driver on mobile for live GPS.</li>
        </ol>
      </section>
    </div>
  );
}


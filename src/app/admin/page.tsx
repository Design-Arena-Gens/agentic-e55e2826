"use client";
import { useEffect, useMemo, useState } from 'react';
import MapView from '@/components/MapView';
import { onValue, ref, set, update } from 'firebase/database';
import { rtdb } from '@/lib/firebase';

type Order = {
  id: string;
  customerName: string;
  address: string;
  status: 'pending' | 'accepted' | 'picked_up' | 'in_transit' | 'delivered' | 'returned';
  assignedDriverId?: string;
  cashCOD?: number;
};

type Driver = {
  id: string;
  name: string;
  phone: string;
  active: boolean;
};

export default function AdminPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [locations, setLocations] = useState<{ driverId: string; lat: number; lng: number; timestamp: number }[]>([]);
  const [assignment, setAssignment] = useState<{ orderId: string; driverId: string }>({ orderId: '', driverId: '' });
  const [approvals, setApprovals] = useState<Record<string, { amountDeclared: number; approved: boolean }>>({});

  useEffect(() => {
    const db = rtdb();
    const offOrders = onValue(ref(db, 'orders'), (snap) => {
      const val = snap.val() || {};
      setOrders(
        Object.entries(val).map(([id, o]: any) => ({
          id,
          customerName: o.customerName,
          address: o.address,
          status: o.status,
          assignedDriverId: o.assignedDriverId,
          cashCOD: o.cashCOD
        }))
      );
    });
    const offDrivers = onValue(ref(db, 'drivers'), (snap) => {
      const val = snap.val() || {};
      setDrivers(Object.entries(val).map(([id, d]: any) => ({ id, name: d.name, phone: d.phone, active: !!d.active })));
    });
    const offLoc = onValue(ref(db, 'driverLocations'), (snap) => {
      const val = snap.val() || {};
      const list = Object.entries(val).map(([driverId, loc]: any) => ({
        driverId,
        lat: loc.lat || 0,
        lng: loc.lng || 0,
        timestamp: loc.timestamp || 0
      }));
      setLocations(list);
    });
    const offCash = onValue(ref(db, 'cashCollections'), (snap) => {
      setApprovals(snap.val() || {});
    });
    return () => {
      offOrders(); offDrivers(); offLoc(); offCash();
    };
  }, []);

  const pendingOrders = useMemo(() => orders.filter((o) => !o.assignedDriverId || o.status === 'pending'), [orders]);

  const assignOrder = async () => {
    if (!assignment.orderId || !assignment.driverId) return;
    const db = rtdb();
    await update(ref(db, `orders/${assignment.orderId}`), {
      assignedDriverId: assignment.driverId,
      status: 'accepted'
    });
    setAssignment({ orderId: '', driverId: '' });
  };

  const approveCash = async (driverId: string) => {
    const db = rtdb();
    await update(ref(db, `cashCollections/${driverId}`), { approved: true });
  };

  const seedDemoData = async () => {
    const db = rtdb();
    const demoDrivers: Record<string, Driver> = {
      d1: { id: 'd1', name: 'Asha', phone: '9990001111', active: true },
      d2: { id: 'd2', name: 'Ravi', phone: '9990002222', active: true }
    };
    const demoOrders: Record<string, Order> = {
      o1: { id: 'o1', customerName: 'Rahul Verma', address: 'DLF Cybercity, Gurgaon', status: 'pending', cashCOD: 500 },
      o2: { id: 'o2', customerName: 'Priya Singh', address: 'Indiranagar, Bengaluru', status: 'pending', cashCOD: 1200 }
    };
    await set(ref(db, 'drivers'), demoDrivers);
    await set(ref(db, 'orders'), demoOrders);
  };

  return (
    <div className="grid grid-2">
      <section className="card">
        <h2 className="section-title">Assignment</h2>
        <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
          <select className="select" value={assignment.orderId} onChange={(e) => setAssignment((s) => ({ ...s, orderId: e.target.value }))}>
            <option value="">Select Order</option>
            {pendingOrders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.id} ? {o.customerName}
              </option>
            ))}
          </select>
          <select className="select" value={assignment.driverId} onChange={(e) => setAssignment((s) => ({ ...s, driverId: e.target.value }))}>
            <option value="">Select Driver</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.id})
              </option>
            ))}
          </select>
          <button className="btn" onClick={assignOrder} disabled={!assignment.orderId || !assignment.driverId}>Assign</button>
          <button className="btn btn-secondary" onClick={seedDemoData}>Seed Demo</button>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Status</th>
              <th>Driver</th>
              <th>COD</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td>
                <td>{o.customerName}</td>
                <td><span className="badge status-badge">{o.status}</span></td>
                <td>{o.assignedDriverId || '-'}</td>
                <td>{o.cashCOD ? `?${o.cashCOD}` : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2 className="section-title">Live Drivers</h2>
        <MapView locations={locations} />
        <div style={{ marginTop: 12 }}>
          <h3 className="section-title">Cash Collection</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Declared</th>
                <th>Approved</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((d) => {
                const cash = approvals[d.id] || { amountDeclared: 0, approved: false };
                return (
                  <tr key={d.id}>
                    <td>{d.name} ({d.id})</td>
                    <td>?{cash.amountDeclared || 0}</td>
                    <td>{cash.approved ? 'Yes' : 'No'}</td>
                    <td>
                      <button className="btn btn-success" onClick={() => approveCash(d.id)} disabled={cash.approved}>
                        Approve
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onValue, ref, set, update } from 'firebase/database';
import { rtdb } from '@/lib/firebase';

type Order = {
  id: string;
  customerName: string;
  address: string;
  status: 'pending' | 'accepted' | 'picked_up' | 'in_transit' | 'delivered' | 'returned';
  assignedDriverId?: string;
  cashCOD?: number;
  barcode?: string;
};

const DRIVER_ID_KEY = 'lekya_driver_id';

export default function DriverPage() {
  const [driverId, setDriverId] = useState<string>('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [geoAllowed, setGeoAllowed] = useState<boolean>(false);
  const [declared, setDeclared] = useState<number>(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [barcode, setBarcode] = useState<string>('');

  useEffect(() => {
    const id = window.localStorage.getItem(DRIVER_ID_KEY) || '';
    setDriverId(id);
  }, []);

  useEffect(() => {
    if (!driverId) return;
    window.localStorage.setItem(DRIVER_ID_KEY, driverId);
  }, [driverId]);

  useEffect(() => {
    const db = rtdb();
    const off = onValue(ref(db, 'orders'), (snap) => {
      const val = snap.val() || {};
      const list: Order[] = Object.entries(val).map(([id, o]: any) => ({
        id, customerName: o.customerName, address: o.address, status: o.status, assignedDriverId: o.assignedDriverId, cashCOD: o.cashCOD, barcode: o.barcode
      }));
      setOrders(list);
    });
    return () => off();
  }, []);

  const myOrders = useMemo(() => orders.filter((o) => o.assignedDriverId === driverId), [orders, driverId]);

  const updateStatus = async (orderId: string, status: Order['status']) => {
    const db = rtdb();
    await update(ref(db, `orders/${orderId}`), { status });
  };

  const declareCash = async () => {
    if (!driverId) return;
    const db = rtdb();
    await set(ref(db, `cashCollections/${driverId}`), { amountDeclared: declared, approved: false });
    setDeclared(0);
  };

  // Live GPS
  useEffect(() => {
    if (!driverId) return;
    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        setGeoAllowed(true);
        const { latitude, longitude } = pos.coords;
        const db = rtdb();
        await set(ref(db, `driverLocations/${driverId}`), {
          lat: latitude,
          lng: longitude,
          timestamp: Date.now()
        });
      },
      () => setGeoAllowed(false),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [driverId]);

  // Barcode scanner
  const startScan = useCallback(async () => {
    if (!videoRef.current) return;
    const supportsBarcodeDetector = 'BarcodeDetector' in window;
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    videoRef.current.srcObject = stream;
    await videoRef.current.play();
    if (supportsBarcodeDetector) {
      const detector = new (window as any).BarcodeDetector({ formats: ['qr_code', 'code_128', 'code_39', 'ean_13'] });
      let stopped = false;
      const loop = async () => {
        if (!videoRef.current || stopped) return;
        try {
          const barcodes = await detector.detect(videoRef.current);
          if (barcodes && barcodes[0]) {
            setBarcode(barcodes[0].rawValue || barcodes[0].rawValue);
            stopped = true;
            const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
            tracks.forEach((t) => t.stop());
          }
        } catch {}
        requestAnimationFrame(loop);
      };
      loop();
    } else {
      // Fallback: simple snapshot loop with no decoding (placeholder)
      // For broader device support, integrate jsQR here.
    }
  }, []);

  const attachBarcodeToOrder = async (orderId: string) => {
    if (!barcode) return;
    const db = rtdb();
    await update(ref(db, `orders/${orderId}`), { barcode });
    setBarcode('');
  };

  return (
    <div className="grid">
      <section className="card">
        <h2 className="section-title">Driver Identity</h2>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <input className="input" placeholder="Enter Driver ID (e.g., d1)" value={driverId} onChange={(e) => setDriverId(e.target.value)} />
          <span className="badge">{geoAllowed ? 'GPS ON' : 'GPS OFF'}</span>
        </div>
      </section>

      <section className="card">
        <h2 className="section-title">My Tasks</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {myOrders.map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td>
                <td>{o.customerName}<div style={{ color: '#b5c2e1', fontSize: 12 }}>{o.address}</div></td>
                <td><span className="badge status-badge">{o.status}</span></td>
                <td style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary" onClick={() => updateStatus(o.id, 'picked_up')}>Picked Up</button>
                  <button className="btn" onClick={() => updateStatus(o.id, 'in_transit')}>In Transit</button>
                  <button className="btn btn-success" onClick={() => updateStatus(o.id, 'delivered')}>Delivered</button>
                  <button className="btn btn-warning" onClick={() => updateStatus(o.id, 'returned')}>Returned</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2 className="section-title">Barcode Scanner</h2>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
          <button className="btn" onClick={startScan}>Start Scan</button>
          <span className="badge">{barcode ? `Scanned: ${barcode}` : 'Awaiting scan'}</span>
        </div>
        <video ref={videoRef} style={{ width: '100%', maxWidth: 480, borderRadius: 12, border: '1px solid var(--border)' }} playsInline muted />
        {barcode && (
          <div style={{ marginTop: 12 }}>
            <label>Attach to order:</label>
            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <select className="select" onChange={(e) => attachBarcodeToOrder(e.target.value)} defaultValue="">
                <option value="" disabled>Select order</option>
                {myOrders.map((o) => (
                  <option key={o.id} value={o.id}>{o.id} - {o.customerName}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="section-title">Cash Reconciliation</h2>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <input className="input" type="number" placeholder="Declare collected COD amount" value={declared} onChange={(e) => setDeclared(parseInt(e.target.value || '0', 10))} />
          <button className="btn btn-success" onClick={declareCash} disabled={!driverId || declared <= 0}>Declare</button>
        </div>
      </section>
    </div>
  );
}


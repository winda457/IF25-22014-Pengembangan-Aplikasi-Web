// TODO 1.2: tampilkan 3 + (A mod 3) KartuMatkul dengan map dan key
// TODO 2: tombol Ambil mata kuliah, total SKS di atas, batas 20 + B SKS (butuh "use client")
// TODO 3: ganti array tetap dengan data dari /matkul.json (useEffect, teks memuat, pesan gagal)
"use client";

import { useEffect, useState } from "react";
import KartuMatkul from "../components/KartuMatkul";

const API_URL = "http://localhost:8000";
const BATAS_SKS = 20 + 2; // 20 + B, B = 2

const matkul = [
  { kode: "IF25-22014", nama: "Pengembangan Aplikasi Web", sks: 3 },
];

export default function Beranda() {
  const [daftarMatkul, setDaftarMatkul] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [galatMuat, setGalatMuat] = useState("");
  const [kode, setKode] = useState("");
  const [nama, setNama] = useState("");
  const [sks, setSks] = useState("");
  const [pesanForm, setPesanForm] = useState("");
  const [fieldErrors, setFieldErrors] = useState({}); // BARU 4.4

  useEffect(() => {
    fetch(`${API_URL}/matkul`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((data) => { setDaftarMatkul(data); setMemuat(false); })
      .catch(() => { setGalatMuat("Gagal memuat"); setMemuat(false); });
  }, []);

  const totalSks = daftarMatkul.reduce((jumlah, m) => jumlah + m.sks, 0);

  async function kirim(e) {
    e.preventDefault();
    setPesanForm("");
    setFieldErrors({}); // BARU 4.4
    try {
      const res = await fetch(`${API_URL}/matkul`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode: kode.trim(), nama: nama.trim(), sks: Number(sks) }),
      });
      if (res.status === 422) { // BARU 4.4
        const { detail } = await res.json();
        const errors = {};
        for (const err of detail) {
          const field = err.loc?.[err.loc.length - 1];
          if (field && !errors[field]) errors[field] = err.msg;
        }
        setFieldErrors(errors);
        return;
      }
      if (!res.ok) {
        setPesanForm(`Gagal menambah (status ${res.status})`);
        return;
      }
      const baru = await res.json();
      setDaftarMatkul([...daftarMatkul, baru]);
      setKode("");
      setNama("");
      setSks("");
    } catch {
      setPesanForm("Server tidak dapat dihubungi");
    }
  }

  return (
    <main>
      <h1>Mata kuliah</h1>

      <p>Total SKS: {totalSks} / {BATAS_SKS}</p>
      {totalSks > BATAS_SKS && <p role="alert">Total SKS melebihi batas {BATAS_SKS}</p>}
      {memuat && <p>Memuat...</p>}
      {galatMuat && <p role="alert">{galatMuat}</p>}

      {daftarMatkul.map((m) => (
        <article key={m.id}>
          <h3>{m.nama}</h3>
          <p>{m.kode} · {m.sks} SKS</p>
        </article>
      ))}

      <h2>Tambah mata kuliah</h2>
      <form onSubmit={kirim} noValidate>{/* BARU 4.4 */}
        <p>
          <label htmlFor="kode">Kode </label>
          <input id="kode" value={kode} onChange={(e) => setKode(e.target.value)} />
          {fieldErrors.kode && <p role="alert">{fieldErrors.kode}</p>}{/* BARU 4.4 */}
        </p>
        <p>
          <label htmlFor="nama">Nama </label>
          <input id="nama" value={nama} onChange={(e) => setNama(e.target.value)} />
          {fieldErrors.nama && <p role="alert">{fieldErrors.nama}</p>}{/* BARU 4.4 */}
        </p>
        <p>
          <label htmlFor="sks">SKS </label>
          <input id="sks" value={sks} onChange={(e) => setSks(e.target.value)} />
          {fieldErrors.sks && <p role="alert">{fieldErrors.sks}</p>}{/* BARU 4.4 */}
        </p>
        <button type="submit">Tambah</button>
        {pesanForm && <p role="alert">{pesanForm}</p>}
      </form>
    </main>
  );
}
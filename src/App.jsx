import { useState } from 'react'
import { supabase } from './supabaseClient'
import './App.css'
import logoMI from './logo_mi.jpeg'

function App() {
  const [role, setRole] = useState('')
  const [menuBuka, setMenuBuka] = useState(false)
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pesan, setPesan] = useState('')

  const tesKoneksi = async () => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .limit(1)

  if (error) {
    console.log('Koneksi atau tabel bermasalah:', error.message)
  } else {
    console.log('Supabase berhasil terhubung!', data)
  }
}

  const [aspirasi, setAspirasi] = useState([])


  const [judul, setJudul] = useState('')
  const [kategori, setKategori] = useState('Lingkungan')
  const [namaPelapor, setNamaPelapor] = useState('')
  const [isi, setIsi] = useState('')
  const [pencarian, setPencarian] = useState('')
  const [filter, setFilter] = useState('Semua')
  const [detail, setDetail] = useState(null)
  const [editId, setEditId] = useState(null)
  const [tanggapan, setTanggapan] = useState({})
  const [daftarTanggapan, setDaftarTanggapan] = useState({})

  const [halamanState, setHalamanState] = useState('beranda')

  const ambilAspirasi = async (rolePengguna = role) => {
  const { data: { user }, error: errorUser } =
    await supabase.auth.getUser()

  if (errorUser || !user) {
    setAspirasi([])
    return
  }

  let query = supabase
    .from('aspirasi')
    .select('*')
    .order('created_at', { ascending: false })

  if (rolePengguna !== 'admin') {
    query = query.eq('user_id', user.id)
  }

  const { data, error } = await query

  if (error) {
    console.error('Gagal mengambil aspirasi:', error.message)
    alert('Gagal mengambil data aspirasi: ' + error.message)
    return
  }

  const daftarUser = [...new Set(
    (data || []).map(a => a.user_id)
  )]

  let daftarProfil = []

  if (daftarUser.length > 0) {
    const { data: profilData, error: errorProfil } =
      await supabase
        .from('profiles')
        .select('id, nama_lengkap')
        .in('id', daftarUser)

    if (errorProfil) {
      console.error('Gagal mengambil profil:', errorProfil.message)
    } else {
      daftarProfil = profilData || []
    }
  }

  const petaNama = {}

  daftarProfil.forEach(p => {
    petaNama[p.id] = p.nama_lengkap
  })

  setAspirasi(
  (data || []).map(a => ({
    ...a,
    isi: a.isi_aspirasi,
    nama: a.nama_pelapor || petaNama[a.user_id] || 'Siswa'
  }))
)
}

const ambilTanggapan = async () => {
  const { data, error } = await supabase
    .from('tanggapan')
    .select('*')

  if (error) {
    console.error('Gagal mengambil tanggapan:', error.message)
    alert('Gagal mengambil tanggapan: ' + error.message)
    return
  }

  const petaTanggapan = {}

  ;(data || []).forEach(t => {
    petaTanggapan[t.aspirasi_id] = t.isi_tanggapan
  })

  setDaftarTanggapan(petaTanggapan)
}

  const prosesAutentikasi = async (e, daftar) => {
  e.preventDefault()
  setPesan('Memproses...')

  try {
    if (daftar) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            nama_lengkap: nama.trim()
          }
        }
      })

      if (error) throw error

      if (!data.session) {
        setPesan(
          'Pendaftaran berhasil. Silakan cek email jika verifikasi email diaktifkan.'
        )
        return
      }

      const { data: profil, error: errorProfil } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single()

      if (errorProfil) throw errorProfil

      setNama(profil.nama_lengkap || '')
setRole(profil.role)
await ambilAspirasi(profil.role)
await ambilTanggapan()
setHalamanState('dashboard')
      setMenuBuka(false)
      setPesan('')
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      })

      if (error) throw error

      const { data: profil, error: errorProfil } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single()

      if (errorProfil) throw errorProfil

      setNama(profil.nama_lengkap || 'Pengguna')
      setEmail(profil.email || data.user.email)
      setRole(profil.role)
await ambilAspirasi(profil.role)
await ambilTanggapan()
setHalamanState('dashboard')
      setMenuBuka(false)
      setPesan('')
    }
  } catch (error) {
    setPesan(error.message)
  }
}

const logout = async () => {
  const { error } = await supabase.auth.signOut()

  if (error) {
    setPesan(error.message)
    return
  }

  setRole('')
  setNama('')
  setEmail('')
  setPassword('')
  setPesan('')
  setHalamanState('beranda')
  setMenuBuka(false)
}

  const simpanAspirasi = async (e) => {
  e.preventDefault()

  if (!namaPelapor.trim() || !judul.trim() || !isi.trim()) return

  const { data: { user }, error: errorUser } =
    await supabase.auth.getUser()

  if (errorUser || !user) {
    alert('Silakan login kembali.')
    return
  }

  if (editId) {
    const { error } = await supabase
      .from('aspirasi')
      .update({
        nama_pelapor: namaPelapor.trim(),
        judul,
        kategori,
        isi_aspirasi: isi
      })
      .eq('id', editId)
      .eq('user_id', user.id)

    if (error) {
      alert('Gagal mengedit aspirasi: ' + error.message)
      return
    }

    setEditId(null)
  } else {
    const { error } = await supabase
      .from('aspirasi')
      .insert({
        user_id: user.id,
        nama_pelapor: namaPelapor.trim(),
        judul,
        kategori,
        isi_aspirasi: isi,
        status: 'Menunggu'
      })

    if (error) {
      alert('Gagal menyimpan aspirasi: ' + error.message)
      return
    }
  }

  setNamaPelapor('')
  setJudul('')
  setIsi('')
  setKategori('Lingkungan')

  await ambilAspirasi()
  setHalamanState('riwayat')
}

  const hapusAspirasi = async (id) => {
  if (!window.confirm('Yakin ingin menghapus aspirasi ini?')) {
    return
  }

  const { data: { user }, error: errorUser } =
    await supabase.auth.getUser()

  if (errorUser || !user) {
    alert('Silakan login kembali.')
    return
  }

  const { error } = await supabase
    .from('aspirasi')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    alert('Gagal menghapus aspirasi: ' + error.message)
    return
  }

  alert('Aspirasi berhasil dihapus.')
  await ambilAspirasi()
}

const ubahStatus = async (id, statusBaru) => {
  const { error } = await supabase
    .from('aspirasi')
    .update({ status: statusBaru })
    .eq('id', id)

  if (error) {
    alert('Gagal mengubah status: ' + error.message)
    return
  }

  await ambilAspirasi('admin')
}

const hapusAspirasiAdmin = async (id) => {
  if (!window.confirm('Yakin ingin menghapus aspirasi ini beserta tanggapannya?')) {
    return
  }

  // Hapus tanggapan terlebih dahulu
  const { error: errorTanggapan } = await supabase
    .from('tanggapan')
    .delete()
    .eq('aspirasi_id', id)

  if (errorTanggapan) {
    alert('Gagal menghapus tanggapan: ' + errorTanggapan.message)
    return
  }

  // Hapus aspirasi
  const { error } = await supabase
    .from('aspirasi')
    .delete()
    .eq('id', id)

  if (error) {
    alert('Gagal menghapus aspirasi: ' + error.message)
    return
  }

  alert('Aspirasi berhasil dihapus.')

  await ambilAspirasi('admin')
  await ambilTanggapan()
}

const simpanTanggapan = async (a) => {
  const isiTanggapan = tanggapan[a.id]?.trim()

  if (!isiTanggapan) {
    alert('Tanggapan tidak boleh kosong.')
    return
  }

  const { data: { user }, error: errorUser } =
    await supabase.auth.getUser()

  if (errorUser || !user) {
    alert('Silakan login kembali.')
    return
  }

  const { data: dataLama, error: errorCek } = await supabase
    .from('tanggapan')
    .select('aspirasi_id')
    .eq('aspirasi_id', a.id)
    .limit(1)
    .maybeSingle()

  if (errorCek) {
    alert('Gagal memeriksa tanggapan: ' + errorCek.message)
    return
  }

  let hasil

  if (dataLama) {
    hasil = await supabase
      .from('tanggapan')
      .update({
        admin_id: user.id,
        isi_tanggapan: isiTanggapan
      })
      .eq('aspirasi_id', a.id)
  } else {
    hasil = await supabase
      .from('tanggapan')
      .insert({
        aspirasi_id: a.id,
        admin_id: user.id,
        isi_tanggapan: isiTanggapan
      })
  }

  if (hasil.error) {
    alert('Gagal menyimpan tanggapan: ' + hasil.error.message)
    return
  }

  await ambilTanggapan()
  alert('Tanggapan berhasil disimpan ke Supabase!')
}

const hapusTanggapan = async (id) => {
  if (!window.confirm('Yakin ingin menghapus tanggapan ini?')) {
    return
  }

  const { error } = await supabase
    .from('tanggapan')
    .delete()
    .eq('aspirasi_id', id)

  if (error) {
    alert('Gagal menghapus tanggapan: ' + error.message)
    return
  }

  setTanggapan(old => ({
    ...old,
    [id]: ''
  }))

  await ambilTanggapan()

  alert('Tanggapan berhasil dihapus.')
}

  const mulaiEdit = (a) => {
  setEditId(a.id)
  setNamaPelapor(a.nama_pelapor || a.nama || '')
  setJudul(a.judul)
  setKategori(a.kategori)
  setIsi(a.isi)
  setHalamanState('buat')
}

  const dataTampil = aspirasi.filter(a => {
    const cocokCari = `${a.judul} ${a.nama}`
      .toLowerCase()
      .includes(pencarian.toLowerCase())

    const cocokFilter =
      filter === 'Semua' || a.status === filter

    return cocokCari && cocokFilter
  })

  const total = aspirasi.length
  const menunggu = aspirasi.filter(a => a.status === 'Menunggu').length
  const diproses = aspirasi.filter(a => a.status === 'Diproses').length
  const selesai = aspirasi.filter(a => a.status === 'Selesai').length

  const statusClass = (status) => status.toLowerCase()

  const navigasi = role === 'admin'
    ? [
        ['beranda', '⌂', 'Beranda'],
        ['dashboard', '▦', 'Dashboard'],
        ['data', '▤', 'Data Aspirasi'],
        ['tanggapan', '✉', 'Data Tanggapan'],
        ['profil', '♙', 'Profil Saya']
      ]
    : [
        ['beranda', '⌂', 'Beranda'],
        ['dashboard', '▦', 'Dashboard'],
        ['buat', '+', 'Buat Aspirasi'],
        ['riwayat', '▤', 'Riwayat Aspirasi'],
        ['profil', '♙', 'Profil Saya']
      ]

  const judulHalaman = {
    dashboard: 'Dashboard',
    buat: editId ? 'Edit Aspirasi' : 'Buat Aspirasi',
    riwayat: 'Riwayat Aspirasi',
    data: 'Data Aspirasi',
    tanggapan: 'Data Tanggapan',
    profil: 'Profil Saya'
  }

  const tabelAspirasi = (admin = false) => (
    <div className="table-wrap">
      <div className="table-tools">
        <input
          placeholder="Cari judul atau nama siswa..."
          value={pencarian}
          onChange={e => setPencarian(e.target.value)}
        />

        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          <option>Semua</option>
          <option>Menunggu</option>
          <option>Diproses</option>
          <option>Selesai</option>
        </select>
      </div>

      <table>
        <thead>
          <tr>
            <th>No.</th>
            {admin && <th>Nama Siswa</th>}
            <th>Judul Aspirasi</th>
            <th>Kategori</th>
            <th>Status</th>
            <th>Aksi</th>
          </tr>
        </thead>

        <tbody>
          {dataTampil.map((a, i) => (
              <tr key={a.id}>
                <td>{i + 1}</td>
                {admin && <td>{a.nama}</td>}
                <td>{a.judul}</td>
                <td>{a.kategori}</td>
                <td>
                  <span className={`status ${statusClass(a.status)}`}>
                    {a.status}
                  </span>
                </td>
                <td>
                  <div className="aksi">
                    <button
                      className="btn-detail"
                      onClick={() => setDetail(a)}
                    >
                      Detail
                    </button>

                    {!admin && a.status === 'Menunggu' && (
                      <>
                        <button
                          className="btn-edit"
                          onClick={() => mulaiEdit(a)}
                        >
                          Edit
                        </button>

                        <button
                          className="btn-hapus"
                          onClick={() => hapusAspirasi(a.id)}
                        >
                          Hapus
                        </button>
                      </>
                    )}

                    {admin && (
  <>
    <select
      value={a.status}
      onChange={e => ubahStatus(a.id, e.target.value)}
    >
      <option>Menunggu</option>
      <option>Diproses</option>
      <option>Selesai</option>
    </select>

    <button
      className="btn-hapus"
      onClick={() => hapusAspirasiAdmin(a.id)}
    >
      Hapus
    </button>
  </>
)}
                  </div>
                </td>
              </tr>
            ))}

          {dataTampil.length === 0 && (
            <tr>
              <td colSpan={admin ? 6 : 5} className="kosong">
                Belum ada data aspirasi.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )

  // HALAMAN BERANDA
  if (halamanState === 'beranda') {
    return (
      <div className="website">
        <header className="home-header">
          <div className="brand">
            <img src={logoMI} alt="Logo MI Darussalam" className="logo-img" />

            <div className="brand-school">
              <h2>SIAS</h2>
              <small>Layanan Aspirasi Digital MI Darussalam</small>
            </div>
          </div>

          <nav>
            <button
              className="nav-active"
              onClick={() => setHalamanState('beranda')}
            >
              Beranda
            </button>

            <button onClick={() => setHalamanState('login')}>
              Login
            </button>

            <button
              className="btn-daftar"
              onClick={() => setHalamanState('register')}
            >
              Daftar
            </button>
          </nav>
        </header>

        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">
              MI DARUSSALAM • LAYANAN DIGITAL
            </span>

            <h1>
              Sampaikan Aspirasimu,
              <br />
              <span>Untuk Madrasah Lebih Baik</span>
            </h1>

            <p>
              Ruang digital bagi siswa MI Darussalam untuk menyampaikan
              aspirasi, saran, dan masukan demi lingkungan madrasah
              yang lebih baik
            </p>

            <div className="hero-actions">
              <button
                className="btn-primary"
                onClick={() => setHalamanState('login')}
              >
                Mulai Sampaikan Aspirasi →
              </button>

              <button
                className="btn-outline"
                onClick={() => setHalamanState('register')}
              >
                Buat Akun
              </button>

            </div>
          </div>

          <div className="hero-illustration">
            <div className="illustration-circle">✦</div>

            <div className="illustration-card">
              <div className="illustration-icon">✉</div>
              <h3>Suara Siswa</h3>
              <p>
                Setiap aspirasi berarti untuk kemajuan madrasah.
              </p>
            </div>

            <div className="floating-note">
              💬 Aspirasi kamu penting!
            </div>
          </div>
        </section>

        <section className="about">
          <div className="section-label">TENTANG APLIKASI</div>
          <h2>Apa itu SIAS?</h2>

          <p>
            <b>SIAS</b> (Sistem Informasi Aspirasi Siswa) adalah layanan aspirasi digital 
            yang disediakan untuk memudahkan siswa MI Darussalam dalam menyampaikan saran, pendapat, dan masukan terkait lingkungan serta kegiatan madrasah.
          </p>

          <div className="about-cards">
            <div>
              <span>01</span>
              <h3>Mudah Disampaikan</h3>
              <p>Siswa dapat menyampaikan aspirasi melalui aplikasi.</p>
            </div>

            <div>
              <span>02</span>
              <h3>Terorganisir</h3>
              <p>Aspirasi tersimpan dan dikelola secara terstruktur.</p>
            </div>

            <div>
              <span>03</span>
              <h3>Dapat Dipantau</h3>
              <p>Siswa dapat melihat perkembangan aspirasi.</p>
            </div>
          </div>
        </section>

        <section className="steps">
          <div className="section-label">ALUR PENGGUNAAN</div>
          <h2>Bagaimana cara menggunakannya?</h2>

          <div className="step-grid">
            <div>
              <b>1</b>
              <h3>Daftar & Login</h3>
              <p>Buat akun siswa untuk mulai menggunakan layanan digital.</p>
            </div>

            <div>
              <b>2</b>
              <h3>Kirim Aspirasi</h3>
              <p>Tulis aspirasi dan pilih kategori yang sesuai.</p>
            </div>

            <div>
              <b>3</b>
              <h3>Diproses Admin</h3>
              <p>Admin membaca dan menindaklanjuti aspirasi.</p>
            </div>

            <div>
              <b>4</b>
              <h3>Lihat Tanggapan</h3>
              <p>Pantau status dan tanggapan dari madrasah.</p>
            </div>
          </div>
        </section>

        <footer
          className="home-footer"
          style={{ textAlign: 'center', alignItems: 'center' }}
        >
          <div
            className="footer-school"
            style={{
              justifyContent: 'center',
              textAlign: 'center',
              flexWrap: 'wrap'
            }}
          >
            <div>
              <b>YAYASAN PENDIDIKAN ISLAM DARUSSALAM</b>
              <p>MADRASAH IBTIDAIYAH (MI)</p>
              <p>
                Jl. H. Rasam RT 05/02, Kelurahan Perigi Baru,
                Kecamatan Pondok Aren, Kota Tangerang Selatan.
              </p>
            </div>
          </div>

          <small>
            © 2026 YAYASAN PENDIDIKAN ISLAM DARUSSALAM. Seluruh hak cipta dilindungi.
          </small>
        </footer>
      </div>
    )
  }

  // HALAMAN LOGIN DAN DAFTAR
  if (halamanState === 'login' || halamanState === 'register') {
    const daftar = halamanState === 'register'

    return (
      <div className="auth-page">
        <button
          className="back-home"
          onClick={() => setHalamanState('beranda')}
        >
          ← Kembali ke Beranda
        </button>

        <div className="auth-card">
          <img src={logoMI} alt="Logo MI Darussalam" className="logo-img auth-logo-img" />

          <h1>
            {daftar ? 'Buat Akun Siswa' : 'Selamat Datang Kembali'}
          </h1>

          <p>
            {daftar
              ? 'Daftarkan akun untuk menggunakan layanan aspirasi digital'
              : 'Silakan masuk ke akun layanan aspirasi digital kamu'}
          </p>

          <form onSubmit={e => prosesAutentikasi(e, daftar)}>
            {daftar && (
              <label>
                Nama Lengkap
                <input
                  required
                  value={nama}
                  onChange={e => setNama(e.target.value)}
                  placeholder="Masukkan nama lengkap"
                />
              </label>
            )}

            <label>
              Email
              <input
                required
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="nama@email.com"
              />
            </label>

            <label>
              Password
              <input
                required
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Masukkan password"
              />
            </label>

{pesan && (
  <p style={{ color: '#c0392b', marginBottom: '12px' }}>
    {pesan}
  </p>
)}
            <button className="btn-primary full" type="submit">
              {daftar ? 'Daftar Sekarang' : 'Login'}
            </button>
          </form>

          <div className="auth-switch">
            {daftar ? 'Sudah punya akun?' : 'Belum punya akun?'}

            <button
              onClick={() =>
                setHalamanState(daftar ? 'login' : 'register')
              }
            >
              {daftar ? 'Login' : 'Daftar'}
            </button>
          </div>

    
        </div>
      </div>
    )
  }

  // HALAMAN DASHBOARD
  return (
    <div className="app-layout">
      {menuBuka && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuBuka(false)}
        />
      )}

      <aside className={`sidebar ${menuBuka ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <img src={logoMI} alt="Logo MI Darussalam" className="logo-img" />

          <div>
            <h2>MI DARUSSALAM</h2>
            <small>LAYANAN ASPIRASI DIGITAL</small>
          </div>

          <button
            className="close-menu"
            onClick={() => setMenuBuka(false)}
          >
            ×
          </button>
        </div>

        <div className="role-label">
          {role === 'admin' ? 'PANEL ADMINISTRATOR' : 'PANEL SISWA'}
        </div>

        <div className="menu-list">
          {navigasi.map(([id, icon, label]) => (
            <button
              key={id}
              className={
                halamanState === id
                  ? 'menu-item active'
                  : 'menu-item'
              }
              onClick={() => {
                setHalamanState(id)
                setMenuBuka(false)
              }}
            >
              <span>{icon}</span>
              {label}
            </button>
          ))}
        </div>

        <button className="menu-item logout" onClick={logout}>
          <span>⇥</span>
          Logout
        </button>

        <div className="sidebar-bottom">
          Layanan Aspirasi Digital
          <br />
          MI Darussalam
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="hamburger"
            onClick={() => setMenuBuka(!menuBuka)}
          >
            ☰
          </button>

          <div>
            <b>{judulHalaman[halamanState] || 'Dashboard'}</b>
            <small>MI Darussalam</small>
          </div>

          <div className="top-user">
            <div className="avatar">
              {(nama || 'S').charAt(0).toUpperCase()}
            </div>
            <span>{nama || 'Pengguna'}</span>
          </div>
        </header>

        <div className="page-content">
          {halamanState === 'beranda' && (
            <div className="welcome-panel">
              <span className="section-label">SELAMAT DATANG</span>
              <h1>Selamat datang</h1>
              <p>
                Sampaikan aspirasi dan masukan untuk kemajuan
                MI Darussalam.
              </p>
              <button
                className="btn-primary"
                onClick={() => setHalamanState('dashboard')}
              >
                Buka Dashboard →
              </button>
            </div>
          )}

          {halamanState === 'dashboard' && (
            <>
              <div className="welcome-panel compact">
                <span className="section-label">
                  DASHBOARD {role === 'admin' ? 'ADMIN' : 'SISWA'}
                </span>

                <h1>Halo, {nama}!</h1>

                <p>
                  {role === 'admin'
                    ? 'Kelola aspirasi siswa MI Darussalam melalui halaman ini.'
                    : 'Selamat datang. Yuk, sampaikan aspirasi untuk madrasah kita.'}
                </p>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <span>Total Aspirasi</span>
                  <strong>{total}</strong>
                  <small>Seluruh data aspirasi</small>
                </div>

                <div className="stat-card">
                  <span>Menunggu</span>
                  <strong>{menunggu}</strong>
                  <small>Belum diproses</small>
                </div>

                <div className="stat-card">
                  <span>Diproses</span>
                  <strong>{diproses}</strong>
                  <small>Sedang ditindaklanjuti</small>
                </div>

                <div className="stat-card">
                  <span>Selesai</span>
                  <strong>{selesai}</strong>
                  <small>Sudah ditindaklanjuti</small>
                </div>
              </div>

              <div className="content-card">
                <div className="card-heading">
                  <div>
                    <h2>Aspirasi Terbaru</h2>
                    <p>Data aspirasi terbaru yang masuk.</p>
                  </div>

                  <button
                    className="btn-outline"
                    onClick={() =>
                      setHalamanState(
                        role === 'admin' ? 'data' : 'riwayat'
                      )
                    }
                  >
                    Lihat Semua
                  </button>
                </div>

                {tabelAspirasi(role === 'admin')}
              </div>
            </>
          )}

          {halamanState === 'buat' && (
            <div className="content-card form-card">
              <h2>{editId ? 'Edit Aspirasi' : 'Sampaikan Aspirasi'}</h2>
              <p>Isi formulir berikut dengan aspirasi atau saran kamu.</p>

<label>
  Nama Pelapor
  <input
    required
    value={namaPelapor}
    onChange={e => setNamaPelapor(e.target.value)}
    placeholder="Masukkan nama pelapor"
  />
</label>
              <form onSubmit={simpanAspirasi}>
                <label>
                  Judul Aspirasi
                  <input
                    required
                    value={judul}
                    onChange={e => setJudul(e.target.value)}
                    placeholder="Masukkan judul aspirasi"
                  />
                </label>

                <label>
                  Kategori
                  <select
                    value={kategori}
                    onChange={e => setKategori(e.target.value)}
                  >
                    <option>Lingkungan</option>
                    <option>Fasilitas</option>
                    <option>Kegiatan</option>
                    <option>Pembelajaran</option>
                    <option>Lainnya</option>
                  </select>
                </label>

                <label>
                  Isi Aspirasi
                  <textarea
                    required
                    rows="6"
                    value={isi}
                    onChange={e => setIsi(e.target.value)}
                    placeholder="Tuliskan aspirasi atau saran kamu..."
                  />
                </label>

                <div className="form-actions">
                  <button className="btn-primary" type="submit">
                    Simpan Aspirasi
                  </button>

                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      setEditId(null)
                      setHalamanState('riwayat')
                    }}
                  >
                    Batal
                  </button>
                </div>
              </form>
            </div>
          )}

          {halamanState === 'riwayat' && (
            <div className="content-card">
              <div className="card-heading">
                <div>
                  <h2>Riwayat Aspirasi</h2>
                  <p>Daftar aspirasi yang telah kamu kirim.</p>
                </div>

                <button
                  className="btn-primary"
                  onClick={() => setHalamanState('buat')}
                >
                  + Buat Aspirasi
                </button>
              </div>

              {tabelAspirasi(false)}
            </div>
          )}

          {halamanState === 'data' && role === 'admin' && (
            <div className="content-card">
              <div className="card-heading">
                <div>
                  <h2>Data Aspirasi Siswa</h2>
                  <p>Kelola seluruh aspirasi yang masuk.</p>
                </div>

                <button
                  className="btn-primary"
                  onClick={() => window.print()}
                >
                  ▣ Cetak PDF
                </button>
              </div>

              {tabelAspirasi(true)}
            </div>
          )}

          {halamanState === 'tanggapan' && role === 'admin' && (
            <div className="content-card">
              <h2>Data Tanggapan</h2>
              <p>Berikan tanggapan terhadap aspirasi siswa.</p>

              {aspirasi.map(a => (
                <div className="response-row" key={a.id}>
                  <b>{a.judul}</b>
                  <small>{a.nama} • {a.status}</small>

                  <textarea
                    rows="2"
                    placeholder="Tulis tanggapan admin..."
                    value={tanggapan[a.id] || ''}
                    onChange={e =>
                      setTanggapan(old => ({
                        ...old,
                        [a.id]: e.target.value
                      }))
                    }
                  />

                  <button
  className="btn-primary"
  onClick={() => simpanTanggapan(a)}
>
  Simpan Tanggapan
</button>

{daftarTanggapan[a.id] && (
  <button
    className="btn-hapus"
    onClick={() => hapusTanggapan(a.id)}
  >
    Hapus Tanggapan
  </button>
)}


                </div>
              ))}
            </div>
          )}

          {halamanState === 'profil' && (
            <div className="content-card form-card">
              <h2>Profil Saya</h2>
              <p>Informasi akun pengguna.</p>

              <label>
                Nama Lengkap
                <input
                  value={nama}
                  onChange={e => setNama(e.target.value)}
                />
              </label>

              <label>
                Email
                <input value={email} readOnly />
              </label>

              <label>
                Role
                <input
                  value={role === 'admin' ? 'Administrator' : 'Siswa'}
                  readOnly
                />
              </label>

              <button
                className="btn-primary"
                onClick={() =>
                  alert(
                    'Perubahan profil akan disimpan ke Supabase pada tahap berikutnya.'
                  )
                }
              >
                Simpan Perubahan
              </button>
            </div>
          )}
        </div>
      </main>

      {detail && (
        <div className="modal-bg" onClick={() => setDetail(null)}>
          <div
            className="detail-modal"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setDetail(null)}
            >
              ×
            </button>

            <span className="section-label">DETAIL ASPIRASI</span>
            <h2>{detail.judul}</h2>
            <p><b>Nama:</b> {detail.nama}</p>
            <p><b>Kategori:</b> {detail.kategori}</p>
            <p><b>Status:</b> {detail.status}</p>

            <div className="detail-description">
              {detail.isi}
            </div>

            <div className="detail-description">
  <b>Tanggapan Admin:</b>
  <p>
    {daftarTanggapan[detail.id] || 'Belum ada tanggapan dari admin.'}
  </p>
</div>

            <button
              className="btn-primary"
              onClick={() => setDetail(null)}
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App

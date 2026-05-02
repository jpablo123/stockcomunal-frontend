# StockComunal Frontend -- Guia paso a paso

Stack: **React 18 + Vite + CSS puro**  
API base: `http://localhost:3000`

---

## Mapa de endpoints

| Metodo | Ruta | Auth | Body |
|--------|------|------|------|
| POST | /auth/register | no | `{ name, email, password }` |
| POST | /auth/login | no | `{ email, password }` → `{ access_token }` |
| GET | /herramientas | JWT | - |
| POST | /herramientas | JWT | `{ nombre, tipo, estado?, descripcion? }` |
| GET | /herramientas/:id | JWT | - |
| PATCH | /herramientas/:id | JWT | campos opcionales |
| DELETE | /herramientas/:id | JWT | - |
| GET | /vecinos | JWT | - |
| GET | /vecinos/:id | JWT | - |
| PATCH | /vecinos/:id | JWT | campos opcionales |
| DELETE | /vecinos/:id | JWT | - |
| GET | /prestamos | JWT | - |
| POST | /prestamos | JWT | `{ herramientaId, vecinoId, notas? }` |
| GET | /prestamos/:id | JWT | - |
| PATCH | /prestamos/:id/devolver | JWT | - |
| PATCH | /prestamos/:id | JWT | campos opcionales |
| DELETE | /prestamos/:id | JWT | - |

Estados posibles de herramienta: `DISPONIBLE` | `EN_PRESTAMO` | `EN_MANTENIMIENTO` | `DANIADA`

---

## 1. Crear el proyecto

```bash
npm create vite@latest stockcomunal-frontend -- --template react
cd stockcomunal-frontend
npm install
npm install react-router-dom
```

No necesitas nada mas. Sin Tailwind, sin axios -- CSS puro y `fetch` nativo.

---

## 2. Estructura de archivos

```
src/
├── main.jsx
├── App.jsx
├── index.css                  # estilos globales
├── context/
│   └── AuthContext.jsx        # LA CAJITA -- token vive aqui
├── hooks/
│   └── useApi.js              # helper que adjunta el token a cada fetch
├── components/
│   ├── PrivateRoute.jsx       # protege rutas sin token
│   └── Navbar.jsx
├── pages/
│   ├── LoginPage.jsx
│   ├── RegisterPage.jsx
│   ├── HerramientasPage.jsx
│   ├── PrestamoPage.jsx
│   └── VecinosPage.jsx
└── styles/
    ├── auth.css
    ├── herramientas.css
    └── table.css
```

---

## 3. La Cajita -- AuthContext

Este es el concepto central. Un Context de React que:
1. Guarda el token JWT en `localStorage`
2. Expone `login()`, `logout()`, y `token`
3. Envuelve toda la app para que cualquier componente pueda leer el token

```jsx
// src/context/AuthContext.jsx
import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  function login(jwt) {
    localStorage.setItem('token', jwt);
    setToken(jwt);
  }

  function logout() {
    localStorage.removeItem('token');
    setToken(null);
  }

  return (
    <AuthContext.Provider value={{ token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
```

**Por que `useState(() => localStorage.getItem('token'))`?**  
La funcion lazy solo corre una vez al montar. Si el usuario ya habia iniciado sesion antes y recarga la pagina, el token sobrevive.

---

## 4. useApi -- el fetch que siempre lleva el token

En lugar de repetir `headers: { Authorization: ... }` en cada fetch, creas un hook que lo inyecta automaticamente.

```js
// src/hooks/useApi.js
import { useAuth } from '../context/AuthContext';

const BASE = 'http://localhost:3000';

export function useApi() {
  const { token } = useAuth();

  async function request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message ?? `Error ${res.status}`);
    }

    return res.status === 204 ? null : res.json();
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    patch: (path, body) => request('PATCH', path, body),
    del: (path) => request('DELETE', path),
  };
}
```

Uso en cualquier componente:

```jsx
const api = useApi();

// GET sin pensar en el token
const herramientas = await api.get('/herramientas');

// POST con body
await api.post('/herramientas', { nombre: 'Martillo', tipo: 'Carpinteria' });

// DELETE
await api.del(`/herramientas/${id}`);
```

---

## 5. PrivateRoute -- proteger rutas sin token

```jsx
// src/components/PrivateRoute.jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PrivateRoute({ children }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return children;
}
```

---

## 6. Montar la app

```jsx
// src/main.jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
```

Orden de wrappers: `BrowserRouter` > `AuthProvider` > `App`.  
Si lo inviertes, el router no conoce el contexto y `useNavigate` falla.

```jsx
// src/App.jsx
import { Routes, Route } from 'react-router-dom';
import PrivateRoute from './components/PrivateRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HerramientasPage from './pages/HerramientasPage';
import PrestamoPage from './pages/PrestamoPage';
import VecinosPage from './pages/VecinosPage';
import Navbar from './components/Navbar';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<PrivateRoute><HerramientasPage /></PrivateRoute>} />
        <Route path="/prestamos" element={<PrivateRoute><PrestamoPage /></PrivateRoute>} />
        <Route path="/vecinos" element={<PrivateRoute><VecinosPage /></PrivateRoute>} />
      </Routes>
    </>
  );
}
```

---

## 7. LoginPage

```jsx
// src/pages/LoginPage.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/auth.css';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('http://localhost:3000/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Credenciales incorrectas');
      const { access_token } = await res.json();
      login(access_token);         // guarda en context + localStorage
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Iniciar sesion</h2>
        {error && <p className="error">{error}</p>}
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <input
          type="password"
          placeholder="Contrasena"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
        />
        <button type="submit">Entrar</button>
        <a href="/register">Registrarse</a>
      </form>
    </div>
  );
}
```

**Nota:** Login y Register NO usan `useApi()` porque no tienen token todavia. Hacen `fetch` directo.

---

## 8. RegisterPage

```jsx
// src/pages/RegisterPage.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/auth.css';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('http://localhost:3000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message ?? 'Error al registrar');
      }
      navigate('/login');
    } catch (err) {
      setError(err.message);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Crear cuenta</h2>
        {error && <p className="error">{error}</p>}
        <input placeholder="Nombre" value={form.name} onChange={set('name')} required />
        <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
        <input type="password" placeholder="Contrasena (min 6)" value={form.password} onChange={set('password')} required />
        <button type="submit">Registrarse</button>
        <a href="/login">Ya tengo cuenta</a>
      </form>
    </div>
  );
}
```

---

## 9. HerramientasPage

```jsx
// src/pages/HerramientasPage.jsx
import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import '../styles/herramientas.css';

const ESTADOS = ['DISPONIBLE', 'EN_PRESTAMO', 'EN_MANTENIMIENTO', 'DANIADA'];

const emptyForm = { nombre: '', tipo: '', estado: 'DISPONIBLE', descripcion: '' };

export default function HerramientasPage() {
  const api = useApi();
  const [herramientas, setHerramientas] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const data = await api.get('/herramientas');
      setHerramientas(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      if (editId) {
        await api.patch(`/herramientas/${editId}`, form);
        setEditId(null);
      } else {
        await api.post('/herramientas', form);
      }
      setForm(emptyForm);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Eliminar herramienta?')) return;
    await api.del(`/herramientas/${id}`);
    load();
  }

  function startEdit(h) {
    setEditId(h.id);
    setForm({ nombre: h.nombre, tipo: h.tipo, estado: h.estado, descripcion: h.descripcion ?? '' });
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="page">
      <h1>Herramientas</h1>
      {error && <p className="error">{error}</p>}

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>{editId ? 'Editar' : 'Nueva herramienta'}</h3>
        <input placeholder="Nombre" value={form.nombre} onChange={set('nombre')} required />
        <input placeholder="Tipo" value={form.tipo} onChange={set('tipo')} required />
        <select value={form.estado} onChange={set('estado')}>
          {ESTADOS.map((e) => <option key={e}>{e}</option>)}
        </select>
        <input placeholder="Descripcion (opcional)" value={form.descripcion} onChange={set('descripcion')} />
        <button type="submit">{editId ? 'Guardar cambios' : 'Agregar'}</button>
        {editId && <button type="button" onClick={() => { setEditId(null); setForm(emptyForm); }}>Cancelar</button>}
      </form>

      <table className="data-table">
        <thead>
          <tr>
            <th>Nombre</th><th>Tipo</th><th>Estado</th><th>Descripcion</th><th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {herramientas.map((h) => (
            <tr key={h.id}>
              <td>{h.nombre}</td>
              <td>{h.tipo}</td>
              <td><span className={`badge badge-${h.estado.toLowerCase()}`}>{h.estado}</span></td>
              <td>{h.descripcion ?? '-'}</td>
              <td>
                <button onClick={() => startEdit(h)}>Editar</button>
                <button className="btn-danger" onClick={() => handleDelete(h.id)}>Eliminar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

## 10. PrestamoPage

```jsx
// src/pages/PrestamoPage.jsx
import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import '../styles/table.css';

export default function PrestamoPage() {
  const api = useApi();
  const [prestamos, setPrestamos] = useState([]);
  const [herramientas, setHerramientas] = useState([]);
  const [vecinos, setVecinos] = useState([]);
  const [form, setForm] = useState({ herramientaId: '', vecinoId: '', notas: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/prestamos'),
      api.get('/herramientas'),
      api.get('/vecinos'),
    ]).then(([p, h, v]) => {
      setPrestamos(p);
      setHerramientas(h.filter((x) => x.estado === 'DISPONIBLE'));
      setVecinos(v);
    }).catch((err) => setError(err.message));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/prestamos', form);
      setForm({ herramientaId: '', vecinoId: '', notas: '' });
      const [p, h] = await Promise.all([api.get('/prestamos'), api.get('/herramientas')]);
      setPrestamos(p);
      setHerramientas(h.filter((x) => x.estado === 'DISPONIBLE'));
    } catch (err) {
      setError(err.message);
    }
  }

  async function devolver(id) {
    await api.patch(`/prestamos/${id}/devolver`);
    const [p, h] = await Promise.all([api.get('/prestamos'), api.get('/herramientas')]);
    setPrestamos(p);
    setHerramientas(h.filter((x) => x.estado === 'DISPONIBLE'));
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="page">
      <h1>Prestamos</h1>
      {error && <p className="error">{error}</p>}

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>Nuevo prestamo</h3>
        <select value={form.herramientaId} onChange={set('herramientaId')} required>
          <option value="">Seleccionar herramienta</option>
          {herramientas.map((h) => (
            <option key={h.id} value={h.id}>{h.nombre} ({h.tipo})</option>
          ))}
        </select>
        <select value={form.vecinoId} onChange={set('vecinoId')} required>
          <option value="">Seleccionar vecino</option>
          {vecinos.map((v) => (
            <option key={v.id} value={v.id}>{v.name} -- {v.email}</option>
          ))}
        </select>
        <input placeholder="Notas (opcional)" value={form.notas} onChange={set('notas')} />
        <button type="submit">Registrar prestamo</button>
      </form>

      <table className="data-table">
        <thead>
          <tr>
            <th>Herramienta</th><th>Vecino</th><th>Notas</th><th>Estado</th><th>Accion</th>
          </tr>
        </thead>
        <tbody>
          {prestamos.map((p) => (
            <tr key={p.id}>
              <td>{p.herramienta?.nombre ?? p.herramientaId}</td>
              <td>{p.vecino?.name ?? p.vecinoId}</td>
              <td>{p.notas ?? '-'}</td>
              <td>{p.devuelto ? 'Devuelto' : 'Activo'}</td>
              <td>
                {!p.devuelto && (
                  <button onClick={() => devolver(p.id)}>Marcar devuelto</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

## 11. VecinosPage

```jsx
// src/pages/VecinosPage.jsx
import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import '../styles/table.css';

export default function VecinosPage() {
  const api = useApi();
  const [vecinos, setVecinos] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/vecinos').then(setVecinos).catch((err) => setError(err.message));
  }, []);

  async function eliminar(id) {
    if (!confirm('Eliminar vecino?')) return;
    await api.del(`/vecinos/${id}`);
    setVecinos((prev) => prev.filter((v) => v.id !== id));
  }

  return (
    <div className="page">
      <h1>Vecinos</h1>
      {error && <p className="error">{error}</p>}
      <table className="data-table">
        <thead>
          <tr><th>Nombre</th><th>Email</th><th>Accion</th></tr>
        </thead>
        <tbody>
          {vecinos.map((v) => (
            <tr key={v.id}>
              <td>{v.name}</td>
              <td>{v.email}</td>
              <td><button className="btn-danger" onClick={() => eliminar(v.id)}>Eliminar</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

## 12. Navbar

```jsx
// src/components/Navbar.jsx
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  if (!token) return null;

  return (
    <nav className="navbar">
      <span className="navbar-brand">StockComunal</span>
      <div className="navbar-links">
        <Link to="/">Herramientas</Link>
        <Link to="/prestamos">Prestamos</Link>
        <Link to="/vecinos">Vecinos</Link>
        <button onClick={handleLogout}>Salir</button>
      </div>
    </nav>
  );
}
```

---

## 13. CSS

```css
/* src/index.css */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: system-ui, sans-serif; background: #f5f5f5; color: #111; }
.error { color: #c00; font-size: 0.875rem; margin: 0.25rem 0; }
.page { max-width: 960px; margin: 2rem auto; padding: 0 1rem; }
```

```css
/* src/styles/auth.css */
.auth-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; }
.auth-form { background: white; padding: 2rem; border-radius: 8px; width: 360px; display: flex; flex-direction: column; gap: 0.75rem; box-shadow: 0 2px 12px rgba(0,0,0,0.1); }
.auth-form h2 { margin-bottom: 0.5rem; }
.auth-form input { padding: 0.6rem 0.75rem; border: 1px solid #ddd; border-radius: 6px; font-size: 1rem; }
.auth-form button { padding: 0.65rem; background: #111; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 1rem; }
.auth-form a { text-align: center; color: #555; font-size: 0.875rem; }
```

```css
/* src/styles/herramientas.css */
.card-form { background: white; padding: 1.5rem; border-radius: 8px; display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.5rem; box-shadow: 0 1px 6px rgba(0,0,0,0.07); }
.card-form h3 { width: 100%; }
.card-form input, .card-form select { padding: 0.5rem 0.75rem; border: 1px solid #ddd; border-radius: 6px; font-size: 0.95rem; flex: 1; min-width: 160px; }
.card-form button { padding: 0.5rem 1rem; border: none; border-radius: 6px; cursor: pointer; background: #111; color: white; }
.badge { padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.8rem; font-weight: 600; }
.badge-disponible { background: #d4edda; color: #155724; }
.badge-en_prestamo { background: #fff3cd; color: #856404; }
.badge-en_mantenimiento { background: #cce5ff; color: #004085; }
.badge-daniada { background: #f8d7da; color: #721c24; }
```

```css
/* src/styles/table.css */
.data-table { width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 6px rgba(0,0,0,0.07); }
.data-table th { background: #111; color: white; padding: 0.75rem 1rem; text-align: left; font-size: 0.875rem; }
.data-table td { padding: 0.65rem 1rem; border-bottom: 1px solid #f0f0f0; }
.data-table tr:last-child td { border-bottom: none; }
.data-table button { padding: 0.3rem 0.75rem; border: none; border-radius: 4px; cursor: pointer; background: #111; color: white; margin-right: 0.25rem; font-size: 0.85rem; }
.btn-danger { background: #c00 !important; }
.navbar { display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1.5rem; background: #111; color: white; }
.navbar-brand { font-weight: 700; font-size: 1.1rem; }
.navbar-links { display: flex; gap: 1rem; align-items: center; }
.navbar-links a { color: #ccc; text-decoration: none; }
.navbar-links a:hover { color: white; }
.navbar-links button { background: none; border: 1px solid #555; color: #ccc; padding: 0.3rem 0.75rem; border-radius: 4px; cursor: pointer; }
```

---

## 14. Como funciona el token -- flujo completo

```
Usuario hace login
      |
      v
POST /auth/login -> { access_token: "eyJ..." }
      |
      v
login(access_token)  <-- funcion de AuthContext
      |
      +-- localStorage.setItem('token', access_token)
      +-- setToken(access_token)   <-- React re-renderiza
      |
      v
Navigate('/')  <-- ruta privada ya accessible

En cada request siguiente:
useApi() lee token del context
      |
      v
fetch('/herramientas', {
  headers: { Authorization: 'Bearer eyJ...' }
})
```

---

## 15. Escenarios de error comunes

| Problema | Causa | Solucion |
|----------|-------|----------|
| `401 Unauthorized` | Token vencido o no adjuntado | Llamar `logout()` y redirigir a `/login` |
| `403 Forbidden` | Token valido pero sin permiso | Verificar guard en la API |
| CORS error | API no acepta el origen | Ya esta resuelto: la API tiene `origin: '*'` |
| Token persistido invalido | Token viejo en localStorage | `logout()` limpia el storage |

Para manejar 401 automaticamente, agrega esto en `useApi.js`:

```js
if (res.status === 401) {
  logout();           // necesitas pasar logout al hook
  window.location.href = '/login';
}
```

O mejor, expon `logout` desde el contexto y llamalo en el catch del request.

---

## 16. Correr todo junto

```bash
# Terminal 1 -- API
cd web-dev/projects/stockcomunal-api
npm run start:dev

# Terminal 2 -- Frontend
cd stockcomunal-frontend
npm run dev
```

API en `http://localhost:3000`  
Frontend en `http://localhost:5173`

---

## Resumen del patron

```
AuthContext (la cajita)
   token --------> useApi() adjunta en cada fetch
   login()  <----- LoginPage lo llama con el JWT
   logout() <----- Navbar lo llama al salir

PrivateRoute
   lee token del context
   si no hay token -> redirige a /login
   si hay token -> renderiza el hijo
```

La cajita es el unico lugar donde vive el token. Ningun componente lo maneja directamente -- todos lo piden al context.

---

## 17. Flujo de aprobacion -- cambios en el frontend

### Cambios en AuthContext -- exponer el rol del usuario

El flujo de aprobacion necesita saber si el usuario es ADMIN para mostrar los botones correctos.  
Decodifica el JWT en el login para extraer el rol sin hacer un request extra:

```jsx
// src/context/AuthContext.jsx
import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

function parseRole(jwt) {
  if (!jwt) return null;
  try {
    return JSON.parse(atob(jwt.split('.')[1])).role ?? null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const stored = localStorage.getItem('token');
  const [token, setToken] = useState(() => stored);
  const [role, setRole] = useState(() => parseRole(stored));

  function login(jwt) {
    localStorage.setItem('token', jwt);
    setToken(jwt);
    setRole(parseRole(jwt));
  }

  function logout() {
    localStorage.removeItem('token');
    setToken(null);
    setRole(null);
  }

  return (
    <AuthContext.Provider value={{ token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
```

Uso en cualquier componente: `const { role } = useAuth();` — si `role === 'ADMIN'` muestra los botones de aprobar/rechazar.

---

### Hook usePolling -- reutilizable para listas que se auto-refrescan

Centraliza la logica de polling en un solo hook:

```js
// src/hooks/usePolling.js
import { useEffect, useRef } from 'react';

export function usePolling(callback, intervalMs = 9000) {
  const savedCallback = useRef(callback);
  useEffect(() => { savedCallback.current = callback; });

  useEffect(() => {
    const id = setInterval(() => savedCallback.current(), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
}
```

Uso: llama `usePolling(load, 9000)` despues de definir `load`. Se limpia solo al desmontar.

---

### HerramientasPage actualizado -- badge de fecha estimada + polling

Cambios respecto a la version anterior:
- `findAll` del backend ahora incluye `prestamos` (array con el prestamo activo si existe)
- Se muestra "En prestamo · disponible ~DD MMM" cuando hay prestamo activo
- Polling cada 9s para reflejar devoluciones sin recargar

```jsx
// src/pages/HerramientasPage.jsx
import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { usePolling } from '../hooks/usePolling';
import '../styles/herramientas.css';

const ESTADOS = ['DISPONIBLE', 'EN_PRESTAMO', 'EN_MANTENIMIENTO', 'DANIADA'];
const emptyForm = { nombre: '', tipo: '', estado: 'DISPONIBLE', descripcion: '' };

function formatFecha(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
}

export default function HerramientasPage() {
  const api = useApi();
  const [herramientas, setHerramientas] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    try {
      const data = await api.get('/herramientas');
      setHerramientas(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, []);
  usePolling(load, 9000);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      if (editId) {
        await api.patch(`/herramientas/${editId}`, form);
        setEditId(null);
      } else {
        await api.post('/herramientas', form);
      }
      setForm(emptyForm);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Eliminar herramienta?')) return;
    await api.del(`/herramientas/${id}`);
    load();
  }

  function startEdit(h) {
    setEditId(h.id);
    setForm({ nombre: h.nombre, tipo: h.tipo, estado: h.estado, descripcion: h.descripcion ?? '' });
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="page">
      <h1>Herramientas</h1>
      {error && <p className="error">{error}</p>}

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>{editId ? 'Editar' : 'Nueva herramienta'}</h3>
        <input placeholder="Nombre" value={form.nombre} onChange={set('nombre')} required />
        <input placeholder="Tipo" value={form.tipo} onChange={set('tipo')} required />
        <select value={form.estado} onChange={set('estado')}>
          {ESTADOS.map((e) => <option key={e}>{e}</option>)}
        </select>
        <input placeholder="Descripcion (opcional)" value={form.descripcion} onChange={set('descripcion')} />
        <button type="submit">{editId ? 'Guardar cambios' : 'Agregar'}</button>
        {editId && <button type="button" onClick={() => { setEditId(null); setForm(emptyForm); }}>Cancelar</button>}
      </form>

      <table className="data-table">
        <thead>
          <tr>
            <th>Nombre</th><th>Tipo</th><th>Estado</th><th>Descripcion</th><th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {herramientas.map((h) => {
            const activo = h.prestamos?.[0];
            return (
              <tr key={h.id}>
                <td>{h.nombre}</td>
                <td>{h.tipo}</td>
                <td>
                  <span className={`badge badge-${h.estado.toLowerCase()}`}>{h.estado}</span>
                  {activo?.fechaDevolucionEstimada && (
                    <span className="badge-fecha"> · disponible ~{formatFecha(activo.fechaDevolucionEstimada)}</span>
                  )}
                </td>
                <td>{h.descripcion ?? '-'}</td>
                <td>
                  <button onClick={() => startEdit(h)}>Editar</button>
                  <button className="btn-danger" onClick={() => handleDelete(h.id)}>Eliminar</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
```

Agrega al CSS de herramientas:

```css
.badge-fecha { font-size: 0.75rem; color: #856404; margin-left: 4px; }
```

---

### PrestamoPage actualizado -- estados, aprobar/rechazar, fecha estimada, polling

Cambios respecto a la version anterior:
- Muestra columna `Estado` con badge por color (PENDIENTE, APROBADO, RECHAZADO, DEVUELTO)
- Admin ve botones Aprobar / Rechazar en solicitudes PENDIENTE
- Formulario incluye campo fecha estimada de devolucion
- Polling cada 9s para que todos los usuarios vean cambios de estado en tiempo casi-real

```jsx
// src/pages/PrestamoPage.jsx
import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { usePolling } from '../hooks/usePolling';
import { useAuth } from '../context/AuthContext';
import '../styles/table.css';

const ESTADO_LABEL = {
  PENDIENTE: 'Pendiente',
  APROBADO: 'Activo',
  RECHAZADO: 'Rechazado',
  DEVUELTO: 'Devuelto',
};

function EstadoBadge({ estado }) {
  const cls = {
    PENDIENTE: 'badge-pendiente',
    APROBADO: 'badge-aprobado',
    RECHAZADO: 'badge-rechazado',
    DEVUELTO: 'badge-devuelto',
  }[estado] ?? '';
  return <span className={`badge ${cls}`}>{ESTADO_LABEL[estado] ?? estado}</span>;
}

export default function PrestamoPage() {
  const api = useApi();
  const { role } = useAuth();
  const [prestamos, setPrestamos] = useState([]);
  const [herramientas, setHerramientas] = useState([]);
  const [vecinos, setVecinos] = useState([]);
  const [form, setForm] = useState({ herramientaId: '', vecinoId: '', notas: '', fechaDevolucionEstimada: '' });
  const [error, setError] = useState('');

  async function loadPrestamos() {
    try {
      const data = await api.get('/prestamos');
      setPrestamos(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    Promise.all([api.get('/herramientas'), api.get('/vecinos')])
      .then(([h, v]) => {
        setHerramientas(h);
        setVecinos(v);
      })
      .catch((err) => setError(err.message));
    loadPrestamos();
  }, []);

  usePolling(loadPrestamos, 9000);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/prestamos', {
        herramientaId: form.herramientaId,
        vecinoId: form.vecinoId,
        notas: form.notas || undefined,
        fechaDevolucionEstimada: form.fechaDevolucionEstimada || undefined,
      });
      setForm({ herramientaId: '', vecinoId: '', notas: '', fechaDevolucionEstimada: '' });
      loadPrestamos();
    } catch (err) {
      setError(err.message);
    }
  }

  async function aprobar(id) {
    try {
      await api.patch(`/prestamos/${id}/aprobar`);
      loadPrestamos();
    } catch (err) {
      setError(err.message);
    }
  }

  async function rechazar(id) {
    try {
      await api.patch(`/prestamos/${id}/rechazar`);
      loadPrestamos();
    } catch (err) {
      setError(err.message);
    }
  }

  async function devolver(id) {
    try {
      await api.patch(`/prestamos/${id}/devolver`);
      loadPrestamos();
    } catch (err) {
      setError(err.message);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="page">
      <h1>Prestamos</h1>
      {error && <p className="error">{error}</p>}

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>Solicitar prestamo</h3>
        <select value={form.herramientaId} onChange={set('herramientaId')} required>
          <option value="">Seleccionar herramienta</option>
          {herramientas.map((h) => (
            <option key={h.id} value={h.id}>{h.nombre} ({h.tipo}) — {h.estado}</option>
          ))}
        </select>
        <select value={form.vecinoId} onChange={set('vecinoId')} required>
          <option value="">Seleccionar vecino</option>
          {vecinos.map((v) => (
            <option key={v.id} value={v.id}>{v.name} -- {v.email}</option>
          ))}
        </select>
        <input
          type="date"
          title="Fecha estimada de devolucion"
          value={form.fechaDevolucionEstimada}
          onChange={set('fechaDevolucionEstimada')}
        />
        <input placeholder="Notas (opcional)" value={form.notas} onChange={set('notas')} />
        <button type="submit">Solicitar</button>
      </form>

      <table className="data-table">
        <thead>
          <tr>
            <th>Herramienta</th><th>Vecino</th><th>Estado</th><th>Dev. estimada</th><th>Notas</th><th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {prestamos.map((p) => (
            <tr key={p.id}>
              <td>{p.herramienta?.nombre ?? p.herramientaId}</td>
              <td>{p.vecino?.name ?? p.vecinoId}</td>
              <td><EstadoBadge estado={p.estado} /></td>
              <td>
                {p.fechaDevolucionEstimada
                  ? new Date(p.fechaDevolucionEstimada).toLocaleDateString('es-CO')
                  : '-'}
              </td>
              <td>{p.notas ?? '-'}</td>
              <td>
                {role === 'ADMIN' && p.estado === 'PENDIENTE' && (
                  <>
                    <button onClick={() => aprobar(p.id)}>Aprobar</button>
                    <button className="btn-danger" onClick={() => rechazar(p.id)}>Rechazar</button>
                  </>
                )}
                {p.estado === 'APROBADO' && (
                  <button onClick={() => devolver(p.id)}>Devolver</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

Agrega al CSS de table.css:

```css
.badge-pendiente  { background: #fff3cd; color: #856404; padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.8rem; font-weight: 600; }
.badge-aprobado   { background: #d4edda; color: #155724; padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.8rem; font-weight: 600; }
.badge-rechazado  { background: #f8d7da; color: #721c24; padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.8rem; font-weight: 600; }
.badge-devuelto   { background: #e2e3e5; color: #383d41; padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.8rem; font-weight: 600; }
```

---

### Resumen de cambios (Flujo de aprobacion)

| Archivo | Cambio |
|---------|--------|
| `AuthContext.jsx` | Agrega `role` decodificado del JWT |
| `hooks/usePolling.js` | Hook nuevo — polling reutilizable |
| `HerramientasPage.jsx` | Badge "disponible ~DD MMM" desde prestamo activo + polling 9s |
| `PrestamoPage.jsx` | Columna estado + botones admin + campo fecha estimada + polling 9s |
| `styles/table.css` | Badges de color por estado |
| `styles/herramientas.css` | `.badge-fecha` |

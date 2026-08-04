import express  from 'express';
import bcrypt   from 'bcryptjs';
import jwt      from 'jsonwebtoken';
import { Low }  from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path     from 'path';
import cors     from 'cors';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app  = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'netflix-clone-secret-2025';

const file    = path.join(__dirname, 'users.json');
const adapter = new JSONFile(file);
const db      = new Low(adapter, { users: [] });
await db.read();
db.data ||= { users: [] };

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../')));

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function validatePassword(password) {
  return password.length >= 6 && /\d/.test(password);
}

// ── POST /api/register ──
app.post('/api/register', async (req, res) => {
  const { name, email, password, plan } = req.body;
  if (!name || name.trim().length < 2)
    return res.status(400).json({ error: 'El nombre debe tener al menos 2 caracteres.' });
  if (!validateEmail(email))
    return res.status(400).json({ error: 'El correo electrónico no es válido.' });
  if (!validatePassword(password))
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres y un número.' });

  await db.read();
  const exists = db.data.users.find(u => u.email === email.toLowerCase());
  if (exists)
    return res.status(409).json({ error: 'Ya existe una cuenta con ese correo electrónico.' });

  const hashedPassword = await bcrypt.hash(password, 10);

  // Calcular fecha de vencimiento (1 mes desde ahora)/2 min 
  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setMinutes(expiresAt.getMinutes() + 2);

  const newUser = {
    id: Date.now(),
    name: name.trim(),
    email: email.toLowerCase(),
    password: hashedPassword,
    plan: plan || 'Estándar',
    subscriptionStart: now.toISOString(),
    subscriptionExpires: expiresAt.toISOString(),
    created_at: now.toISOString()
  };

  db.data.users.push(newUser);
  await db.write();

  const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({
    message: '¡Cuenta creada exitosamente!',
    token,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      plan: newUser.plan,
      subscriptionExpires: newUser.subscriptionExpires
    }
  });
});

// ── POST /api/login ──
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Correo y contraseña son requeridos.' });

  await db.read();
  const user = db.data.users.find(u => u.email === email.toLowerCase());
  if (!user)
    return res.status(401).json({ error: 'El correo electrónico o la contraseña son incorrectos.' });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid)
    return res.status(401).json({ error: 'El correo electrónico o la contraseña son incorrectos.' });

  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({
    message: 'Sesión iniciada correctamente.',
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      plan: user.plan,
      subscriptionExpires: user.subscriptionExpires
    }
  });
});

// ── POST /api/renew ── Renovar suscripción
app.post('/api/renew', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer '))
    return res.status(401).json({ error: 'No autenticado.' });

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    await db.read();
    const user = db.data.users.find(u => u.id === decoded.id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado.' });

    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setMinutes(expiresAt.getMinutes() + 2);


    user.subscriptionExpires = expiresAt.toISOString();
    user.plan = req.body.plan || user.plan;
    await db.write();

    res.json({
      message: '¡Suscripción renovada!',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        subscriptionExpires: user.subscriptionExpires
      }
    });
  } catch (e) {
    res.status(401).json({ error: 'Token inválido o expirado.' });
  }
});

// ── GET /api/me ──
app.get('/api/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer '))
    return res.status(401).json({ error: 'No autenticado.' });

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    await db.read();
    const user = db.data.users.find(u => u.id === decoded.id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado.' });
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        subscriptionExpires: user.subscriptionExpires
      }
    });
  } catch (e) {
    res.status(401).json({ error: 'Token inválido o expirado.' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📦 Base de datos: ${file}`);
});
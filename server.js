/* ============================================================
   ESTUDOTECA SaaS ELITE - SERVIDOR CENTRAL (v9.0 AI)
   ============================================================ */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const app = express();

// --- 1. CONFIGURAÇÕES ---
app.use(express.json());
app.use(cors());
app.use(express.static(__dirname));

// --- 2. CONFIGURAÇÃO DA IA (GEMINI) ---
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-pro" });

// --- 3. CONEXÃO MONGODB ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ SaaS Database: Conectado com sucesso (2026 Ready)"))
    .catch(err => console.error("❌ Erro de conexão MongoDB:", err));

// --- 4. MODELOS DE DADOS ---
const User = mongoose.model('User', new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
}));

const Event = mongoose.model('Event', new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    title: String,
    date: String
}));

// --- 5. MIDDLEWARE DE SEGURANÇA ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: "Acesso negado." });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: "Sessão expirada." });
        req.user = user;
        next();
    });
};

// --- 6. ROTAS DE INTELIGÊNCIA ARTIFICIAL ---

app.post('/api/ai/chat', authenticateToken, async (req, res) => {
    try {
        const { prompt } = req.body;
        
        // Contexto para a IA se comportar como tutor da EstudoTeca
        const systemContext = "Você é o assistente de IA da EstudoTeca, uma plataforma de elite para vestibulandos em 2026. Ajude o aluno de forma clara, motivadora e técnica. ";
        
        const result = await model.generateContent(systemContext + prompt);
        const response = await result.response;
        const text = response.text();
        
        res.json({ response: text });
    } catch (err) {
        console.error("Erro na IA:", err);
        res.status(500).json({ error: "A IA está descansando agora. Tente em breve." });
    }
});

// --- 7. ROTAS DE AUTENTICAÇÃO ---

app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const hash = await bcrypt.hash(password, 10);
        const newUser = new User({ name, email, password: hash });
        await newUser.save();
        res.status(201).json({ message: "Usuário criado!" });
    } catch (err) { res.status(500).json({ error: "Erro no cadastro." }); }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(400).json({ error: "E-mail ou senha incorretos." });
        }
        const token = jwt.sign({ id: user._id, name: user.name }, process.env.JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
    } catch (err) { res.status(500).json({ error: "Erro no login." }); }
});

// --- 8. ROTAS DE AGENDA ---

app.get('/api/events', authenticateToken, async (req, res) => {
    const events = await Event.find({ userId: req.user.id });
    res.json(events);
});

app.post('/api/events', authenticateToken, async (req, res) => {
    const newEvent = new Event({ userId: req.user.id, title: req.body.title, date: req.body.date });
    await newEvent.save();
    res.status(201).json(newEvent);
});

app.delete('/api/events/:id', authenticateToken, async (req, res) => {
    await Event.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    res.json({ message: "Removido!" });
});

// --- 9. ROTA PRINCIPAL ---
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'login.html')));

// --- 10. INICIALIZAÇÃO ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 EstudoTeca Elite v9.0 rodando em: http://localhost:${PORT}`);
});
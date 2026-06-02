/* ============================================================
   js/dashboard.js - Inteligência SaaS Elite EstudoTeca (v9.0 AI)
   ============================================================ */

const App = {
    currentDate: new Date(), // Controle do Calendário
    events: [],              // Cache de eventos
    
    // --- DATABASE LOCAL (Configurações Iniciais) ---
    subjects: [
        { id: 'mat', name: 'Matemática', cat: 'Exatas', icon: 'fa-calculator', progress: 70 },
        { id: 'por', name: 'Português', cat: 'Linguagens', icon: 'fa-language', progress: 55 },
        { id: 'fis', name: 'Física', cat: 'Exatas', icon: 'fa-atom', progress: 40 },
        { id: 'his', name: 'História', cat: 'Humanas', icon: 'fa-scroll', progress: 90 },
        { id: 'bio', name: 'Biologia', cat: 'Biológicas', icon: 'fa-dna', progress: 60 }
    ],

    atividades: [
        { id: 1, title: 'Simulado ENEM 2026 - Fase 1', deadline: 'Hoje', done: false },
        { id: 2, title: 'Prática de Redação IA', deadline: 'Amanhã', done: false },
        { id: 3, title: 'Revisão Química Orgânica', deadline: '24/05/2026', done: true }
    ],

    simuladoData: [
        {
            pergunta: "Qual o principal bioma brasileiro afetado por queimadas recorrentes e possui solo ácido?",
            opcoes: ["Caatinga", "Cerrado", "Mata Atlântica", "Pampa"],
            correta: 1
        },
        {
            pergunta: "Em qual período literário brasileiro se encaixa a obra 'Dom Casmurro' de Machado de Assis?",
            opcoes: ["Realismo", "Romantismo", "Barroco", "Modernismo"],
            correta: 0
        }
    ],

    // --- 1. INICIALIZAÇÃO ---
    async init() {
        console.log("🚀 EstudoTeca Elite v9.0 (AI Engine) - Online");
        
        // Bloqueio de Segurança
        if (!localStorage.getItem('token')) {
            window.location.href = 'login.html';
            return;
        }

        this.showLoader();
        this.loadUserData();
        this.renderSubjects();
        this.renderAtividades();
        this.initRedacaoLogic();
        
        // Define a aba inicial
        const lastTab = localStorage.getItem('lastTab') || 'inicio';
        this.showTab(lastTab);
        
        await this.fetchEvents();
        this.hideLoader();

        // Notificação de Boas-vindas
        setTimeout(() => {
            this.addNotification("Assistente IA 2026 pronto para uso. Como posso te ajudar?");
        }, 1500);
    },

    // --- 2. GERENCIAMENTO DE ABAS E NAVEGAÇÃO ---
    showTab(id) {
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

        const target = document.getElementById(`tab-${id}`);
        if (target) target.classList.add('active');

        const link = document.querySelector(`.nav-link[onclick*="'${id}'"]`);
        if (link) link.classList.add('active');

        localStorage.setItem('lastTab', id);
        if (id === 'agenda') this.renderCalendar();
    },

    showSubTab(id) {
        document.querySelectorAll('.sub-content-pane').forEach(c => c.classList.add('hidden'));
        document.querySelectorAll('.sub-link').forEach(l => l.classList.remove('active'));

        document.getElementById(`sub-${id}`).classList.remove('hidden');
        event.currentTarget.classList.add('active');

        if (id === 'simulados') this.loadQuizQuestion(0);
    },

    // --- 3. LÓGICA DE INTELIGÊNCIA ARTIFICIAL (GEMINI) ---
    openAiChat() { document.getElementById('aiChatModal').classList.add('active'); },
    closeAiChat() { document.getElementById('aiChatModal').classList.remove('active'); },

    async handleAiChatSubmit() {
        const input = document.getElementById('ai-user-input');
        const content = document.getElementById('ai-chat-content');
        const prompt = input.value.trim();

        if (!prompt) return;

        // Adiciona mensagem do usuário na tela
        content.innerHTML += `<div class="ai-msg user">${prompt}</div>`;
        input.value = '';
        content.scrollTop = content.scrollHeight;

        try {
            // Chamada real para a API do Gemini via nosso service
            const response = await apiService.askAI(prompt);
            content.innerHTML += `<div class="ai-msg bot">${response}</div>`;
        } catch (error) {
            content.innerHTML += `<div class="ai-msg bot error">Desculpe, tive um problema na conexão.</div>`;
        }
        content.scrollTop = content.scrollHeight;
    },

    async handleAiEssayAnalysis() {
        const essay = document.getElementById('essay-editor').value;
        if (essay.length < 100) return notify("Escreva pelo menos um parágrafo para análise.", "error");

        notify("A IA está analisando sua redação... aguarde.", "info");
        
        try {
            const prompt = `Analise esta redação seguindo as 5 competências do ENEM 2026. Dê uma nota de 0 a 1000 e aponte melhorias: ${essay}`;
            const analysis = await apiService.askAI(prompt);
            
            // Abre o chat para mostrar a análise
            this.openAiChat();
            const content = document.getElementById('ai-chat-content');
            content.innerHTML += `<div class="ai-msg bot"><strong>Análise da sua Redação:</strong><br>${analysis}</div>`;
            content.scrollTop = content.scrollHeight;
        } catch (error) {
            notify("Erro na análise da IA.", "error");
        }
    },

    // --- 4. CALENDÁRIO ELITE 2026 ---
    renderCalendar() {
        const grid = document.getElementById('calendar-grid');
        const label = document.getElementById('calendar-month-year');
        if (!grid) return;

        grid.innerHTML = '';
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        label.innerText = `${monthNames[month]} ${year}`;

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const todayStr = new Date().toISOString().split('T')[0];

        for (let i = 0; i < firstDay; i++) grid.innerHTML += `<div class="day-cell-elite empty"></div>`;

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === todayStr ? 'today' : '';
            grid.innerHTML += `<div class="day-cell-elite ${isToday}">${day}</div>`;
        }
    },

    changeMonth(step) {
        this.currentDate.setMonth(this.currentDate.getMonth() + step);
        this.renderCalendar();
    },

    // --- 5. RENDERIZAÇÃO DE CONTEÚDO ---
    renderSubjects() {
        const grid = document.getElementById('disciplinas-grid');
        if (!grid) return;
        grid.innerHTML = this.subjects.map(s => `
            <div class="subject-card-premium card">
                <div class="subject-card-header">
                    <div class="stat-icon blue"><i class="fa-solid ${s.icon}"></i></div>
                    <div class="subject-title-group"><h3>${s.name}</h3><span>${s.cat}</span></div>
                </div>
                <div class="card-progress-box">
                    <div class="progress-info"><span>Status</span><span>${s.progress}%</span></div>
                    <div class="card-progress-container"><div class="progress-bar-fill" style="width:${s.progress}%"></div></div>
                </div>
                <button class="btn-card-action primary">Aulas 2026</button>
            </div>
        `).join('');
    },

    renderAtividades() {
        const list = document.getElementById('atividades-list');
        if (!list) return;
        list.innerHTML = this.atividades.map(a => `
            <div class="atividade-item-elite card ${a.done ? 'done' : ''}">
                <div class="task-check" onclick="App.toggleTask(${a.id})"><i class="fa-solid ${a.done ? 'fa-circle-check' : 'fa-circle'}"></i></div>
                <div class="atividade-content"><p>${a.title}</p><small>Prazo: ${a.deadline}</small></div>
            </div>
        `).join('');
    },

    // --- 6. SIMULADOS (QUIZ) ---
    loadQuizQuestion(index) {
        const box = document.getElementById('quiz-box');
        const data = this.simuladoData[index];
        if (!box || !data) return;

        box.innerHTML = `
            <span class="badge-quiz">Simulado Elite - Questão ${index + 1}</span>
            <h3 id="quiz-question" style="margin: 20px 0">${data.pergunta}</h3>
            <div class="quiz-options">
                ${data.opcoes.map((opt, i) => `
                    <button class="opt-btn" onclick="App.checkAnswer(${index}, ${i})">
                        <span class="letter">${String.fromCharCode(65 + i)}</span>
                        <span class="text">${opt}</span>
                    </button>
                `).join('')}
            </div>
        `;
    },

    checkAnswer(qIndex, selected) {
        const data = this.simuladoData[qIndex];
        const buttons = document.querySelectorAll('.opt-btn');
        buttons.forEach(b => b.disabled = true);

        if (selected === data.correta) {
            buttons[selected].classList.add('correct');
            notify("Correto!", "success");
        } else {
            buttons[selected].classList.add('wrong');
            buttons[data.correta].classList.add('correct');
            notify("Incorreto.", "error");
        }

        setTimeout(() => {
            if (qIndex + 1 < this.simuladoData.length) this.loadQuizQuestion(qIndex + 1);
            else notify("Simulado Finalizado!", "success");
        }, 2500);
    },

    // --- 7. UTILS E DADOS ---
    loadUserData() {
        const name = localStorage.getItem('user_name') || 'Estudante';
        document.getElementById('sidebar-user-name').innerText = name;
        document.getElementById('header-user-name').innerText = name.split(' ')[0];
        document.getElementById('sidebar-avatar-img').src = `https://ui-avatars.com/api/?name=${name}&background=ffb703&color=011627&bold=true`;
        document.querySelectorAll('.user-avatar-sm').forEach(img => img.src = `https://ui-avatars.com/api/?name=${name}&background=ffb703&color=011627&bold=true`);
    },

    initRedacaoLogic() {
        const ed = document.getElementById('essay-editor');
        if (ed) ed.addEventListener('input', (e) => document.getElementById('char-count').innerText = `${e.target.value.length} caracteres`);
    },

    toggleAccordion(id) { document.getElementById(id).classList.toggle('active'); },
    toggleNotifDropdown() { document.getElementById('notifDropdown').classList.toggle('active'); },
    
    addNotification(msg) {
        const list = document.getElementById('notif-list');
        const empty = list.querySelector('.empty-notif');
        if (empty) empty.remove();
        list.innerHTML = `<div class="notif-item"><p>${msg}</p></div>` + list.innerHTML;
        document.getElementById('notif-dot').classList.remove('hidden');
    },

    clearNotifs() { document.getElementById('notif-list').innerHTML = '<p class="empty-notif">Tudo limpo.</p>'; document.getElementById('notif-dot').classList.add('hidden'); },
    async fetchEvents() { try { this.events = await apiService.getEvents(); } catch(e){} },
    showLoader() { document.getElementById('app-loader').classList.remove('hidden'); },
    hideLoader() { document.getElementById('app-loader').classList.add('hidden'); },
    openProfileModal() { notify("Ajustes de Perfil 2026", "info"); },
    viewImage(s) { const m = document.getElementById('imageModal'); document.getElementById('modal-img-display').src = s; m.classList.add('active'); },
    closeImageModal() { document.getElementById('imageModal').classList.remove('active'); }
};

document.addEventListener('DOMContentLoaded', () => App.init());
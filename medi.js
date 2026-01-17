/* 
  MediBot - Main Logic 
  Handles Chat, Navigation, Video Calls, and ID Generation
*/

// --- State Management ---
const state = {
    chatHistory: [],
    currentSymptom: null,
    awaitingAge: false,
    userAge: null,
    uniqueID: null,
    consultationActive: false,
    selectedDoctor: null,
    selectedPaymentMethod: null,
    apiKey: localStorage.getItem('gemini_api_key') || null,
    healthRecords: {} // Mock DB: ID -> { name, diagnosis, medicines }
};

// --- Mock Data ---
const MEDICINES = {
    headache: {
        adult: "Ibuprofen 400mg or Paracetamol 500mg. Rest in a dark room.",
        child: "Pediatric Paracetamol syrup. Please consult a pediatrician if persistence."
    },
    fever: {
        adult: "Paracetamol 650mg every 6 hours. Stay hydrated.",
        child: "Paracetamol drops (dosage per weight). Cold sponge if fever > 102F."
    },
    cold: {
        adult: "Cetirizine 10mg at night + Steam inhalation.",
        child: "Saline nasal drops + Honey and warm water."
    },
    stomach: {
        adult: "Antacid gel + Probiotics. Avoid spicy food.",
        child: "Oral Rehydration Solution (ORS). Consult if vomiting persists."
    }
};

const DOCTORS = [
    { id: 1, name: "Dr. Sarah Smith", spec: "General Physician", avatar: "https://randomuser.me/api/portraits/women/44.jpg" },
    { id: 2, name: "Dr. James Wilson", spec: "Pediatrician", avatar: "https://randomuser.me/api/portraits/men/32.jpg" },
    { id: 3, name: "Dr. Emily Chen", spec: "Dermatologist", avatar: "https://randomuser.me/api/portraits/women/68.jpg" },
    { id: 4, name: "Dr. Michael Brown", spec: "Cardiologist", avatar: "https://randomuser.me/api/portraits/men/85.jpg" }
];

// --- DOM Elements ---
const views = {
    chat: document.getElementById('view-chat'),
    consult: document.getElementById('view-consult'),
    idCard: document.getElementById('view-id-card'),
    chemist: document.getElementById('view-chemist')
};

const navBtns = document.querySelectorAll('.nav-btn');
const chatMessages = document.getElementById('chat-messages');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const uploadBtn = document.getElementById('upload-btn');
const fileInput = document.getElementById('file-input');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initChat();
    initConsultation();
    initChemistVerifier();
    initSettings();
});

// --- Navigation ---
function initNavigation() {
    navBtns.forEach(btn => {
        if (btn.id === 'btn-settings') return; // Handled separately

        btn.addEventListener('click', () => {
            // Update active button
            navBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Switch view
            const target = btn.dataset.view;
            Object.values(views).forEach(v => {
                if (v) {
                    v.classList.add('hidden');
                    v.classList.remove('active');
                }
            });

            if (views[target]) {
                views[target].classList.remove('hidden');
                // Small delay to trigger CSS transition
                setTimeout(() => views[target].classList.add('active'), 50);
            }
        });
    });
}

// --- Settings Logic ---
function initSettings() {
    const settingsBtn = document.getElementById('btn-settings');
    const saveBtn = document.getElementById('save-settings-btn');
    const keyInput = document.getElementById('api-key-input');

    settingsBtn.addEventListener('click', () => {
        document.getElementById('modal-settings').classList.remove('hidden');
        keyInput.value = state.apiKey || '';
    });

    saveBtn.addEventListener('click', () => {
        const key = keyInput.value.trim();
        if (key) {
            state.apiKey = key;
            localStorage.setItem('gemini_api_key', key);
            addMessage("API Key saved! usage of advanced AI is now enabled.", 'bot');
            closeModal('modal-settings');
        } else {
            alert("Please enter a valid API Key.");
        }
    });

    // Handle Payment Method Selection
    window.selectPaymentMethod = function (el) {
        document.querySelectorAll('.p-method').forEach(m => m.classList.remove('selected'));
        el.classList.add('selected');
        state.selectedPaymentMethod = el.dataset.method;
    }
}

// --- Chat Logic ---
function initChat() {
    if (sendBtn) {
        sendBtn.addEventListener('click', handleUserMessage);
    }
    if (userInput) {
        userInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleUserMessage();
        });
    }

    // File Upload Mock
    if (uploadBtn && fileInput) {
        uploadBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                const fileName = e.target.files[0].name;
                addMessage(`Uploaded: ${fileName}`, 'user');
                setTimeout(() => {
                    addMessage("I've received your document. Scanning for prescription details...", 'bot');
                    setTimeout(() => {
                        addMessage("Analysis Complete: I see a prescription for antibiotic 'Amoxicillin'. Please verify your age so I can check the dosage safety.", 'bot');
                        state.awaitingAge = true;
                        state.currentSymptom = 'prescription_check';
                    }, 2000);
                }, 800);
            }
        });
    }
}

function handleUserMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    addMessage(text, 'user');
    userInput.value = '';

    // Simulate thinking delay
    setTimeout(() => {
        processBotResponse(text);
    }, 600);
}

function addMessage(text, sender) {
    if (!chatMessages) return;
    const div = document.createElement('div');
    div.className = `message ${sender}-message`;
    div.innerHTML = `
        <div class="message-content">${text}</div>
        <div class="message-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
    `;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function processBotResponse(input) {
    const lowerInput = input.toLowerCase();

    // 1. Check if awaiting age (Priority over AI)
    if (state.awaitingAge) {
        const age = parseInt(lowerInput.match(/\d+/));
        if (age) {
            state.userAge = age;
            state.awaitingAge = false;
            provideMedicalAdvice(state.currentSymptom, age);
        } else {
            addMessage("Could you please specify your age in numbers?", 'bot');
        }
        return;
    }

    // 2. Use API if available
    if (state.apiKey) {
        await callGeminiAPI(input);
        return;
    }

    // 3. Fallback Keyword Matching
    if (lowerInput.includes('headache') || lowerInput.includes('migraine')) {
        state.currentSymptom = 'headache';
        requestAge("I understand you have a headache. May I know your age to suggest the best dosage?");
    } else if (lowerInput.includes('fever') || lowerInput.includes('temperature')) {
        state.currentSymptom = 'fever';
        requestAge("I can help with fever remedies. How old is the patient?");
    } else if (lowerInput.includes('cold') || lowerInput.includes('cough') || lowerInput.includes('flu')) {
        state.currentSymptom = 'cold';
        requestAge("For cold and cough advice, please tell me your age.");
    } else if (lowerInput.includes('stomach') || lowerInput.includes('pain') || lowerInput.includes('vomit')) {
        state.currentSymptom = 'stomach';
        requestAge("Stomach issues can be sensitive. What is your age?");
    } else if (lowerInput.includes('doctor') || lowerInput.includes('consult')) {
        addMessage("I can connect you with a specialist right away. Please click on the 'Consult Doctor' tab on the left.", 'bot');
        const consultBtn = document.getElementById('btn-consult-nav');
        if (consultBtn) {
            consultBtn.style.boxShadow = "0 0 15px var(--accent-color)";
            setTimeout(() => consultBtn.style.boxShadow = "none", 2000);
        }
    } else {
        addMessage("I'm not sure I understand. Please add your API Key in settings for smarter responses, or ask about headaches, fever, cold, or stomach pain.", 'bot');
    }
}

async function callGeminiAPI(prompt) {
    // Show typing indicator in message? (Optional, implemented as simple delay for now)

    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${state.apiKey}`;

    const requestBody = {
        contents: [{
            parts: [{
                text: `You are MediBot, a helpful and empathetic AI medical assistant. 
                       Keep responses concise (under 50 words) unless detailed explanation is needed. 
                       If the user asks for a doctor consultation, tell them to use the 'Consult Doctor' sidebar option.
                       User: ${prompt}`
            }]
        }]
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();

        if (data.error) {
            throw new Error(data.error.message);
        }

        const reply = data.candidates[0].content.parts[0].text;
        addMessage(reply, 'bot');

    } catch (error) {
        console.error("API Error:", error);
        addMessage("I'm having trouble connecting to my brain right now. Please check your API Key or try again later. (Error: " + error.message + ")", 'bot');
    }
}

function requestAge(msg) {
    addMessage(msg, 'bot');
    state.awaitingAge = true;
}

function provideMedicalAdvice(symptom, age) {
    const isChild = age < 12;
    const category = isChild ? 'child' : 'adult';
    let advice = "";

    if (symptom === 'prescription_check') {
        advice = isChild
            ? "For a child, Amoxicillin dosage should be strictly as per weight. Please consult a pediatrician."
            : "The standard adult dosage is 500mg every 8 hours. Ensure you complete the full course.";
    } else if (MEDICINES[symptom]) {
        advice = MEDICINES[symptom][category];
    } else {
        advice = "Please consult a doctor for a more accurate diagnosis.";
    }

    addMessage(`Based on age ${age}: ${advice}`, 'bot');
    addMessage("If symptoms persist, please use the 'Consult Doctor' feature to video call a specialist.", 'bot');
}

// --- Consultation & Video Call ---
function initConsultation() {
    const doctorList = document.getElementById('doctor-list');

    // Render Doctors
    if (doctorList) {
        DOCTORS.forEach(doc => {
            const card = document.createElement('div');
            card.className = 'doctor-card';
            card.innerHTML = `
                <div class="doc-avatar"><img src="${doc.avatar}" alt="${doc.name}"></div>
                <div class="doc-name">${doc.name}</div>
                <div class="doc-spec">${doc.spec}</div>
                <button class="pay-btn" onclick="startPaymentFlow(${doc.id})">Consult - $25</button>
            `;
            doctorList.appendChild(card);
        });
    }

    // Payment Modal
    const confirmBtn = document.getElementById('confirm-payment-btn');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', () => {
            if (!state.selectedPaymentMethod) {
                alert("Please select a payment method.");
                return;
            }

            // Simulate Opening Payment App
            const method = state.selectedPaymentMethod;
            let appName = "Bank App";
            if (method === 'phonepe') appName = "PhonePe";
            if (method === 'paytm') appName = "Paytm";
            if (method === 'gpay') appName = "Google Pay";

            alert(`Redirecting to ${appName} for payment...`);

            // Simulate Success Callback
            setTimeout(() => {
                closeModal('modal-payment');
                // Show Video Overlay
                state.consultationActive = true;
                document.getElementById('video-call-overlay').classList.remove('hidden');

                // Setup Video UI
                const doc = DOCTORS.find(d => d.id === state.selectedDoctor);
                const docNameEl = document.getElementById('vid-doc-name');
                const docAvEl = document.getElementById('vid-doc-avatar');
                if (docNameEl) docNameEl.innerText = doc.name;
                if (docAvEl) docAvEl.style.backgroundImage = `url(${doc.avatar})`;
            }, 1500);
        });
    }

    // End Call
    const endCallBtn = document.getElementById('end-call-btn');
    if (endCallBtn) endCallBtn.addEventListener('click', endVideoCall);
}


window.startPaymentFlow = function (docId) {
    state.selectedDoctor = docId;
    document.getElementById('modal-payment').classList.remove('hidden');

    state.selectedPaymentMethod = null;
    document.querySelectorAll('.p-method').forEach(m => m.classList.remove('selected'));
}

window.closeModal = function (id) {
    document.getElementById(id).classList.add('hidden');
}

function endVideoCall() {
    document.getElementById('video-call-overlay').classList.add('hidden');
    state.consultationActive = false;

    // Generate Health ID after call
    const newID = generateHealthID();
    const doc = DOCTORS.find(d => d.id === state.selectedDoctor);

    // Save record module
    state.healthRecords[newID] = {
        name: "Guest User",
        doctor: doc ? doc.name : 'Doctor',
        diagnosis: "Viral Fever (Simulated)",
        medicines: ["Paracetamol 650mg", "Vitamin C"],
        date: new Date().toLocaleDateString()
    };
    state.uniqueID = newID;


    alert(`Consultation Ended. Your Health ID has been generated: ${newID}`);


    const idEl = document.getElementById('display-unique-id');
    const consultEl = document.getElementById('display-last-consult');
    if (idEl) idEl.innerText = newID;
    if (consultEl) consultEl.innerText = state.healthRecords[newID].date;

 
    if (navBtns[2]) navBtns[2].click();

    addMessage(`I've received your consultation notes from ${doc ? doc.name : 'the doctor'}. Your Health ID is ${newID}. You can use this at the chemist.`, 'bot');
}


function generateHealthID() {
    return 'MED-' + Math.floor(100000 + Math.random() * 900000);
}

function initChemistVerifier() {
    const verifyBtn = document.getElementById('chemist-verify-btn');
    if (verifyBtn) {
        verifyBtn.addEventListener('click', () => {
            const inputId = document.getElementById('chemist-id-input').value.trim();
            const resultArea = document.getElementById('chemist-result');

            if (resultArea) {
                resultArea.classList.remove('hidden');
                resultArea.innerHTML = 'Verifying...';

                setTimeout(() => {
                    const record = state.healthRecords[inputId];
                    if (record) {
                        resultArea.innerHTML = `
                            <h3 style="color: var(--success-color); margin-bottom: 10px;">ID Verified <i class="fa-solid fa-check-circle"></i></h3>
                            <p><strong>Patient:</strong> ${record.name}</p>
                            <p><strong>Doctor:</strong> ${record.doctor}</p>
                            <p><strong>Diagnosis:</strong> ${record.diagnosis}</p>
                            <div style="background: rgba(255,255,255,0.1); padding: 10px; border-radius: 8px; margin-top: 10px;">
                                <strong>Prescribed Medicines:</strong>
                                <ul style="margin-left: 20px; margin-top: 5px;">
                                    ${record.medicines.map(m => `<li>${m}</li>`).join('')}
                                </ul>
                            </div>
                        `;
                    } else {
                        resultArea.innerHTML = `
                            <h3 style="color: var(--danger-color);">ID Not Found <i class="fa-solid fa-circle-exclamation"></i></h3>
                            <p>Please check the Health ID and try again.</p>
                        `;
                    }
                }, 1000);
            }
        });
    }
}

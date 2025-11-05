// BWW Store Chat - Local AI Integration using Transformers.js
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2';

// Configure transformers.js to use local models
env.allowLocalModels = false;
env.useBrowserCache = true;

// State Management
const state = {
    generator: null,
    isModelLoaded: false,
    isGenerating: false,
    currentLanguage: 'ar',
    messages: [],
    conversationHistory: []
};

// Translations
const translations = {
    ar: {
        loading: 'جاري تحميل نموذج الذكاء الاصطناعي...',
        ready: 'النموذج جاهز! ابدأ المحادثة',
        modelInfo: 'النموذج:',
        placeholder: 'اكتب رسالتك هنا... (اضغط Enter للإرسال)',
        clearChat: 'مسح المحادثة',
        user: 'أنت',
        assistant: 'المساعد',
        welcomeTitle: 'مرحباً بك في BWW Store Chat',
        welcomeDesc: 'مساعد ذكي يعمل محلياً على جهازك بدون الحاجة لإنترنت أو API',
        features: {
            privacy: 'خصوصية تامة',
            fast: 'سريع ومحلي',
            offline: 'بدون إنترنت',
            free: 'مجاني تماماً'
        }
    },
    en: {
        loading: 'Loading AI model...',
        ready: 'Model ready! Start chatting',
        modelInfo: 'Model:',
        placeholder: 'Type your message here... (Press Enter to send)',
        clearChat: 'Clear Chat',
        user: 'You',
        assistant: 'Assistant',
        welcomeTitle: 'Welcome to BWW Store Chat',
        welcomeDesc: 'Smart assistant running locally on your device without internet or API',
        features: {
            privacy: 'Full Privacy',
            fast: 'Fast & Local',
            offline: 'Works Offline',
            free: 'Completely Free'
        }
    }
};

// DOM Elements
const elements = {
    modelStatus: document.getElementById('modelStatus'),
    statusText: document.getElementById('statusText'),
    statusProgress: document.getElementById('statusProgress'),
    messagesContainer: document.getElementById('messagesContainer'),
    messageInput: document.getElementById('messageInput'),
    sendBtn: document.getElementById('sendBtn'),
    clearBtn: document.getElementById('clearChat'),
    langToggle: document.getElementById('langToggle'),
    modelInfo: document.getElementById('modelInfo'),
    attachBtn: document.getElementById('attachBtn')
};

// Initialize Transformers.js
async function initializeModel() {
    try {
        updateStatus(translations[state.currentLanguage].loading);
        elements.statusProgress.textContent = 'Downloading model... This may take a few minutes on first load.';
        
        // Use a smaller, faster model that works well for chat
        // Flan-T5-small is a good balance between size and quality
        state.generator = await pipeline(
            'text2text-generation',
            'Xenova/flan-t5-small',
            {
                progress_callback: (progress) => {
                    if (progress.status === 'progress') {
                        const percent = Math.round((progress.loaded / progress.total) * 100);
                        updateProgress({
                            text: `Loading ${progress.file}`,
                            progress: progress.loaded / progress.total
                        });
                    }
                }
            }
        );
        
        state.isModelLoaded = true;
        hideModelStatus();
        updateModelInfo("Flan-T5-Small");
        elements.sendBtn.disabled = false;
        
        console.log("Model loaded successfully!");
    } catch (error) {
        console.error("Error loading model:", error);
        updateStatus(`Error: ${error.message}`);
        elements.statusProgress.textContent = "Please refresh the page and try again.";
    }
}

// Update loading status
function updateStatus(text) {
    elements.statusText.textContent = text;
}

// Update loading progress
function updateProgress(progress) {
    const percentage = Math.round(progress.progress * 100);
    elements.statusProgress.textContent = `${progress.text} - ${percentage}%`;
}

// Hide model status overlay
function hideModelStatus() {
    elements.modelStatus.classList.add('hidden');
}

// Update model info in footer
function updateModelInfo(modelName) {
    const t = translations[state.currentLanguage];
    elements.modelInfo.textContent = `${t.modelInfo} ${modelName}`;
}

// Add message to chat
function addMessage(role, content) {
    const message = { role, content, timestamp: new Date() };
    state.messages.push(message);
    
    // Remove welcome message if exists
    const welcomeMsg = elements.messagesContainer.querySelector('.welcome-message');
    if (welcomeMsg) {
        welcomeMsg.remove();
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = role === 'user' ? 'U' : 'AI';
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.textContent = content;
    
    const time = document.createElement('div');
    time.className = 'message-time';
    time.textContent = formatTime(message.timestamp);
    
    contentDiv.appendChild(bubble);
    contentDiv.appendChild(time);
    
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(contentDiv);
    
    elements.messagesContainer.appendChild(messageDiv);
    scrollToBottom();
    
    return messageDiv;
}

// Add typing indicator
function addTypingIndicator() {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message assistant';
    typingDiv.id = 'typingIndicator';
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = 'AI';
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    
    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator';
    indicator.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
    
    bubble.appendChild(indicator);
    contentDiv.appendChild(bubble);
    typingDiv.appendChild(avatar);
    typingDiv.appendChild(contentDiv);
    
    elements.messagesContainer.appendChild(typingDiv);
    scrollToBottom();
}

// Remove typing indicator
function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

// Format timestamp
function formatTime(date) {
    return date.toLocaleTimeString(state.currentLanguage === 'ar' ? 'ar-SA' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Scroll to bottom of messages
function scrollToBottom() {
    elements.messagesContainer.scrollTop = elements.messagesContainer.scrollHeight;
}

// Send message
async function sendMessage() {
    const message = elements.messageInput.value.trim();
    
    if (!message || !state.isModelLoaded || state.isGenerating) {
        return;
    }
    
    // Add user message
    addMessage('user', message);
    elements.messageInput.value = '';
    elements.messageInput.style.height = 'auto';
    elements.sendBtn.disabled = true;
    state.isGenerating = true;
    
    // Show typing indicator
    addTypingIndicator();
    
    try {
        // Build context from recent conversation history (last 3 exchanges)
        const recentMessages = state.messages.slice(-6);
        let context = '';
        
        for (const msg of recentMessages) {
            if (msg.role === 'user') {
                context += `User: ${msg.content}\n`;
            } else {
                context += `Assistant: ${msg.content}\n`;
            }
        }
        
        // Create prompt for the model
        const prompt = context + `User: ${message}\nAssistant:`;
        
        // Generate response
        const result = await state.generator(prompt, {
            max_new_tokens: 150,
            temperature: 0.7,
            do_sample: true,
            top_k: 50,
        });
        
        // Remove typing indicator
        removeTypingIndicator();
        
        // Extract and clean the response
        let assistantMessage = result[0].generated_text;
        
        // If the model repeated the prompt, extract only the new part
        if (assistantMessage.includes('Assistant:')) {
            const parts = assistantMessage.split('Assistant:');
            assistantMessage = parts[parts.length - 1].trim();
        }
        
        // Clean up the response
        assistantMessage = assistantMessage
            .replace(/^User:.*$/gm, '')
            .replace(/^Assistant:.*$/gm, '')
            .trim();
        
        // If response is empty or too short, provide a default
        if (!assistantMessage || assistantMessage.length < 3) {
            assistantMessage = state.currentLanguage === 'ar' 
                ? 'عذراً، لم أتمكن من فهم سؤالك. هل يمكنك إعادة صياغته؟'
                : 'Sorry, I didn\'t quite understand. Could you rephrase that?';
        }
        
        // Add assistant response
        addMessage('assistant', assistantMessage);
        
    } catch (error) {
        console.error("Error generating response:", error);
        removeTypingIndicator();
        const errorMsg = state.currentLanguage === 'ar'
            ? `خطأ: ${error.message}`
            : `Error: ${error.message}`;
        addMessage('assistant', errorMsg);
    } finally {
        state.isGenerating = false;
        elements.sendBtn.disabled = false;
        elements.messageInput.focus();
    }
}

// Clear chat
function clearChat() {
    state.messages = [];
    elements.messagesContainer.innerHTML = `
        <div class="welcome-message">
            <div class="welcome-icon">💬</div>
            <h2>${translations[state.currentLanguage].welcomeTitle}</h2>
            <p>${translations[state.currentLanguage].welcomeDesc}</p>
            <div class="features-grid">
                <div class="feature-card">
                    <span class="feature-icon">🔒</span>
                    <span>${translations[state.currentLanguage].features.privacy}</span>
                </div>
                <div class="feature-card">
                    <span class="feature-icon">⚡</span>
                    <span>${translations[state.currentLanguage].features.fast}</span>
                </div>
                <div class="feature-card">
                    <span class="feature-icon">🌐</span>
                    <span>${translations[state.currentLanguage].features.offline}</span>
                </div>
                <div class="feature-card">
                    <span class="feature-icon">💰</span>
                    <span>${translations[state.currentLanguage].features.free}</span>
                </div>
            </div>
        </div>
    `;
}

// Toggle language
function toggleLanguage() {
    state.currentLanguage = state.currentLanguage === 'ar' ? 'en' : 'ar';
    const html = document.documentElement;
    
    if (state.currentLanguage === 'ar') {
        html.setAttribute('lang', 'ar');
        html.setAttribute('dir', 'rtl');
        elements.langToggle.textContent = 'EN';
    } else {
        html.setAttribute('lang', 'en');
        html.setAttribute('dir', 'ltr');
        elements.langToggle.textContent = 'AR';
    }
    
    // Update UI text
    updateUILanguage();
}

// Update UI language
function updateUILanguage() {
    const t = translations[state.currentLanguage];
    elements.messageInput.placeholder = t.placeholder;
    elements.clearBtn.textContent = t.clearChat;
    
    if (state.isModelLoaded) {
        updateModelInfo("Llama-3.2-1B-Instruct");
    } else {
        elements.statusText.textContent = t.loading;
    }
}

// Auto-resize textarea
function autoResizeTextarea() {
    elements.messageInput.style.height = 'auto';
    elements.messageInput.style.height = elements.messageInput.scrollHeight + 'px';
}

// Event Listeners
elements.sendBtn.addEventListener('click', sendMessage);

elements.messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

elements.messageInput.addEventListener('input', autoResizeTextarea);

elements.clearBtn.addEventListener('click', () => {
    if (confirm(state.currentLanguage === 'ar' ? 'هل تريد مسح المحادثة؟' : 'Clear chat history?')) {
        clearChat();
    }
});

elements.langToggle.addEventListener('click', toggleLanguage);

elements.attachBtn.addEventListener('click', () => {
    alert(state.currentLanguage === 'ar' ? 'قريباً: إرفاق الملفات' : 'Coming soon: File attachments');
});

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    console.log("Initializing BWW Store Chat...");
    initializeModel();
});

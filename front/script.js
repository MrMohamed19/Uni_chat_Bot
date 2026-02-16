// ========================================
// UMI Digital Academic Advisor - Script
// ========================================

const chatBox = document.getElementById('chat-box');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const suggestedQuestions = document.getElementById('suggested-questions');

// API Endpoint (Backend URL)
const API_URL = "http://127.0.0.1:8000/chat";

// Track conversation state
let conversationHistory = [];

// ========== Event Listeners ==========

// Send button click
sendBtn.addEventListener('click', sendMessage);

// Enter key press
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Suggested question chips
if (suggestedQuestions) {
    const chips = suggestedQuestions.querySelectorAll('.suggestion-chip');
    chips.forEach(chip => {
        chip.addEventListener('click', function () {
            const question = this.getAttribute('data-question');
            userInput.value = question;
            sendMessage();
            // Hide suggestions after first use
            suggestedQuestions.style.display = 'none';
        });
    });
}

// Language selector (placeholder for future implementation)
document.querySelectorAll('[data-lang]').forEach(link => {
    link.addEventListener('click', function (e) {
        e.preventDefault();
        const lang = this.getAttribute('data-lang');
        console.log('Language selected:', lang);
        // Future: Implement language switching
        document.querySelectorAll('.dropdown-item').forEach(item => item.classList.remove('active'));
        this.classList.add('active');
    });
});

// ========== Main Function: Send Message ==========

async function sendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    // Hide suggested questions after first message
    if (suggestedQuestions) {
        suggestedQuestions.style.display = 'none';
    }

    // Add user message to UI
    appendMessage(text, 'user');
    conversationHistory.push({ role: 'user', content: text });

    // Clear input and disable controls
    userInput.value = '';
    userInput.disabled = true;
    sendBtn.disabled = true;

    // Show loading indicator
    const loadingId = showLoading();

    try {
        // Call Backend API
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: text }),
        });

        if (!response.ok) {
            throw new Error(`Server error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();

        // Remove loading and add AI response
        removeLoading(loadingId);
        appendMessage(data.reply, 'bot');
        conversationHistory.push({ role: 'assistant', content: data.reply });

    } catch (error) {
        removeLoading(loadingId);
        appendMessage(
            "Désolé, une erreur s'est produite. Veuillez réessayer ou contacter le support technique à support@umi.ac.ma",
            'error'
        );
        console.error("Error:", error);
    } finally {
        // Re-enable controls
        userInput.disabled = false;
        sendBtn.disabled = false;
        userInput.focus();
    }
}

// ========== Helper Functions ==========

/**
 * Append a message to the chat box
 * @param {string} text - Message content
 * @param {string} type - Message type: 'user', 'bot', or 'error'
 */
function appendMessage(text, type) {
    const messageWrapper = document.createElement('div');
    messageWrapper.classList.add('message-wrapper');

    if (type === 'user') {
        messageWrapper.classList.add('user-wrapper');

        const avatar = document.createElement('div');
        avatar.classList.add('avatar', 'bg-success');
        avatar.innerHTML = '<i class="bi bi-person-fill"></i>';

        const message = document.createElement('div');
        message.classList.add('message', 'user-message');
        message.innerHTML = formatMessage(text);

        messageWrapper.appendChild(avatar);
        messageWrapper.appendChild(message);

    } else if (type === 'bot') {
        messageWrapper.classList.add('bot-wrapper');

        const avatar = document.createElement('div');
        avatar.classList.add('avatar', 'bg-primary');
        avatar.innerHTML = '<i class="bi bi-robot"></i>';

        const message = document.createElement('div');
        message.classList.add('message', 'bot-message');
        message.innerHTML = `<strong class="d-block mb-1 text-primary">UMI Digital Advisor</strong>${formatMessage(text)}`;

        messageWrapper.appendChild(avatar);
        messageWrapper.appendChild(message);

    } else if (type === 'error') {
        const message = document.createElement('div');
        message.classList.add('message', 'error-message');
        message.innerHTML = `<i class="bi bi-exclamation-triangle-fill me-2"></i>${formatMessage(text)}`;
        messageWrapper.appendChild(message);
    }

    chatBox.appendChild(messageWrapper);
    scrollToBottom();
}

/**
 * Format message text (simple markdown-like formatting)
 * @param {string} text - Raw message text
 * @returns {string} - Formatted HTML
 */
function formatMessage(text) {
    // Escape HTML
    let formatted = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Convert line breaks to <br>
    formatted = formatted.replace(/\n/g, '<br>');

    // Bold text: **text** or __text__
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/__(.*?)__/g, '<strong>$1</strong>');

    // Italic text: *text* or _text_
    formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');
    formatted = formatted.replace(/_(.*?)_/g, '<em>$1</em>');

    // Links: [text](url)
    formatted = formatted.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" class="text-decoration-underline">$1</a>');

    return formatted;
}

/**
 * Show loading indicator
 * @returns {string} - Loading element ID
 */
function showLoading() {
    const id = 'loading-' + Date.now();

    const messageWrapper = document.createElement('div');
    messageWrapper.id = id;
    messageWrapper.classList.add('message-wrapper', 'bot-wrapper');

    const avatar = document.createElement('div');
    avatar.classList.add('avatar', 'bg-secondary');
    avatar.innerHTML = '<i class="bi bi-three-dots"></i>';

    const loadingDiv = document.createElement('div');
    loadingDiv.classList.add('loading');
    loadingDiv.innerHTML = '<i class="bi bi-hourglass-split"></i> L\'assistant réfléchit';

    messageWrapper.appendChild(avatar);
    messageWrapper.appendChild(loadingDiv);
    chatBox.appendChild(messageWrapper);

    scrollToBottom();
    return id;
}

/**
 * Remove loading indicator
 * @param {string} id - Loading element ID
 */
function removeLoading(id) {
    const element = document.getElementById(id);
    if (element) {
        element.remove();
    }
}

/**
 * Scroll chat box to bottom
 */
function scrollToBottom() {
    chatBox.scrollTop = chatBox.scrollHeight;
    // Smooth scroll
    chatBox.scrollTo({
        top: chatBox.scrollHeight,
        behavior: 'smooth'
    });
}

/**
 * Export conversation (Future feature)
 */
function exportConversation() {
    const conversationText = conversationHistory
        .map(msg => `${msg.role.toUpperCase()}: ${msg.content}`)
        .join('\n\n');

    const blob = new Blob([conversationText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `umi-conversation-${new Date().toISOString()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
}

// ========== Initialize ==========
console.log('UMI Digital Academic Advisor initialized');
console.log('Backend API:', API_URL);

// Focus on input on page load
window.addEventListener('load', () => {
    userInput.focus();
});
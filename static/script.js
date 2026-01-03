const arcReactor = document.getElementById('arc-reactor');
const jarvisText = document.getElementById('jarvis-text');
const userText = document.getElementById('user-text');

// Speech Synthesis (TTS)
const synth = window.speechSynthesis;
const voiceSelect = document.getElementById('voice-select');
let voices = [];

function populateVoices() {
    voices = synth.getVoices();
    voiceSelect.innerHTML = '';

    // Sort voices to prioritize English
    voices.sort(function (a, b) {
        const aname = a.name.toUpperCase();
        const bname = b.name.toUpperCase();
        if (aname < bname) return -1;
        else if (aname == bname) return 0;
        else return +1;
    });

    let selectedIndex = 0;
    voices.forEach((voice, index) => {
        const option = document.createElement('option');
        option.textContent = `${voice.name} (${voice.lang})`;
        option.setAttribute('data-lang', voice.lang);
        option.setAttribute('data-name', voice.name);
        voiceSelect.appendChild(option);

        // Auto-select British/UK voice if available, otherwise fallback to standard English
        if (voice.name.includes('Google UK English') || voice.name.includes('Daniel') || (voice.lang === 'en-GB' && !voice.name.includes('Female'))) {
            selectedIndex = index;
        }
    });

    voiceSelect.selectedIndex = selectedIndex;
}

// Safely initialize
document.addEventListener('DOMContentLoaded', () => {
    try {
        populateVoices();
        if (speechSynthesis && speechSynthesis.onvoiceschanged !== undefined) {
            speechSynthesis.onvoiceschanged = populateVoices;
        }
    } catch (e) {
        console.error("Voice init error:", e);
    }
});

function speak(text) {
    if (synth.speaking) {
        console.error('speechSynthesis.speaking');
        return;
    }
    if (text !== '') {
        const utterThis = new SpeechSynthesisUtterance(text);
        utterThis.onend = function (event) {
            console.log('SpeechSynthesisUtterance.onend');
        }
        utterThis.onerror = function (event) {
            console.error('SpeechSynthesisUtterance.onerror');
        }

        // Use selected voice from dropdown
        const selectedOption = voiceSelect.selectedOptions[0].getAttribute('data-name');
        const selectedVoice = voices.find(voice => voice.name === selectedOption);

        if (selectedVoice) {
            utterThis.voice = selectedVoice;
        }

        utterThis.pitch = 1;
        utterThis.rate = 1;
        synth.speak(utterThis);
    }
}

// Speech Recognition (STT)
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.continuous = true; // Keep listening
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    let isListening = false;
    let activeSession = false;
    let sessionTimer = null;

    recognition.onstart = () => {
        isListening = true;
        arcReactor.classList.add('listening');
        if (!activeSession) {
            userText.textContent = "Listening for 'Jarvis'...";
        }
    };

    recognition.onend = () => {
        isListening = false;
        arcReactor.classList.remove('listening');
        // Auto-restart loop with slight delay
        setTimeout(() => {
            try {
                recognition.start();
            } catch (e) {
                console.log("Restarting info:", e);
            }
        }, 300);
    };

    recognition.onresult = (event) => {
        const current = event.resultIndex;
        const transcript = event.results[current][0].transcript.trim();
        const confidence = event.results[current][0].confidence;

        console.log("Heard:", transcript);

        // Wake Word Logic
        if (transcript.toLowerCase().includes("jarvis")) {
            // Visual feedback
            userText.textContent = `"${transcript}"`;

            // Remove "Jarvis" from command
            let command = transcript.replace(/jarvis/i, "").trim();

            if (command === "" || command === "." || command === "?") {
                speak("Yes sir?");
            } else {
                processCommand(command);
            }
        }
    };

    recognition.onerror = (event) => {
        console.warn("Recognition error:", event.error);
        if (event.error === 'not-allowed') {
            userText.textContent = "Microphone access denied.";
        }
    };

    // Start on click (Browser requirement: user interaction first)
    document.body.addEventListener('click', () => {
        if (!isListening) {
            console.log("System Activated by User");
            try {
                recognition.start();
                speak("Always listening, sir.");
            } catch (e) {
                // Ignore if already started
            }
        }
    });

} else {
    userText.textContent = "Browser does not support Speech Recognition.";
}

async function processCommand(command) {
    jarvisText.textContent = "Processing...";

    try {
        const response = await fetch('/api/process', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ text: command })
        });

        const data = await response.json();
        const responseText = data.response;

        jarvisText.textContent = responseText;
        speak(responseText);

    } catch (error) {
        console.error('Error:', error);
        jarvisText.textContent = "Communication error with internal systems.";
        speak("Sir, I am unable to connect to the backend server.");
    }
}

// Initial Greeting & Global Error Handler
window.addEventListener('load', () => {
    jarvisText.textContent = "System Online. Ready.";
});

window.addEventListener('error', (event) => {
    jarvisText.textContent = "System Error: " + event.message;
    console.error("Global Error:", event.error);
});

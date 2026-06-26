/* ==========================================================================
   CONFIGURACIÓN Y VARIABLES GLOBALES
   ========================================================================== */
const PASSWORD_CORRECTA = "caty";

// Lógica de partículas (Canvas)
const canvas = document.getElementById('particles-canvas');
const ctx = canvas.getContext('2d');
let particlesArray = [];
let animationFrameId;

// Audio variables
let audioContext;
let synthInterval;
let isPlaying = false;
let isAudioInitialized = false;
let userPausedMusic = false;
let bgAudioFile = null; // Para archivo musica.mp3 físico si existiera

// Lógica de Polaroid Deck
let currentCardIndex = 0;
const cards = document.querySelectorAll('.polaroid-card');
const totalCards = cards.length;

/* ==========================================================================
   SISTEMA DE PARTÍCULAS (PÉTALOS DE ROSA VINTAGE)
   ========================================================================== */
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Petal {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * -canvas.height;
        this.size = Math.random() * 8 + 6;
        this.speedY = Math.random() * 1 + 0.8;
        this.speedX = Math.random() * 1 - 0.5;
        this.angle = Math.random() * 360;
        this.spin = Math.random() * 2 - 1;

        // Colores rosa apagado / vintage
        const colors = [
            'rgba(214, 137, 139, 0.4)', // Rosa viejo
            'rgba(229, 180, 178, 0.3)', // Rosa claro
            'rgba(244, 234, 225, 0.25)', // Beige suave
            'rgba(212, 175, 55, 0.2)'    // Oro suave
        ];
        this.color = colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
        this.y += this.speedY;
        this.x += this.speedX;
        this.angle += this.spin;

        // Si sale de la pantalla, se reinicia arriba
        if (this.y > canvas.height) {
            this.y = -20;
            this.x = Math.random() * canvas.width;
            this.speedY = Math.random() * 1 + 0.8;
        }
        if (this.x > canvas.width || this.x < 0) {
            this.x = Math.random() * canvas.width;
        }
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle * Math.PI / 180);
        ctx.fillStyle = this.color;

        // Dibujar forma de pétalo orgánico
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(this.size, -this.size, this.size * 1.5, 0);
        ctx.quadraticCurveTo(this.size, this.size, 0, 0);
        ctx.fill();

        ctx.restore();
    }
}

function initParticles() {
    particlesArray = [];
    const numberOfParticles = Math.min(75, Math.floor(window.innerWidth / 15));
    for (let i = 0; i < numberOfParticles; i++) {
        particlesArray.push(new Petal());
    }
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < particlesArray.length; i++) {
        particlesArray[i].update();
        particlesArray[i].draw();
    }
    animationFrameId = requestAnimationFrame(animateParticles);
}


/* ==========================================================================
   CONTROL DE ACCESO (CONTRASEÑA)
   ========================================================================== */
const lockScreen = document.getElementById('lock-screen');
const albumContent = document.getElementById('album-content');
const passwordInput = document.getElementById('password-input');
const unlockBtn = document.getElementById('unlock-btn');
const errorMsg = document.getElementById('error-msg');
const lockCard = document.querySelector('.lock-card');

function intentarDesbloquear() {
    const inputVal = passwordInput.value.trim().toLowerCase();

    if (inputVal === PASSWORD_CORRECTA) {
        // Desbloqueo exitoso
        lockScreen.classList.remove('active');
        albumContent.classList.add('visible');

        // Inicializar Audio
        initAudio();
        if (audioContext && audioContext.state === 'suspended') {
            audioContext.resume();
        }
        playMusic();

        // Iniciar animaciones de fondo
        initParticles();
        animateParticles();

        // Ejecutar máquina de escribir con delay suave
        setTimeout(iniciarTypewriter, 1000);

        // Renderizar el mazo de Polaroids
        organizePolaroidDeck();

        // Inicializar Scroll Observer para Timeline
        initScrollReveal();
    } else {
        // Contraseña incorrecta: efecto sacudida y mensaje
        lockCard.classList.add('shake');
        errorMsg.classList.add('show');

        // Limpiar input y resetear animaciones
        setTimeout(() => {
            lockCard.classList.remove('shake');
        }, 400);

        setTimeout(() => {
            errorMsg.classList.remove('show');
        }, 3000);
    }
}

unlockBtn.addEventListener('click', intentarDesbloquear);
passwordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        intentarDesbloquear();
    }
});


/* ==========================================================================
   EFECTO MÁQUINA DE ESCRIBIR (TYPEWRITER INTRO)
   ========================================================================== */
const introTextElement = document.getElementById('intro-text');
const textoIntro = "Hola, Caty...\nHe creado este rinconcito, para que viajemos un momento en el tiempo... a aquellos instantes donde fuimos risas complices, abrazos cálidos y promesas susurradas.";

function iniciarTypewriter() {
    let index = 0;
    introTextElement.innerHTML = "";

    function writeChar() {
        if (index < textoIntro.length) {
            const char = textoIntro.charAt(index);
            if (char === "\n") {
                introTextElement.innerHTML += "<br>";
            } else {
                introTextElement.innerHTML += char;
            }
            index++;
            setTimeout(writeChar, 45); // Velocidad de escritura
        }
    }

    writeChar();
}


/* ==========================================================================
   GALERÍA POLAROID INTERACTIVA (3D STACKED DECK + FLIP)
   ========================================================================== */
function organizePolaroidDeck() {
    cards.forEach((card, index) => {
        // Reiniciar cualquier volteo
        card.classList.remove('flipped');

        // Calcular posición en la pila
        const offset = index - currentCardIndex;

        if (offset === 0) {
            // Tarjeta superior activa
            card.style.transform = `translate3d(0, 0, 0) rotate(${Math.sin(index) * 2}deg)`;
            card.style.zIndex = 50;
            card.style.opacity = 1;
            card.style.pointerEvents = 'auto';
        } else if (offset > 0 && offset <= 3) {
            // Siguientes tarjetas debajo (efecto cascada/pila)
            const scale = 1 - offset * 0.04;
            const translateY = offset * 12;
            const rotate = Math.sin(index) * 4;
            card.style.transform = `translate3d(0, ${translateY}px, -${offset * 50}px) scale(${scale}) rotate(${rotate}deg)`;
            card.style.zIndex = 50 - offset;
            card.style.opacity = 0.95 - offset * 0.15;
            card.style.pointerEvents = 'none';
        } else if (offset < 0) {
            // Tarjetas ya pasadas se mandan al fondo (se vuelven invisibles o se van detrás)
            card.style.transform = `translate3d(0, 50px, -200px) scale(0.8) rotate(${Math.sin(index) * 5}deg)`;
            card.style.zIndex = 10;
            card.style.opacity = 0;
            card.style.pointerEvents = 'none';
        } else {
            // Tarjetas muy lejanas en la pila
            card.style.opacity = 0;
            card.style.pointerEvents = 'none';
        }
    });
}

// Controles del Mazo
document.getElementById('next-card-btn').addEventListener('click', () => {
    // Si la tarjeta actual está volteada, la desvolteamos primero
    cards[currentCardIndex].classList.remove('flipped');

    setTimeout(() => {
        // Enviar la carta actual al final de la pila (rotarla circularmente)
        currentCardIndex = (currentCardIndex + 1) % totalCards;
        organizePolaroidDeck();
    }, cards[currentCardIndex].classList.contains('flipped') ? 300 : 0);
});

document.getElementById('prev-card-btn').addEventListener('click', () => {
    cards[currentCardIndex].classList.remove('flipped');

    setTimeout(() => {
        currentCardIndex = (currentCardIndex - 1 + totalCards) % totalCards;
        organizePolaroidDeck();
    }, cards[currentCardIndex].classList.contains('flipped') ? 300 : 0);
});

document.getElementById('flip-card-btn').addEventListener('click', () => {
    cards[currentCardIndex].classList.toggle('flipped');
});

// Click directo en la Polaroid activa para voltearla
cards.forEach((card, index) => {
    card.addEventListener('click', (e) => {
        // Evitar voltear si se hace click en un elemento interactivo interior (si hubiera)
        if (e.target.closest('.back-text') || index !== currentCardIndex) return;
        card.classList.toggle('flipped');
    });

    // --- AGREGAR ARRASTRE TÁCTIL Y MOUSE (SWIPE / DRAG DISMISS) ---
    let startX = 0;
    let currentX = 0;
    let isDragging = false;

    card.addEventListener('mousedown', (e) => {
        if (index !== currentCardIndex || e.target.closest('.polaroid-back')) return;
        startX = e.clientX;
        isDragging = true;
        card.style.transition = 'none';
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging || index !== currentCardIndex) return;
        currentX = e.clientX - startX;
        // Limitar la rotación y traslación visual al arrastrar
        const rotate = currentX * 0.05;
        card.style.transform = `translate3d(${currentX}px, 0, 0) rotate(${rotate}deg)`;
    });

    document.addEventListener('mouseup', () => {
        if (!isDragging || index !== currentCardIndex) return;
        isDragging = false;
        card.style.transition = 'transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1.2)';

        // Si el arrastre es mayor a 120px, deslizamos la carta al fondo
        if (Math.abs(currentX) > 120) {
            // Animar descarte lateral
            const direction = currentX > 0 ? 1 : -1;
            card.style.transform = `translate3d(${direction * window.innerWidth}px, 50px, 0) rotate(${direction * 30}deg)`;
            card.style.opacity = 0;

            setTimeout(() => {
                card.classList.remove('flipped');
                currentCardIndex = (currentCardIndex + 1) % totalCards;
                organizePolaroidDeck();
            }, 300);
        } else {
            // Volver al centro
            organizePolaroidDeck();
        }
        currentX = 0;
    });

    // Soporte táctil móvil (Touch events)
    card.addEventListener('touchstart', (e) => {
        if (index !== currentCardIndex || e.target.closest('.polaroid-back')) return;
        startX = e.touches[0].clientX;
        isDragging = true;
        card.style.transition = 'none';
    });

    card.addEventListener('touchmove', (e) => {
        if (!isDragging || index !== currentCardIndex) return;
        currentX = e.touches[0].clientX - startX;
        const rotate = currentX * 0.05;
        card.style.transform = `translate3d(${currentX}px, 0, 0) rotate(${rotate}deg)`;
    });

    card.addEventListener('touchend', () => {
        if (!isDragging || index !== currentCardIndex) return;
        isDragging = false;
        card.style.transition = 'transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1.2)';

        if (Math.abs(currentX) > 100) {
            const direction = currentX > 0 ? 1 : -1;
            card.style.transform = `translate3d(${direction * window.innerWidth}px, 50px, 0) rotate(${direction * 30}deg)`;
            card.style.opacity = 0;

            setTimeout(() => {
                card.classList.remove('flipped');
                currentCardIndex = (currentCardIndex + 1) % totalCards;
                organizePolaroidDeck();
            }, 300);
        } else {
            organizePolaroidDeck();
        }
        currentX = 0;
    });
});


/* ==========================================================================
   REVELADO AL HACER SCROLL (INTERSECTION OBSERVER)
   ========================================================================== */
function initScrollReveal() {
    const scrollItems = document.querySelectorAll('.reveal-on-scroll');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target); // Dejar de observar una vez revelado
            }
        });
    }, {
        threshold: 0.15,
        rootMargin: "0px 0px -50px 0px"
    });

    scrollItems.forEach(item => {
        observer.observe(item);
    });
}


/* ==========================================================================
   LÓGICA DEL SOBRE Y CARTA INTERACTIVA
   ========================================================================== */
const envelopeWrapper = document.getElementById('envelope-wrapper');

envelopeWrapper.addEventListener('click', (e) => {
    // Si hace click en los botones del prompt interactivo, no cerramos el sobre
    if (e.target.closest('.prompt-btn')) return;

    envelopeWrapper.classList.toggle('open');
});

// Modal de respuesta
const modal = document.getElementById('response-modal');
const modalContent = document.getElementById('modal-body-content');
const closeModal = document.querySelector('.close-modal');

closeModal.addEventListener('click', () => {
    modal.classList.remove('show');
});

window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.classList.remove('show');
    }
});

// Lógica de confeti de corazones al pulsar "Sí"
function lanzarCorazonesConfeti() {
    for (let i = 0; i < 30; i++) {
        const h = document.createElement('div');
        h.innerHTML = '<i class="fa-solid fa-heart"></i>';
        h.style.position = 'fixed';
        h.style.color = i % 2 === 0 ? 'var(--accent-rose)' : 'var(--accent-rose-light)';
        h.style.fontSize = (Math.random() * 20 + 10) + 'px';
        h.style.left = Math.random() * window.innerWidth + 'px';
        h.style.top = window.innerHeight + 'px';
        h.style.zIndex = '9999';
        h.style.pointerEvents = 'none';
        h.style.transform = `rotate(${Math.random() * 360}deg)`;

        document.body.appendChild(h);

        // Animación de subida
        const duration = Math.random() * 2 + 2;
        const drift = (Math.random() * 200 - 100);

        h.animate([
            { transform: `translate3d(0, 0, 0) rotate(0deg)`, opacity: 1 },
            { transform: `translate3d(${drift}px, -${window.innerHeight + 50}px, 0) rotate(${Math.random() * 720}deg)`, opacity: 0 }
        ], {
            duration: duration * 1000,
            easing: 'ease-out'
        });

        setTimeout(() => h.remove(), duration * 1000);
    }
}


/* ==========================================================================
   REPRODUCTOR DE CASSETTE E HILO MUSICAL SINTETIZADO
   ========================================================================== */
const cassettePlayer = document.getElementById('cassette-player');
const tapeLeft = document.getElementById('tape-left');
const tapeRight = document.getElementById('tape-right');
const songStatusText = document.querySelector('.song-status');
const playPauseIcon = document.querySelector('#play-pause-btn i');
const mobileMusicToggle = document.getElementById('mobile-music-toggle');

// Intentar cargar el archivo musica.mp3 físico
bgAudioFile = new Audio();
bgAudioFile.src = 'musica.mp3';
bgAudioFile.loop = true;
bgAudioFile.volume = 0.5;

function initAudio() {
    if (isAudioInitialized) return;

    // Configurar contexto de audio para sintetizador (fallback)
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
        audioContext = new AudioContextClass();
    }
    isAudioInitialized = true;
}

// Alternar reproducción
function toggleMusic() {
    if (!isAudioInitialized) {
        initAudio();
    }

    if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
    }

    if (isPlaying) {
        pauseMusic();
    } else {
        playMusic();
    }
}

function playMusic() {
    isPlaying = true;
    userPausedMusic = false;

    // Actualizar interfaz cassette
    tapeLeft.classList.add('spinning');
    tapeRight.classList.add('spinning');
    playPauseIcon.className = "fa-solid fa-pause";
    mobileMusicToggle.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
    mobileMusicToggle.style.background = 'var(--accent-gold)';

    // Intentar reproducir MP3
    bgAudioFile.play()
        .then(() => {
            songStatusText.textContent = "Reproduciendo MP3";
        })
        .catch(err => {
            // Si falla el archivo MP3 (ej. no existe), activar sintetizador Web Audio API
            songStatusText.textContent = "Reproduciendo Melodía Synthesized";
            startSynthMelody();
        });
}

function pauseMusic() {
    isPlaying = false;
    userPausedMusic = true;

    // Actualizar interfaz cassette
    tapeLeft.classList.remove('spinning');
    tapeRight.classList.remove('spinning');
    playPauseIcon.className = "fa-solid fa-play";
    songStatusText.textContent = "Pausado";
    mobileMusicToggle.innerHTML = '<i class="fa-solid fa-music"></i>';
    mobileMusicToggle.style.background = 'var(--accent-rose)';

    // Pausar MP3
    bgAudioFile.pause();

    // Pausar sintetizador
    stopSynthMelody();
}

cassettePlayer.addEventListener('click', toggleMusic);
mobileMusicToggle.addEventListener('click', toggleMusic);

// Activar música automáticamente al tocar cualquier lado de la pantalla si no ha sido pausada manualmente
['click', 'touchstart', 'keydown'].forEach(evento => {
    document.addEventListener(evento, (e) => {
        if (albumContent.classList.contains('visible') && !isPlaying && !userPausedMusic) {
            if (e.target.closest('#cassette-player') || e.target.closest('#mobile-music-toggle')) return;
            if (!isAudioInitialized) initAudio();
            if (audioContext && audioContext.state === 'suspended') audioContext.resume();
            playMusic();
        }
    }, { passive: true });
});

/* ==========================================================================
   PIANO FALLBACK SINTETIZADO (WEB AUDIO API)
   Genera una progresión musical nostálgica arpegiada en bucle
   ========================================================================== */
// Notas de piano suaves en Hz (Escala A menor / C mayor)
// Progression: Am -> F -> C -> G
const chordsMelody = [
    // Am (La menor)
    [220.00, 261.63, 329.63, 440.00], // A3, C4, E4, A4
    // F (Fa mayor)
    [174.61, 261.63, 349.23, 440.00], // F3, C4, F4, A4
    // C (Do mayor)
    [261.63, 329.63, 392.00, 523.25], // C4, E4, G4, C5
    // G (Sol mayor)
    [196.00, 246.94, 293.66, 392.00]  // G3, B3, D4, G4
];

let step = 0;
let chordIndex = 0;

function startSynthMelody() {
    if (!audioContext) return;

    step = 0;
    chordIndex = 0;

    // Temporizador para arpegiador (cada 350ms una nota)
    synthInterval = setInterval(() => {
        if (!isPlaying) return;

        // Obtener el acorde actual
        const currentChord = chordsMelody[chordIndex];

        // Arpegiar las 4 notas del acorde (orden: 0, 1, 2, 3, 2, 1)
        let noteIndex = 0;
        const pattern = [0, 1, 2, 3, 2, 1];
        noteIndex = pattern[step % pattern.length];

        playPianoTone(currentChord[noteIndex], 0.6); // Duración de nota de 0.6s

        step++;
        // Cambiar de acorde cada 12 notas del patrón (2 repeticiones del arpegio)
        if (step % 12 === 0) {
            chordIndex = (chordIndex + 1) % chordsMelody.length;
        }
    }, 350);
}

function stopSynthMelody() {
    if (synthInterval) {
        clearInterval(synthInterval);
        synthInterval = null;
    }
}

// Función que sintetiza un tono que imita a un piano eléctrico vintage
function playPianoTone(frequency, duration) {
    if (!audioContext) return;

    const now = audioContext.currentTime;

    // 1. Oscilador Principal (Onda Triangular - sonido suave)
    const osc = audioContext.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequency, now);

    // 2. Oscilador Secundario (Onda Senoidal - añade cuerpo armónico bajo)
    const subOsc = audioContext.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(frequency / 2, now);

    // 3. Filtro Bajas frecuencias para suavizar armónicos metálicos
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1000, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + duration);

    // 4. Ganancia / Envolvente de Volumen (ADSR)
    const gainNode = audioContext.createGain();
    gainNode.gain.setValueAtTime(0, now);
    // Ataque rápido pero no instantáneo (evita clics)
    gainNode.gain.linearRampToValueAtTime(0.12, now + 0.05);
    // Decaimiento y Sostenido
    gainNode.gain.exponentialRampToValueAtTime(0.04, now + 0.3);
    // Relajación (Release)
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Conexiones
    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Iniciar y detener
    osc.start(now);
    subOsc.start(now);
    osc.stop(now + duration + 0.1);
    subOsc.stop(now + duration + 0.1);
}

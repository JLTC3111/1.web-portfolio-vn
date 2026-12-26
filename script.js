// Some visitors ask their device for less movement; animations and autoplay respect that
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Scroll animation for the project cards. data-aos hides a card until it scrolls into view,
// so it is only added once the library has loaded: without it the cards simply stay visible.
function initAOS() {
    if (!window.AOS || prefersReducedMotion) return;

    document.querySelectorAll('.project-card').forEach((card) => card.setAttribute('data-aos', 'fade-up'));
    window.AOS.init({ duration: 750, offset: 100, once: false });

    // Fonts can move things down the page after AOS has measured it
    window.addEventListener('load', () => window.AOS.refresh());
}

// Color game
function initColorGame() {
    const colorInput = document.getElementById('color-picker');
    const colorDiv = document.querySelector('.color-div');
    const hiddenText = document.querySelector('.color-div p');
    const resetBtn = document.querySelector('.color-div button');
    const playBtn = document.querySelector('#play-game button');
    if (!colorInput || !colorDiv || !hiddenText || !resetBtn || !playBtn) return;

    // Each step hides the control that was just used, so move the focus to the next one
    function playGame() {
        colorDiv.classList.remove('hidden');
        playBtn.hidden = true;
        colorInput.focus();
    }

    function changeColor() {
        document.body.style.background = colorInput.value;
        hiddenText.classList.remove('hidden-text');
        colorInput.hidden = true;
        resetBtn.focus();
    }

    function resetColor() {
        document.body.style.background = '';
        hiddenText.classList.add('hidden-text');
        colorInput.hidden = false;
        colorDiv.classList.add('hidden');
        playBtn.hidden = false;
        playBtn.focus();
    }

    playBtn.addEventListener('click', playGame);
    colorInput.addEventListener('change', changeColor);
    resetBtn.addEventListener('click', resetColor);
}

// Memory game
function initMemoryGame() {
    const grid = document.querySelector('.memory-grid');
    const status = document.querySelector('.memory-status');
    const resetBtn = document.querySelector('.memory-reset');
    if (!grid || !status || !resetBtn) return;

    const symbols = ['💙', '🔥', '🌟', '🚀', '🎮', '🎵', '📷', '🧩'];
    let flippedCards = [];
    let matchedPairs = 0;
    let turns = 0;
    let checkTimer = null;

    // Fisher–Yates: every order is equally likely
    function shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    function createMemoryGame() {
        clearTimeout(checkTimer);
        flippedCards = [];
        matchedPairs = 0;
        turns = 0;
        status.textContent = '';

        const cards = shuffle([...symbols, ...symbols]).map((symbol, index) => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'memory-card';
            card.dataset.symbol = symbol;
            card.dataset.name = `Thẻ ${index + 1}`;
            card.addEventListener('click', flipCard);
            turnCard(card, false);
            return card;
        });
        grid.replaceChildren(...cards);
    }

    function turnCard(card, faceUp) {
        card.classList.toggle('flipped', faceUp);
        card.textContent = faceUp ? card.dataset.symbol : '';
        card.setAttribute('aria-label', faceUp ? `${card.dataset.name}: ${card.dataset.symbol}` : card.dataset.name);
    }

    function flipCard() {
        // Ignore clicks while two cards are being compared
        if (flippedCards.length === 2 || this.classList.contains('flipped')) return;

        turnCard(this, true);
        flippedCards.push(this);
        if (flippedCards.length === 2) checkTimer = setTimeout(checkMatch, 500);
    }

    function checkMatch() {
        const [card1, card2] = flippedCards;
        flippedCards = [];
        turns++;

        if (card1.dataset.symbol !== card2.dataset.symbol) {
            turnCard(card1, false);
            turnCard(card2, false);
            return;
        }

        matchedPairs++;
        if (matchedPairs === symbols.length) {
            status.textContent = `Chúc mừng! Bạn đã tìm đủ ${symbols.length} cặp sau ${turns} lượt.`;
        }
    }

    resetBtn.addEventListener('click', createMemoryGame);
    createMemoryGame();
}

// Background music: the icon moves with the bass while the track plays
function initAudioVisualizer(audioSrc = 'public/enoa.mp3') {
    const button = document.querySelector('.music-bars');
    const icon = document.getElementById('visualizer');
    if (!button || !icon) return;

    const audio = new Audio();
    audio.preload = 'none'; // nothing is downloaded until the first click
    audio.src = audioSrc;
    let ctx = null;
    let analyser = null;
    let freqData = null;
    let frame = 0;

    // Browsers only allow this after a click
    function ensureAudioGraph() {
        if (ctx) return;
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.8;
        freqData = new Uint8Array(analyser.frequencyBinCount);
        ctx.createMediaElementSource(audio).connect(analyser);
        analyser.connect(ctx.destination);
    }

    function moveIcon() {
        analyser.getByteFrequencyData(freqData);
        icon.style.scale = `1 ${Math.max(0.5, freqData[0] / 256)}`;
        frame = requestAnimationFrame(moveIcon);
    }

    function toggleAudio() {
        if (!audio.paused) {
            audio.pause();
            return;
        }
        ensureAudioGraph();
        ctx.resume();
        if (audio.error) audio.load(); // try again after a failed download
        audio.play().catch(() => audio.pause());
    }

    button.addEventListener('click', toggleAudio);
    audio.addEventListener('play', () => {
        button.setAttribute('aria-pressed', 'true');
        if (!prefersReducedMotion) moveIcon();
    });
    audio.addEventListener('pause', () => {
        button.setAttribute('aria-pressed', 'false');
        cancelAnimationFrame(frame);
        icon.style.scale = '';
    });
}

// Play project demos only when visible; pause when off-screen
function initLazyProjectVideos() {
    const banner = document.querySelector('.video-bg');
    const projectVideos = document.querySelectorAll('.video-proj');

    if (prefersReducedMotion) {
        // Nothing starts by itself: the banner stays a still picture and the demos get a play button
        projectVideos.forEach((video) => { video.controls = true; });
        return;
    }

    if (banner) banner.play().catch(() => {});

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                const video = entry.target;
                if (entry.isIntersecting) {
                    video.play().catch(() => {});
                } else {
                    video.pause();
                }
            });
        },
        { rootMargin: '100px 0px', threshold: 0.25 }
    );

    projectVideos.forEach((video) => observer.observe(video));
}

// Calendar icon in the sidebar, and the large copy that opens when it is clicked
function initCalendar() {
    const calendarBtn = document.querySelector('.calendar-icon');
    const calendarModal = document.getElementById('calendar-modal');
    const calendarModalSvg = document.getElementById('calendar-modal-svg');
    const calendarModalClose = document.getElementById('calendar-modal-close');
    if (!calendarBtn || !calendarModal || !calendarModalSvg || !calendarModalClose) return;

    calendarModalSvg.append(calendarBtn.querySelector('.calendar').cloneNode(true));

    function setText(selector, text) {
        document.querySelectorAll(selector).forEach((el) => { el.textContent = text; });
    }

    function updateCalendarSvgTime() {
        const now = new Date();
        const month = now.getMonth() + 1;
        const day = now.getDate();
        const time = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

        setText('.calendar-month', `Tháng ${month}`);
        setText('.calendar-day', day);
        setText('.calendar-time', time);
        document.querySelectorAll('.calendar').forEach((svg) => {
            svg.setAttribute('aria-label', `Lịch hôm nay: ngày ${day} tháng ${month}, ${time}`);
        });

        // Next update when the minute changes
        setTimeout(updateCalendarSvgTime, 60000 - (Date.now() % 60000));
    }

    calendarBtn.addEventListener('click', () => calendarModal.showModal());
    calendarModalClose.addEventListener('click', () => calendarModal.close());
    // A click on the dialog itself, not its content, is a click on the dark backdrop
    calendarModal.addEventListener('click', (e) => {
        if (e.target === calendarModal) calendarModal.close();
    });

    updateCalendarSvgTime();
}

initAOS();
initColorGame();
initMemoryGame();
initAudioVisualizer();
initLazyProjectVideos();
initCalendar();

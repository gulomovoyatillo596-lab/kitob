const bookGrid = document.getElementById('book-grid');
const audioEl = document.getElementById('audio-element');
const btnPlay = document.getElementById('btn-play');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const progressBar = document.getElementById('progress-bar');
const progress = document.getElementById('progress');
const timeCurrent = document.getElementById('time-current');
const timeTotal = document.getElementById('time-total');
const volumeSlider = document.getElementById('volume-slider');

const playerCover = document.getElementById('player-cover');
const playerTitle = document.getElementById('player-title');
const playerAuthor = document.getElementById('player-author');

let currentBookIndex = -1;
let isPlaying = false;
let appBooks = [];

async function initApp() {
    try {
        const res = await fetch('/api/books');
        appBooks = await res.json();
        renderBooks();
    } catch (err) {
        console.error("Kitoblarni yuklab bo'lmadi:", err);
    }
}

function renderBooks() {
    bookGrid.innerHTML = '';
    appBooks.forEach((book, index) => {
        const card = document.createElement('div');
        card.classList.add('book-card');
        card.innerHTML = `
            <div class="cover-wrapper">
                <img src="${book.cover}" alt="${book.title}">
                <div class="play-hover">
                    <i class="fas fa-play"></i>
                </div>
            </div>
            <div class="book-title">${book.title}</div>
            <div class="book-author">${book.author}</div>
        `;
        card.addEventListener('click', () => loadAndPlayBook(index));
        bookGrid.appendChild(card);
    });
}

function loadAndPlayBook(index) {
    currentBookIndex = index;
    const book = appBooks[index];

    playerCover.src = book.cover;
    playerCover.classList.remove('hidden');
    playerTitle.textContent = book.title;
    playerAuthor.textContent = book.author;
    
    audioEl.src = book.audioSrc;
    playAudio();
}

function playAudio() {
    audioEl.play();
    isPlaying = true;
    btnPlay.innerHTML = '<i class="fas fa-pause"></i>';
}

function pauseAudio() {
    audioEl.pause();
    isPlaying = false;
    btnPlay.innerHTML = '<i class="fas fa-play"></i>';
}

btnPlay.addEventListener('click', () => {
    if (currentBookIndex === -1) {
        if(appBooks.length > 0) loadAndPlayBook(0);
        return;
    }
    if (isPlaying) pauseAudio();
    else playAudio();
});

btnNext.addEventListener('click', () => {
    if (currentBookIndex < appBooks.length - 1) {
        loadAndPlayBook(currentBookIndex + 1);
    } else {
        loadAndPlayBook(0);
    }
});

btnPrev.addEventListener('click', () => {
    if (currentBookIndex > 0) {
        loadAndPlayBook(currentBookIndex - 1);
    } else {
        loadAndPlayBook(appBooks.length - 1);
    }
});

// Update Progress
audioEl.addEventListener('timeupdate', updateProgress);

function updateProgress(e) {
    const { duration, currentTime } = e.srcElement;
    if (duration) {
        const progressPercent = (currentTime / duration) * 100;
        progress.style.width = `${progressPercent}%`;
    }
    timeCurrent.textContent = formatTime(currentTime);
    if(duration) timeTotal.textContent = formatTime(duration);
}

progressBar.addEventListener('click', setProgress);

function setProgress(e) {
    const width = this.clientWidth;
    const clickX = e.offsetX;
    const duration = audioEl.duration;
    if (duration) audioEl.currentTime = (clickX / width) * duration;
}

volumeSlider.addEventListener('input', (e) => {
    audioEl.volume = e.target.value;
});

audioEl.addEventListener('ended', () => {
    btnNext.click();
});

function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

initApp();

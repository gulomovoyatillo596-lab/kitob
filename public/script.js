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

const BASE_URL = 'https://kitob-8tkz.onrender.com';

async function initApp() {
    try {
        const res = await fetch(`${BASE_URL}/api/books`);
        let books = await res.json();
        
        appBooks = books.map(book => {
            if (book.cover && book.cover.startsWith('/')) book.cover = BASE_URL + book.cover;
            if (book.audioSrc && book.audioSrc.startsWith('/')) book.audioSrc = BASE_URL + book.audioSrc;
            return book;
        });
        
        localStorage.setItem('cachedBooks', JSON.stringify(appBooks));
        renderBooks();
    } catch (err) {
        console.error("Kitoblarni yuklab bo'lmadi:", err);
        const cached = localStorage.getItem('cachedBooks');
        if (cached) {
            appBooks = JSON.parse(cached);
            renderBooks();
        } else {
            alert("Internet yo'q va saqlangan kitoblar topilmadi.");
        }
    }
}

function renderBooks() {
    bookGrid.innerHTML = '';
    const downloaded = JSON.parse(localStorage.getItem('downloadedBooks') || '[]');

    appBooks.forEach((book, index) => {
        const isDownloaded = downloaded.includes(book.id);
        const dlIcon = isDownloaded ? '<i class="fas fa-check-circle" style="color:#1db954;"></i>' : '<i class="fas fa-download"></i>';

        const card = document.createElement('div');
        card.classList.add('book-card');
        card.innerHTML = `
            <div class="cover-wrapper" style="cursor:pointer;">
                <img src="${book.cover}" alt="${book.title}">
                <div class="play-hover">
                    <i class="fas fa-play"></i>
                </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                <div style="overflow:hidden;">
                    <div class="book-title">${book.title}</div>
                    <div class="book-author">${book.author}</div>
                </div>
                <button class="dl-btn" style="background:none; border:none; color:var(--text-secondary); font-size:18px; cursor:pointer; padding:5px;">
                    ${dlIcon}
                </button>
            </div>
        `;
        
        card.querySelector('.cover-wrapper').addEventListener('click', () => loadAndPlayBook(index));
        card.querySelector('.dl-btn').addEventListener('click', (e) => downloadBook(index, e));
        
        bookGrid.appendChild(card);
    });
}

async function downloadBook(index, e) {
    e.stopPropagation();
    const book = appBooks[index];
    const btn = e.currentTarget;
    const icon = btn.querySelector('i');
    
    if (icon.classList.contains('fa-check-circle')) return; // Already downloaded
    
    icon.className = 'fas fa-spinner fa-spin';
    
    try {
        const cache = await caches.open('audiobook-cache-v1');
        await cache.add(book.audioSrc);
        await cache.add(book.cover);
        
        icon.className = 'fas fa-check-circle';
        icon.style.color = '#1db954';
        
        let downloaded = JSON.parse(localStorage.getItem('downloadedBooks') || '[]');
        if (!downloaded.includes(book.id)) {
            downloaded.push(book.id);
            localStorage.setItem('downloadedBooks', JSON.stringify(downloaded));
        }
    } catch (err) {
        console.error("Yuklashda xato:", err);
        icon.className = 'fas fa-download';
        alert("Yuklashda xatolik yuz berdi!");
    }
}

async function loadAndPlayBook(index) {
    currentBookIndex = index;
    const book = appBooks[index];

    playerCover.src = book.cover;
    playerCover.classList.remove('hidden');
    playerTitle.textContent = book.title;
    playerAuthor.textContent = book.author;
    
    const downloaded = JSON.parse(localStorage.getItem('downloadedBooks') || '[]');
    if (downloaded.includes(book.id)) {
        try {
            const cache = await caches.open('audiobook-cache-v1');
            const response = await cache.match(book.audioSrc);
            if (response) {
                const blob = await response.blob();
                audioEl.src = URL.createObjectURL(blob);
            } else {
                audioEl.src = book.audioSrc;
            }
        } catch (e) {
            audioEl.src = book.audioSrc;
        }
    } else {
        audioEl.src = book.audioSrc;
    }
    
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

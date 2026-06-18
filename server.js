const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Basic Auth Middleware
function basicAuth(req, res, next) {
    const b64auth = (req.headers.authorization || '').split(' ')[1] || '';
    const [login, password] = Buffer.from(b64auth, 'base64').toString().split(':');

    // Default username: admin, password: admin123
    if (login === 'admin' && password === 'admin123') {
        return next();
    }

    res.set('WWW-Authenticate', 'Basic realm="401"');
    res.status(401).send('Kirish uchun ruxsat kerak.');
}

// Protect admin page
app.use('/admin.html', basicAuth);

// Enable CORS for all routes (must be before static files!)
app.use(cors());
app.use(express.json());

// Serve static files (frontend)
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Setup Multer for file uploads
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        // Replace spaces to avoid url issues
        cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '-'));
    }
});
const upload = multer({ storage });

const DATA_FILE = path.join(__dirname, 'books.json');

// Initialize books.json if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
    const defaultBooks = [
        {
            id: 1,
            title: "Koinot sirlari",
            author: "Stiven Xoking",
            cover: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=500&q=80",
            audioSrc: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
        },
        {
            id: 2,
            title: "Samaradorlik",
            author: "Alisher Isaev",
            cover: "https://images.unsplash.com/photo-1553729459-efe14ef6055d?w=500&q=80",
            audioSrc: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
        }
    ];
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultBooks, null, 2));
}

function getBooks() {
    const data = fs.readFileSync(DATA_FILE);
    return JSON.parse(data);
}

function saveBooks(books) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(books, null, 2));
}

// API Routes
app.get('/api/books', (req, res) => {
    res.json(getBooks());
});

app.post('/api/books', basicAuth, upload.fields([{ name: 'cover', maxCount: 1 }, { name: 'audio', maxCount: 1 }]), (req, res) => {
    try {
        const books = getBooks();
        const newId = books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1;
        
        let coverPath = null;
        let audioPath = null;
        
        if (req.files['cover']) {
            coverPath = '/uploads/' + req.files['cover'][0].filename;
        }
        
        if (req.files['audio']) {
            audioPath = '/uploads/' + req.files['audio'][0].filename;
        }

        const newBook = {
            id: newId,
            title: req.body.title,
            author: req.body.author,
            cover: coverPath || 'https://via.placeholder.com/60',
            audioSrc: audioPath
        };

        books.push(newBook);
        saveBooks(books);
        
        res.status(201).json(newBook);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Xatolik yuz berdi" });
    }
});

app.delete('/api/books/:id', basicAuth, (req, res) => {
    let books = getBooks();
    const id = parseInt(req.params.id);
    
    // Optional: Delete physical files
    const bookToDelete = books.find(b => b.id === id);
    if (bookToDelete) {
        if (bookToDelete.cover && bookToDelete.cover.startsWith('/uploads/')) {
            const fp = path.join(__dirname, bookToDelete.cover);
            if (fs.existsSync(fp)) fs.unlinkSync(fp);
        }
        if (bookToDelete.audioSrc && bookToDelete.audioSrc.startsWith('/uploads/')) {
            const fp = path.join(__dirname, bookToDelete.audioSrc);
            if (fs.existsSync(fp)) fs.unlinkSync(fp);
        }
    }

    books = books.filter(b => b.id !== id);
    saveBooks(books);
    res.json({ success: true });
});

// Fallback to index.html for undefined routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

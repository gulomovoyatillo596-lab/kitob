const form = document.getElementById('add-book-form');
const tableBody = document.getElementById('books-table-body');

async function renderTable() {
    try {
        const res = await fetch('/api/books');
        const books = await res.json();
        
        tableBody.innerHTML = '';
        
        books.forEach((book) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><img src="${book.cover}" class="table-cover" alt="Cover"></td>
                <td>${book.title}</td>
                <td>${book.author}</td>
                <td><button class="action-btn" onclick="handleDelete(${book.id})"><i class="fas fa-trash"></i> O'chirish</button></td>
            `;
            tableBody.appendChild(tr);
        });
    } catch (err) {
        console.error("Kitoblarni yuklashda xatolik:", err);
    }
}

window.handleDelete = async function(id) {
    if (confirm("Rostdan ham bu kitobni o'chirmoqchimisiz?")) {
        try {
            await fetch(`/api/books/${id}`, { method: 'DELETE' });
            renderTable();
        } catch (err) {
            console.error("O'chirishda xatolik:", err);
            alert("Xatolik yuz berdi!");
        }
    }
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const title = document.getElementById('book-title').value;
    const author = document.getElementById('book-author').value;
    const coverFile = document.getElementById('book-cover').files[0];
    const audioFile = document.getElementById('book-audio').files[0];
    
    const formData = new FormData();
    formData.append('title', title);
    formData.append('author', author);
    if (coverFile) formData.append('cover', coverFile);
    if (audioFile) formData.append('audio', audioFile);
    
    const btnSubmit = form.querySelector('.btn-submit');
    const originalText = btnSubmit.textContent;
    btnSubmit.textContent = "Yuklanmoqda... (Kuting)";
    btnSubmit.disabled = true;

    try {
        const res = await fetch('/api/books', {
            method: 'POST',
            body: formData
        });
        
        if (res.ok) {
            form.reset();
            await renderTable();
            alert("Yangi kitob muvaffaqiyatli serverga yuklandi!");
        } else {
            alert("Kitobni saqlashda server xatoligi yuz berdi.");
        }
    } catch (err) {
        console.error("Xatolik:", err);
        alert("Tarmoq xatosi yuz berdi!");
    } finally {
        btnSubmit.textContent = originalText;
        btnSubmit.disabled = false;
    }
});

renderTable();

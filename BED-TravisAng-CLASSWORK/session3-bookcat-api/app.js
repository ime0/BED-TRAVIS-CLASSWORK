
const express = require('express');
const bookCopyController = require('./controllers/bookCopyController');
const bookController = require('./controllers/bookController');
const authorController = require('./controllers/authorController');

const app = express();

app.use(express.json());

const port = 3000;

// ========================================
// GET AUTHOR BY ID
// ========================================

app.get('/authors/:id', authorController.getAuthorById);

// ========================================
// LAB 10: GET ALL BOOKS / SEARCH BOOKS
// ========================================

app.get('/books', bookController.getAllBooks);

// ========================================
// LAB 6: GET BOOK BY ISBN
// ========================================

app.get('/books/:isbn', bookController.getBookByIsbn);

// ========================================
// LAB 6: POST A NEW BOOK
// ========================================

app.post('/books', bookController.createBook);

// ========================================
// LAB 7: GET ONE BOOK COPY
// ========================================

app.get('/books/:isbn/copies/:copyNo', bookCopyController.getBookCopy);

// ========================================
// LAB 7: UPDATE A BOOK COPY'S RENTAL RATE
// ========================================

app.put('/books/:isbn/copies/:copyNo', bookCopyController.updateRentalRate);

// ========================================
// LAB 7: DELETE A BOOK COPY
// ========================================

app.delete('/books/:isbn/copies/:copyNo', bookCopyController.deleteBookCopy);

// ========================================
// LAB 8 & 9: RENT A COPY
// ========================================

app.put('/books/:isbn/copies/:copyNo/rent', bookCopyController.rentCopy);

// ========================================
// LAB 9: RETURN A COPY
// ========================================

app.put('/books/:isbn/copies/:copyNo/return', bookCopyController.returnCopy);

// ========================================
// START SERVER
// ========================================

app.listen(port, () => {
    console.log(`Listening on port ${port}`);
});


const express = require('express');
const bookCopyController = require('./controllers/bookCopyController');
const bookController = require('./controllers/bookController');
const authorController = require('./controllers/authorController');

const app = express();

app.use(express.json());

const port = 3000;

// ========================================
// AUTHOR ROUTES
// ========================================

app.get('/authors', authorController.getAllAuthors);

app.get('/authors/:id', authorController.getAuthorById);

app.post('/authors', authorController.createAuthor);

app.put('/authors/:id', authorController.updateAuthor);

app.delete('/authors/:id', authorController.deleteAuthor);

// ========================================
// BOOK ROUTES
// ========================================

app.get('/books', bookController.getAllBooks);

app.get('/books/:isbn', bookController.getBookByIsbn);

app.post('/books', bookController.createBook);

// ========================================
// BOOK COPY ROUTES
// ========================================

app.get('/books/:isbn/copies/:copyNo', bookCopyController.getBookCopy);

app.put('/books/:isbn/copies/:copyNo', bookCopyController.updateRentalRate);

app.delete('/books/:isbn/copies/:copyNo', bookCopyController.deleteBookCopy);

app.put('/books/:isbn/copies/:copyNo/rent', bookCopyController.rentCopy);

app.put('/books/:isbn/copies/:copyNo/return', bookCopyController.returnCopy);

// Add a new book copy
app.post('/books/:isbn/copies', bookCopyController.createCopy);

// ========================================
// START SERVER
// ========================================

app.listen(port, () => {
    console.log(`Listening on port ${port}`);
});

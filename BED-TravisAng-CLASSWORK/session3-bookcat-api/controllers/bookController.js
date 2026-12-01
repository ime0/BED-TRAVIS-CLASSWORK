const bookModel = require('../models/bookModel');

// ========================================
// GET ALL BOOKS / SEARCH BOOKS
// ========================================

async function getAllBooks(req, res) {
    try {
        const title = req.query.title;

        const result = await bookModel.getAllBooks(title);

        res.status(200).json(result);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
}

// ========================================
// GET BOOK BY ISBN
// ========================================

async function getBookByIsbn(req, res) {
    try {
        const isbn = req.params.isbn;

        const result = await bookModel.getBookByIsbn(isbn);

        if (result === null) {
            return res.status(404).json({ error: 'Book not found' });
        }

        res.status(200).json(result);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

// ========================================
// CREATE A NEW BOOK
// ========================================

async function createBook(req, res) {
    try {
        await bookModel.createBook(req.body);

        res.status(201).json({ message: 'Book added successfully' });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add book' });
    }
}

module.exports = {
    getAllBooks,
    getBookByIsbn,
    createBook
};
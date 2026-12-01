
const express = require('express');
const sql = require('mssql');
const dbConfig = require('./dbConfig');

const app = express();

app.use(express.json());

const port = 3000;

// ========================================
// LAB 10: GET ALL BOOKS / SEARCH BOOKS
// ========================================

app.get('/books', async (req, res) => {
    const { title } = req.query;

    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();

        let query = 'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book';

        if (title) {
            query += " WHERE Title LIKE '%' + @title + '%'";
            request.input('title', sql.VarChar(200), title);
        }

        const result = await request.query(query);

        res.status(200).json(result.recordset);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });

    } finally {
        if (connection) await connection.close();
    }
});

// ========================================
// LAB 6: GET BOOK BY ISBN
// ========================================

app.get('/books/:isbn', async (req, res) => {
    let connection;

    try {
        const isbn = req.params.isbn;

        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .query(`
                SELECT ISBN, Title, YearPublish, PublisherID, BookCat
                FROM Book
                WHERE ISBN = @isbn
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Book not found' });
        }

        res.status(200).json(result.recordset[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

// ========================================
// LAB 6: POST A NEW BOOK
// ========================================

app.post('/books', async (req, res) => {
    const { isbn, title, yearPublish, publisherId, bookCat, authorId } = req.body;

    let transaction;
    let transactionStarted = false;

    try {
        const pool = await sql.connect(dbConfig);

        transaction = new sql.Transaction(pool);
        await transaction.begin();
        transactionStarted = true;

        // Insert new book
        await transaction.request()
            .input('isbn', sql.Char(10), isbn)
            .input('title', sql.VarChar(100), title)
            .input('yearPublish', sql.Char(4), yearPublish)
            .input('publisherId', sql.Int, publisherId)
            .input('bookCat', sql.Char(2), bookCat)
            .query(`
                INSERT INTO Book (ISBN, Title, YearPublish, PublisherID, BookCat)
                VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)
            `);

        // Insert book-author relationship
        await transaction.request()
            .input('isbn', sql.Char(10), isbn)
            .input('authorId', sql.Int, authorId)
            .query(`
                INSERT INTO BookAuthor (ISBN, AuthorID)
                VALUES (@isbn, @authorId)
            `);

        await transaction.commit();
        transactionStarted = false;

        res.status(201).json({ message: 'Book added successfully' });

    } catch (err) {
        console.error(err);

        if (transactionStarted) {
            await transaction.rollback();
        }

        res.status(500).json({ error: 'Failed to add book' });
    }
});

// ========================================
// START SERVER
// ========================================

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});

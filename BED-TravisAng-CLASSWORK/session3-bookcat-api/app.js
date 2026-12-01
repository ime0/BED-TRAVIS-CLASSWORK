
const express = require('express');
const sql = require('mssql');
const Joi = require('joi');
const dbConfig = require('./dbConfig');

const app = express();

app.use(express.json());

const port = 3000;

// ========================================
// VALIDATION SCHEMA
// ========================================

const copySchema = Joi.object({
    isbn: Joi.string().length(10).required(),
    copyNo: Joi.number().integer().min(1).required()
});

// ========================================
// HELPER FUNCTIONS
// ========================================

// Check whether a book copy is available
async function checkAvailable(isbn, copyNo) {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query(`
                SELECT Status
                FROM BookCopy
                WHERE ISBN = @isbn AND CopyNo = @copyNo
            `);

        if (result.recordset.length === 0) {
            return null;
        }

        return result.recordset[0].Status === 'D';

    } finally {
        if (connection) await connection.close();
    }
}

// Mark a book copy as rented
async function markRented(isbn, copyNo) {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query(`
                UPDATE BookCopy
                SET Status = 'M'
                WHERE ISBN = @isbn AND CopyNo = @copyNo
            `);

    } finally {
        if (connection) await connection.close();
    }
}

// Mark a book copy as returned
async function markReturned(isbn, copyNo) {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query(`
                UPDATE BookCopy
                SET Status = 'D'
                WHERE ISBN = @isbn AND CopyNo = @copyNo
            `);

    } finally {
        if (connection) await connection.close();
    }
}

// ========================================
// GET AUTHOR BY ID
// ========================================

app.get('/authors/:id', async (req, res) => {
    let connection;

    try {
        const authorId = parseInt(req.params.id);

        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('authorId', sql.Int, authorId)
            .query(`
                SELECT AuthorID, Name
                FROM Author
                WHERE AuthorID = @authorId
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Author not found' });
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
// LAB 7: GET ONE BOOK COPY
// ========================================

app.get('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;

    try {
        const isbn = req.params.isbn;
        const copyNo = parseInt(req.params.copyNo);

        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query(`
                SELECT *
                FROM BookCopy
                WHERE ISBN = @isbn AND CopyNo = @copyNo
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Copy not found' });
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
// LAB 7: UPDATE A BOOK COPY'S RENTAL RATE
// ========================================

app.put('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;

    try {
        const isbn = req.params.isbn;
        const copyNo = parseInt(req.params.copyNo);
        const rentalRate = req.body.rentalRate;

        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .input('rentalRate', sql.SmallMoney, rentalRate)
            .query(`
                UPDATE BookCopy
                SET RentalRate = @rentalRate
                OUTPUT INSERTED.*
                WHERE ISBN = @isbn AND CopyNo = @copyNo
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Copy not found' });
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
// LAB 7: DELETE A BOOK COPY
// ========================================

app.delete('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;

    try {
        const isbn = req.params.isbn;
        const copyNo = parseInt(req.params.copyNo);

        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query(`
                DELETE FROM BookCopy
                WHERE ISBN = @isbn AND CopyNo = @copyNo
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Copy not found' });
        }

        res.status(204).send();

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

// ========================================
// LAB 8 & 9: RENT A COPY
// ========================================

app.put('/books/:isbn/copies/:copyNo/rent', async (req, res) => {

    // Validate request parameters
    const { error, value } = copySchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            error: error.details[0].message
        });
    }

    try {
        const isbn = value.isbn;
        const copyNo = value.copyNo;

        const available = await checkAvailable(isbn, copyNo);

        // Copy does not exist
        if (available === null) {
            return res.status(404).json({ error: 'Copy not found' });
        }

        // Copy is already rented
        if (available === false) {
            return res.status(409).json({ error: 'Copy is already rented' });
        }

        // Copy is available, mark it as rented
        await markRented(isbn, copyNo);

        res.status(200).json({
            ISBN: isbn,
            copyNo: copyNo,
            Status: 'M'
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// ========================================
// LAB 9: RETURN A COPY
// ========================================

app.put('/books/:isbn/copies/:copyNo/return', async (req, res) => {

    // Validate request parameters
    const { error, value } = copySchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            error: error.details[0].message
        });
    }

    try {
        const available = await checkAvailable(value.isbn, value.copyNo);

        if (available === null) {
            return res.status(404).json({ error: 'Not found' });
        }

        if (available === true) {
            return res.status(409).json({ error: 'Copy is not rented' });
        }

        await markReturned(value.isbn, value.copyNo);

        res.status(200).json({
            ISBN: value.isbn,
            copyNo: value.copyNo,
            Status: 'D'
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// ========================================
// START SERVER
// ========================================

app.listen(port, () => {
    console.log(`Listening on port ${port}`);
});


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
// LAB 8: RENT A COPY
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

        if (available === null) {
            return res.status(404).json({ error: 'Copy not found' });
        }

        if (available === false) {
            return res.status(409).json({ error: 'Copy is already rented' });
        }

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
    console.log(`Server running on port ${port}`);
});

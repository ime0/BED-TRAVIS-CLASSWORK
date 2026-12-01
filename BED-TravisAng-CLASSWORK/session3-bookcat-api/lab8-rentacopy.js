
const express = require('express');
const sql = require('mssql');
const dbConfig = require('./dbConfig');

const app = express();

app.use(express.json());

const port = 3000;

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

// ========================================
// LAB 8: RENT A COPY
// ========================================

app.put('/books/:isbn/copies/:copyNo/rent', async (req, res) => {
    try {
        const isbn = req.params.isbn;
        const copyNo = parseInt(req.params.copyNo);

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

// Start server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});

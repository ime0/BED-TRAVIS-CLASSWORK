
const express = require('express');
const sql = require('mssql');
const dbConfig = require('./dbConfig');

const app = express();

app.use(express.json());

const port = 3000;

// GET one book copy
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

// PUT: Update a book copy's rental rate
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

// DELETE a book copy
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

// Start server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});

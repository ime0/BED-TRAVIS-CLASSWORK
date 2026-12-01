
const sql = require('mssql');
const dbConfig = require('../dbConfig');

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

// Get one book copy
async function getBookCopy(isbn, copyNo) {
    let connection;

    try {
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
            return null;
        }

        return result.recordset[0];

    } finally {
        if (connection) await connection.close();
    }
}

// Update a book copy's rental rate
async function updateRentalRate(isbn, copyNo, rentalRate) {
    let connection;

    try {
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

        return result;

    } finally {
        if (connection) await connection.close();
    }
}

// Delete a book copy
async function deleteBookCopy(isbn, copyNo) {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query(`
                DELETE FROM BookCopy
                WHERE ISBN = @isbn AND CopyNo = @copyNo
            `);

        return result;

    } finally {
        if (connection) await connection.close();
    }
}

module.exports = {
    checkAvailable,
    markRented,
    markReturned,
    getBookCopy,
    updateRentalRate,
    deleteBookCopy
};

const sql = require('mssql');
const dbConfig = require('../dbConfig');

// ========================================
// GET ALL BOOKS / SEARCH BOOKS
// ========================================

async function getAllBooks(title) {
    const connection = await sql.connect(dbConfig);

    const request = connection.request();

    let query = `
        SELECT ISBN, Title, YearPublish, PublisherID, BookCat
        FROM Book
    `;

    if (title) {
        query += " WHERE Title LIKE '%' + @title + '%'";
        request.input('title', sql.VarChar(200), title);
    }

    const result = await request.query(query);

    return result.recordset;
}

// ========================================
// GET BOOK BY ISBN
// ========================================

async function getBookByIsbn(isbn) {
    const connection = await sql.connect(dbConfig);

    const result = await connection.request()
        .input('isbn', sql.Char(10), isbn)
        .query(`
            SELECT ISBN, Title, YearPublish, PublisherID, BookCat
            FROM Book
            WHERE ISBN = @isbn
        `);

    if (result.recordset.length === 0) {
        return null;
    }

    return result.recordset[0];
}

// ========================================
// CREATE A NEW BOOK
// ========================================

async function createBook(book) {
    const connection = await sql.connect(dbConfig);

    const transaction = new sql.Transaction(connection);

    await transaction.begin();

    try {
        // Insert new book
        await transaction.request()
            .input('isbn', sql.Char(10), book.isbn)
            .input('title', sql.VarChar(100), book.title)
            .input('yearPublish', sql.Char(4), book.yearPublish)
            .input('publisherId', sql.Int, book.publisherId)
            .input('bookCat', sql.Char(2), book.bookCat)
            .query(`
                INSERT INTO Book (ISBN, Title, YearPublish, PublisherID, BookCat)
                VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)
            `);

        // Insert book-author relationship
        await transaction.request()
            .input('isbn', sql.Char(10), book.isbn)
            .input('authorId', sql.Int, book.authorId)
            .query(`
                INSERT INTO BookAuthor (ISBN, AuthorID)
                VALUES (@isbn, @authorId)
            `);

        await transaction.commit();

    } catch (err) {
        await transaction.rollback();
        throw err;
    }
}

module.exports = {
    getAllBooks,
    getBookByIsbn,
    createBook
};

const sql = require('mssql');
const dbConfig = require('../dbConfig');

// ========================================
// GET ALL AUTHORS
// ========================================

async function getAllAuthors() {
    const connection = await sql.connect(dbConfig);

    try {
        const result = await connection.request()
            .query(`
                SELECT AuthorID, Name
                FROM Author
                ORDER BY AuthorID
            `);

        return result.recordset;

    } finally {
        await connection.close();
    }
}

// ========================================
// GET AUTHOR BY ID
// ========================================

async function getAuthorById(authorId) {
    const connection = await sql.connect(dbConfig);

    try {
        const result = await connection.request()
            .input('authorId', sql.SmallInt, authorId)
            .query(`
                SELECT AuthorID, Name
                FROM Author
                WHERE AuthorID = @authorId
            `);

        if (result.recordset.length === 0) {
            return null;
        }

        return result.recordset[0];

    } finally {
        await connection.close();
    }
}

// ========================================
// CREATE AUTHOR
// ========================================

async function createAuthor(name) {
    const connection = await sql.connect(dbConfig);
    const transaction = new sql.Transaction(connection);

    try {
        await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

        const result = await transaction.request()
            .input('name', sql.VarChar(50), name)
            .query(`
                DECLARE @newAuthorID SMALLINT;

                SELECT @newAuthorID = ISNULL(MAX(AuthorID), 0) + 1
                FROM Author WITH (UPDLOCK, HOLDLOCK);

                INSERT INTO Author (AuthorID, Name)
                OUTPUT INSERTED.AuthorID, INSERTED.Name
                VALUES (@newAuthorID, @name);
            `);

        await transaction.commit();

        return result.recordset[0];

    } catch (err) {
        await transaction.rollback();
        throw err;

    } finally {
        await connection.close();
    }
}

// ========================================
// UPDATE AUTHOR
// ========================================

async function updateAuthor(authorId, name) {
    const connection = await sql.connect(dbConfig);

    try {
        const result = await connection.request()
            .input('authorId', sql.SmallInt, authorId)
            .input('name', sql.VarChar(50), name)
            .query(`
                UPDATE Author
                SET Name = @name
                OUTPUT INSERTED.AuthorID, INSERTED.Name
                WHERE AuthorID = @authorId
            `);

        if (result.recordset.length === 0) {
            return null;
        }

        return result.recordset[0];

    } finally {
        await connection.close();
    }
}

// ========================================
// DELETE AUTHOR
// ========================================

async function deleteAuthor(authorId) {
    const connection = await sql.connect(dbConfig);

    try {
        const result = await connection.request()
            .input('authorId', sql.SmallInt, authorId)
            .query(`
                DELETE FROM Author
                OUTPUT DELETED.AuthorID, DELETED.Name
                WHERE AuthorID = @authorId
            `);

        if (result.recordset.length === 0) {
            return null;
        }

        return result.recordset[0];

    } finally {
        await connection.close();
    }
}

module.exports = {
    getAllAuthors,
    getAuthorById,
    createAuthor,
    updateAuthor,
    deleteAuthor
};

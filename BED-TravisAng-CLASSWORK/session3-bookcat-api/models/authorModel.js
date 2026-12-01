
const sql = require('mssql');
const dbConfig = require('../dbConfig');

// ========================================
// GET AUTHOR BY ID
// ========================================

async function getAuthorById(authorId) {
    const connection = await sql.connect(dbConfig);

    try {
        const result = await connection.request()
            .input('authorId', sql.Int, authorId)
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

module.exports = {
    getAuthorById
};

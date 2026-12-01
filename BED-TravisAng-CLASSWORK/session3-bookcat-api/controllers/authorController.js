
const authorModel = require('../models/authorModel');

// ========================================
// GET AUTHOR BY ID
// ========================================

async function getAuthorById(req, res) {
    try {
        const authorId = parseInt(req.params.id);

        if (isNaN(authorId)) {
            return res.status(400).json({ error: 'Invalid author ID' });
        }

        const result = await authorModel.getAuthorById(authorId);

        if (result === null) {
            return res.status(404).json({ error: 'Author not found' });
        }

        res.status(200).json(result);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

module.exports = {
    getAuthorById
};

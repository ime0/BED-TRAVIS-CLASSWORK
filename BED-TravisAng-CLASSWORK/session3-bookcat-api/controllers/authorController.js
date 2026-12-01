
const authorModel = require('../models/authorModel');

// ========================================
// GET ALL AUTHORS
// ========================================

async function getAllAuthors(req, res) {
    try {
        const result = await authorModel.getAllAuthors();

        res.status(200).json(result);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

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

// ========================================
// CREATE AUTHOR
// ========================================

async function createAuthor(req, res) {
    try {
        const { name } = req.body;

        if (!name || typeof name !== 'string' || name.trim() === '') {
            return res.status(400).json({ error: 'Invalid author name' });
        }

        const result = await authorModel.createAuthor(name.trim());

        res.status(201).json(result);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

// ========================================
// UPDATE AUTHOR
// ========================================

async function updateAuthor(req, res) {
    try {
        const authorId = parseInt(req.params.id);
        const { name } = req.body;

        if (isNaN(authorId)) {
            return res.status(400).json({ error: 'Invalid author ID' });
        }

        if (!name || typeof name !== 'string' || name.trim() === '') {
            return res.status(400).json({ error: 'Invalid author name' });
        }

        const result = await authorModel.updateAuthor(authorId, name.trim());

        if (result === null) {
            return res.status(404).json({ error: 'Author not found' });
        }

        res.status(200).json(result);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

// ========================================
// DELETE AUTHOR
// ========================================

async function deleteAuthor(req, res) {
    try {
        const authorId = parseInt(req.params.id);

        if (isNaN(authorId)) {
            return res.status(400).json({ error: 'Invalid author ID' });
        }

        const result = await authorModel.deleteAuthor(authorId);

        if (result === null) {
            return res.status(404).json({ error: 'Author not found' });
        }

        res.status(200).json({
            message: 'Author deleted successfully',
            author: result
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

module.exports = {
    getAllAuthors,
    getAuthorById,
    createAuthor,
    updateAuthor,
    deleteAuthor
};

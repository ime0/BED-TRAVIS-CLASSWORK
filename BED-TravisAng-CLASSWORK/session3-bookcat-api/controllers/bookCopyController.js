
const Joi = require('joi');
const bookCopyModel = require('../models/bookCopyModel');

// Validation schema
const copySchema = Joi.object({
    isbn: Joi.string().length(10).required(),
    copyNo: Joi.number().integer().min(1).max(255).required()
});

// ========================================
// RENT A COPY
// ========================================

async function rentCopy(req, res) {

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

        const available = await bookCopyModel.checkAvailable(isbn, copyNo);

        if (available === null) {
            return res.status(404).json({ error: 'Copy not found' });
        }

        if (available === false) {
            return res.status(409).json({ error: 'Copy is already rented' });
        }

        await bookCopyModel.markRented(isbn, copyNo);

        res.status(200).json({
            ISBN: isbn,
            copyNo: copyNo,
            Status: 'M'
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
}

// ========================================
// RETURN A COPY
// ========================================

async function returnCopy(req, res) {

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

        const available = await bookCopyModel.checkAvailable(isbn, copyNo);

        if (available === null) {
            return res.status(404).json({ error: 'Not found' });
        }

        if (available === true) {
            return res.status(409).json({ error: 'Copy is not rented' });
        }

        await bookCopyModel.markReturned(isbn, copyNo);

        res.status(200).json({
            ISBN: isbn,
            copyNo: copyNo,
            Status: 'D'
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
}

// ========================================
// GET ONE BOOK COPY
// ========================================

async function getBookCopy(req, res) {
    try {
        const isbn = req.params.isbn;
        const copyNo = parseInt(req.params.copyNo);

        // Validate ISBN and copy number
        if (!/^\d{10}$/.test(isbn) ||
            !Number.isInteger(copyNo) ||
            copyNo < 1 ||
            copyNo > 255) {
            return res.status(400).json({ error: 'Invalid ISBN or copy number' });
        }

        const result = await bookCopyModel.getBookCopy(isbn, copyNo);

        if (result === null) {
            return res.status(404).json({ error: 'Copy not found' });
        }

        res.status(200).json(result);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

// ========================================
// UPDATE A BOOK COPY'S RENTAL RATE
// ========================================

async function updateRentalRate(req, res) {
    try {
        const isbn = req.params.isbn;
        const copyNo = parseInt(req.params.copyNo);
        const rentalRate = req.body.rentalRate;

        const result = await bookCopyModel.updateRentalRate(
            isbn,
            copyNo,
            rentalRate
        );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Copy not found' });
        }

        res.status(200).json(result.recordset[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

// ========================================
// DELETE A BOOK COPY
// ========================================

async function deleteBookCopy(req, res) {
    try {
        const isbn = req.params.isbn;
        const copyNo = parseInt(req.params.copyNo);

        const result = await bookCopyModel.deleteBookCopy(isbn, copyNo);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Copy not found' });
        }

        res.status(204).send();

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

module.exports = {
    rentCopy,
    returnCopy,
    getBookCopy,
    updateRentalRate,
    deleteBookCopy
};

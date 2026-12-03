
const Joi = require('joi');
const bookCopyModel = require('../models/bookCopyModel');
const bookModel = require('../models/bookModel');

// Validation schema
const copySchema = Joi.object({
    isbn: Joi.string().length(10).required(),
    copyNo: Joi.number().integer().min(1).max(255).required()
});

// Add Copy validation schema
const addCopySchema = Joi.object({
    isbn: Joi.string().length(10).required(),
    copyNo: Joi.number().integer().min(1).max(255).required(),
    rentalRate: Joi.number().min(2.5).required()
});

// ========================================
// RENT A COPY
// ========================================

async function rentCopy(req, res) {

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

        if (!/^\d{10}$/.test(isbn) ||
            !Number.isInteger(copyNo) ||
            copyNo < 1 ||
            copyNo > 255) {
            return res.status(400).json({ error: 'Invalid ISBN or copy number' });
        }

        const result = await bookCopyModel.getCopy(isbn, copyNo);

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

        const result = await bookCopyModel.updateRate(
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

        const result = await bookCopyModel.deleteCopy(isbn, copyNo);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Copy not found' });
        }

        res.status(204).send();

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

// ========================================
// CREATE A NEW BOOK COPY
// ========================================

async function createCopy(req, res) {

    // Fix-it:
    // Prediction: 500 Internal Server Error.
    // Explanation: addCopy() attempts to insert a copy for an ISBN
    // that does not exist. The database foreign-key constraint fails,
    // and the catch block returns 500.
    // Fix: Add the book existence check before the getCopy() check.
    // const book = await bookModel.getBookByIsbn(value.isbn);
    // if (book === null) return res.status(404).json({ error: 'Not found' });
    
    const body = req.body || {};

    const { error, value } = addCopySchema.validate({
        isbn: req.params.isbn,
        copyNo: body.copyNo,
        rentalRate: body.rentalRate
    });

    if (error) {
        return res.status(400).json({
            error: error.details[0].message
        });
    }

    try {
        // Check whether the book exists
        const book = await bookModel.getBookByIsbn(value.isbn);

        if (book === null) {
            return res.status(404).json({ error: 'Not found' });
        }

        // Check whether the copy already exists
        const existing = await bookCopyModel.getCopy(
            value.isbn,
            value.copyNo
        );

        if (existing !== null) {
            return res.status(409).json({ error: 'Copy already exists' });
        }

        // Add the new copy
        const copy = await bookCopyModel.addCopy(
            value.isbn,
            value.copyNo,
            value.rentalRate
        );

        res.status(201).json(copy);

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
    deleteBookCopy,
    createCopy
};

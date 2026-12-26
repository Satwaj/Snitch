import multer from "multer"

export const notFound = (_req, res) => {
    res.status(404).json({ success: false, message: "Route not found" })
}

// Express identifies error handlers by their four arguments
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, next) => {
    let status = err.status || err.statusCode || 500
    let message = err.message

    if (err instanceof multer.MulterError) {
        status = 400
        message = err.code === "LIMIT_FILE_SIZE" ? "Each image must be 5 MB or smaller" : err.message
    } else if (err.name === "CastError" || err.name === "ValidationError") {
        status = 400
        message = err.name === "CastError" ? "Invalid identifier" : err.message
    } else if (err.name === "VersionError") {
        status = 409
        message = "This was just changed by someone else. Refresh and try again."
    } else if (err.code === 11000) {
        status = 409
        message = "That already exists"
    }

    if (status >= 500) {
        console.error(err)
        message = "Something went wrong on our side. Please try again."
    }

    res.status(status).json({ success: false, message })
}
